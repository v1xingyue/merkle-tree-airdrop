// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "./interfaces/IAirdropClaim.sol";

/**
 * @title MerkleAirdrop
 * @dev 基于 Merkle 树验证的空投合约实现
 * @notice 支持任何 ERC20 代币的空投分发
 */
contract MerkleAirdrop is 
    IAirdropClaim, 
    IAirdropAdmin, 
    Ownable, 
    ReentrancyGuard, 
    Pausable 
{
    using SafeERC20 for IERC20;
    
    // ============ State Variables ============
    
    /// @notice 要分发的 ERC20 代币合约
    IERC20 public immutable token;
    
    /// @notice 当前有效的 Merkle Root
    bytes32 public override merkleRoot;
    
    /// @notice 记录已领取空投的地址
    mapping(address => bool) public override hasClaimed;
    
    /// @notice 空投活动开始时间
    uint256 public airdropStartTime;
    
    /// @notice 空投活动结束时间  
    uint256 public airdropEndTime;
    
    /// @notice 已领取的总数量
    uint256 public totalClaimed;
    
    /// @notice 唯一领取者数量
    uint256 public uniqueClaimers;
    
    /// @notice 空投代币总供应量
    uint256 public totalAirdropSupply;

    // ============ Constructor ============
    
    /**
     * @dev 构造函数
     * @param _token 要分发的 ERC20 代币地址
     * @param _merkleRoot 初始 Merkle Root
     * @param _startTime 空投开始时间
     * @param _endTime 空投结束时间
     */
    constructor(
        address _token,
        bytes32 _merkleRoot,
        uint256 _startTime,
        uint256 _endTime
    ) {
        require(_token != address(0), "MerkleAirdrop: invalid token address");
        require(_startTime < _endTime, "MerkleAirdrop: invalid time range");
        require(_merkleRoot != bytes32(0), "MerkleAirdrop: invalid merkle root");
        
        token = IERC20(_token);
        merkleRoot = _merkleRoot;
        airdropStartTime = _startTime;
        airdropEndTime = _endTime;
        
        emit MerkleRootUpdated(bytes32(0), _merkleRoot, msg.sender);
        emit AirdropStatusChanged(true, _startTime, _endTime);
    }

    // ============ View Functions ============
    
    /**
     * @inheritdoc IAirdropClaim
     */
    function verifyProof(
        address account,
        uint256 amount,
        bytes32[] memory merkleProof
    ) public view override returns (bool) {
        bytes32 leaf = keccak256(abi.encodePacked(account, amount));
        return MerkleProof.verify(merkleProof, merkleRoot, leaf);
    }
    
    /**
     * @inheritdoc IAirdropClaim
     */
    function checkEligibility(
        address account,
        uint256 amount,
        bytes32[] memory merkleProof
    ) public view override returns (
        bool eligible,
        bool claimed,
        bool active,
        uint8 reason
    ) {
        claimed = hasClaimed[account];
        active = isAirdropActive();
        
        // 检查各种条件
        if (paused()) {
            return (false, claimed, active, ErrorCodes.PAUSED);
        }
        
        if (!active) {
            if (block.timestamp < airdropStartTime) {
                return (false, claimed, active, ErrorCodes.AIRDROP_NOT_ACTIVE);
            } else {
                return (false, claimed, active, ErrorCodes.AIRDROP_ENDED);
            }
        }
        
        if (claimed) {
            return (false, claimed, active, ErrorCodes.ALREADY_CLAIMED);
        }
        
        if (amount == 0) {
            return (false, claimed, active, ErrorCodes.INVALID_AMOUNT);
        }
        
        if (!verifyProof(account, amount, merkleProof)) {
            return (false, claimed, active, ErrorCodes.INVALID_PROOF);
        }
        
        if (token.balanceOf(address(this)) < amount) {
            return (false, claimed, active, ErrorCodes.INSUFFICIENT_BALANCE);
        }
        
        return (true, claimed, active, ErrorCodes.SUCCESS);
    }
    
    /**
     * @inheritdoc IAirdropClaim
     */
    function getAirdropStats() external view override returns (
        uint256 totalSupply,
        uint256 totalClaimedAmount,
        uint256 uniqueClaimersCount,
        uint256 startTime,
        uint256 endTime
    ) {
        return (
            totalAirdropSupply,
            totalClaimed,
            uniqueClaimers,
            airdropStartTime,
            airdropEndTime
        );
    }
    
    /**
     * @inheritdoc IAirdropClaim
     */
    function batchCheckClaimed(
        address[] calldata accounts
    ) external view override returns (bool[] memory) {
        bool[] memory results = new bool[](accounts.length);
        for (uint256 i = 0; i < accounts.length; i++) {
            results[i] = hasClaimed[accounts[i]];
        }
        return results;
    }
    
    /**
     * @dev 检查空投活动是否进行中
     */
    function isAirdropActive() public view returns (bool) {
        return block.timestamp >= airdropStartTime && 
               block.timestamp <= airdropEndTime;
    }

    // ============ State-Changing Functions ============
    
    /**
     * @inheritdoc IAirdropClaim
     */
    function claimAirdrop(
        uint256 amount,
        bytes32[] calldata merkleProof
    ) external override nonReentrant whenNotPaused {
        address account = msg.sender;
        
        // 完整的资格检查
        (bool eligible, , , uint8 errorCode) = checkEligibility(
            account,
            amount,
            merkleProof
        );
        
        require(eligible, _getErrorMessage(errorCode));
        
        // 标记为已领取
        hasClaimed[account] = true;
        totalClaimed += amount;
        uniqueClaimers += 1;
        
        // 转账代币
        token.safeTransfer(account, amount);
        
        emit AirdropClaimed(account, amount, merkleProof);
    }

    // ============ Admin Functions ============
    
    /**
     * @inheritdoc IAirdropAdmin
     */
    function setMerkleRoot(bytes32 newRoot) external override onlyOwner {
        require(newRoot != bytes32(0), "MerkleAirdrop: invalid merkle root");
        bytes32 oldRoot = merkleRoot;
        merkleRoot = newRoot;
        emit MerkleRootUpdated(oldRoot, newRoot, msg.sender);
    }
    
    /**
     * @inheritdoc IAirdropAdmin
     */
    function setAirdropPeriod(
        uint256 startTime,
        uint256 endTime
    ) external override onlyOwner {
        require(startTime < endTime, "MerkleAirdrop: invalid time range");
        airdropStartTime = startTime;
        airdropEndTime = endTime;
        emit AirdropStatusChanged(true, startTime, endTime);
    }
    
    /**
     * @inheritdoc IAirdropAdmin
     */
    function setPaused(bool _paused) external override onlyOwner {
        if (_paused) {
            _pause();
        } else {
            _unpause();
        }
    }
    
    /**
     * @dev 设置空投总供应量（仅管理员）
     */
    function setTotalAirdropSupply(uint256 _totalSupply) external onlyOwner {
        totalAirdropSupply = _totalSupply;
    }
    
    /**
     * @inheritdoc IAirdropAdmin
     */
    function emergencyWithdraw(
        address tokenAddress,
        uint256 amount
    ) external override onlyOwner {
        IERC20(tokenAddress).safeTransfer(owner(), amount);
    }
    
    /**
     * @dev 批量设置已领取状态（紧急情况使用）
     */
    function batchSetClaimed(
        address[] calldata accounts,
        bool[] calldata claimed
    ) external onlyOwner {
        require(accounts.length == claimed.length, "MerkleAirdrop: length mismatch");
        
        for (uint256 i = 0; i < accounts.length; i++) {
            hasClaimed[accounts[i]] = claimed[i];
        }
    }

    // ============ Internal Functions ============
    
    /**
     * @dev 根据错误代码返回错误信息
     */
    function _getErrorMessage(uint8 errorCode) internal pure returns (string memory) {
        if (errorCode == ErrorCodes.ALREADY_CLAIMED) {
            return "MerkleAirdrop: already claimed";
        } else if (errorCode == ErrorCodes.INVALID_PROOF) {
            return "MerkleAirdrop: invalid merkle proof";
        } else if (errorCode == ErrorCodes.AIRDROP_NOT_ACTIVE) {
            return "MerkleAirdrop: airdrop not started";
        } else if (errorCode == ErrorCodes.AIRDROP_ENDED) {
            return "MerkleAirdrop: airdrop ended";
        } else if (errorCode == ErrorCodes.INSUFFICIENT_BALANCE) {
            return "MerkleAirdrop: insufficient contract balance";
        } else if (errorCode == ErrorCodes.PAUSED) {
            return "MerkleAirdrop: contract paused";
        } else if (errorCode == ErrorCodes.INVALID_AMOUNT) {
            return "MerkleAirdrop: invalid amount";
        }
        return "MerkleAirdrop: unknown error";
    }
    
    /**
     * @dev 接收 ETH（用于支付 gas 费用）
     */
    receive() external payable {}
}