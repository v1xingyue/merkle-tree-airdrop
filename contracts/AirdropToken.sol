// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title AirdropToken
 * @dev ERC20 代币合约，支持基于 Merkle 树的空投功能
 */
contract AirdropToken is ERC20, Ownable, ReentrancyGuard {
    // Merkle Root 用于验证空投资格
    bytes32 public merkleRoot;
    
    // 记录已领取空投的地址
    mapping(address => bool) public hasClaimed;
    
    // 空投总金额
    uint256 public airdropTotalAmount;
    
    // 已领取的总金额
    uint256 public claimedAmount;
    
    // 空投开始时间
    uint256 public airdropStartTime;
    
    // 空投结束时间
    uint256 public airdropEndTime;
    
    // 事件定义
    event AirdropClaimed(address indexed account, uint256 amount);
    event MerkleRootUpdated(bytes32 indexed oldRoot, bytes32 indexed newRoot);
    event AirdropTimeUpdated(uint256 startTime, uint256 endTime);
    
    /**
     * @dev 构造函数
     * @param name 代币名称
     * @param symbol 代币符号
     * @param initialSupply 初始供应量
     * @param _merkleRoot 初始 Merkle Root
     */
    constructor(
        string memory name,
        string memory symbol,
        uint256 initialSupply,
        bytes32 _merkleRoot
    ) ERC20(name, symbol) {
        _mint(msg.sender, initialSupply * 10**decimals());
        merkleRoot = _merkleRoot;
        
        // 设置默认空投时间（部署后立即开始，30天后结束）
        airdropStartTime = block.timestamp;
        airdropEndTime = block.timestamp + 30 days;
    }
    
    /**
     * @dev 设置新的 Merkle Root（仅所有者）
     * @param _merkleRoot 新的 Merkle Root
     */
    function setMerkleRoot(bytes32 _merkleRoot) external onlyOwner {
        bytes32 oldRoot = merkleRoot;
        merkleRoot = _merkleRoot;
        emit MerkleRootUpdated(oldRoot, _merkleRoot);
    }
    
    /**
     * @dev 设置空投时间范围（仅所有者）
     * @param _startTime 开始时间
     * @param _endTime 结束时间
     */
    function setAirdropTime(uint256 _startTime, uint256 _endTime) external onlyOwner {
        require(_startTime < _endTime, "Invalid time range");
        airdropStartTime = _startTime;
        airdropEndTime = _endTime;
        emit AirdropTimeUpdated(_startTime, _endTime);
    }
    
    /**
     * @dev 预存空投代币（仅所有者）
     * @param amount 要预存的代币数量
     */
    function depositAirdropTokens(uint256 amount) external onlyOwner {
        require(amount > 0, "Amount must be greater than 0");
        _transfer(msg.sender, address(this), amount);
        airdropTotalAmount += amount;
    }
    
    /**
     * @dev 领取空投代币
     * @param amount 可领取的代币数量
     * @param merkleProof Merkle 证明数组
     */
    function claimAirdrop(
        uint256 amount,
        bytes32[] calldata merkleProof
    ) external nonReentrant {
        require(block.timestamp >= airdropStartTime, "Airdrop not started");
        require(block.timestamp <= airdropEndTime, "Airdrop ended");
        require(!hasClaimed[msg.sender], "Already claimed");
        require(amount > 0, "Amount must be greater than 0");
        
        // 验证 Merkle 证明
        bytes32 leaf = keccak256(abi.encodePacked(msg.sender, amount));
        require(
            MerkleProof.verify(merkleProof, merkleRoot, leaf),
            "Invalid merkle proof"
        );
        
        // 检查合约余额是否足够
        require(balanceOf(address(this)) >= amount, "Insufficient contract balance");
        
        // 标记为已领取
        hasClaimed[msg.sender] = true;
        claimedAmount += amount;
        
        // 转账代币
        _transfer(address(this), msg.sender, amount);
        
        emit AirdropClaimed(msg.sender, amount);
    }
    
    /**
     * @dev 批量检查地址是否已领取
     * @param accounts 要检查的地址数组
     * @return 对应的领取状态数组
     */
    function batchCheckClaimed(address[] calldata accounts) 
        external 
        view 
        returns (bool[] memory) 
    {
        bool[] memory results = new bool[](accounts.length);
        for (uint256 i = 0; i < accounts.length; i++) {
            results[i] = hasClaimed[accounts[i]];
        }
        return results;
    }
    
    /**
     * @dev 验证 Merkle 证明（不执行领取）
     * @param account 领取地址
     * @param amount 领取数量
     * @param merkleProof Merkle 证明
     * @return 验证是否通过
     */
    function verifyProof(
        address account,
        uint256 amount,
        bytes32[] memory merkleProof
    ) external view returns (bool) {
        bytes32 leaf = keccak256(abi.encodePacked(account, amount));
        return MerkleProof.verify(merkleProof, merkleRoot, leaf);
    }
    
    /**
     * @dev 检查地址的领取资格和状态
     * @param account 要检查的地址
     * @param amount 领取数量
     * @param merkleProof Merkle 证明
     * @return eligible 是否有资格
     * @return claimed 是否已领取
     * @return active 空投是否进行中
     */
    function checkEligibility(
        address account,
        uint256 amount,
        bytes32[] memory merkleProof
    ) external view returns (bool eligible, bool claimed, bool active) {
        bytes32 leaf = keccak256(abi.encodePacked(account, amount));
        eligible = MerkleProof.verify(merkleProof, merkleRoot, leaf);
        claimed = hasClaimed[account];
        active = block.timestamp >= airdropStartTime && block.timestamp <= airdropEndTime;
    }
    
    /**
     * @dev 获取空投统计信息
     * @return totalAmount 空投总金额
     * @return claimed 已领取金额
     * @return remaining 剩余金额
     * @return startTime 开始时间
     * @return endTime 结束时间
     */
    function getAirdropStats() external view returns (
        uint256 totalAmount,
        uint256 claimed,
        uint256 remaining,
        uint256 startTime,
        uint256 endTime
    ) {
        totalAmount = airdropTotalAmount;
        claimed = claimedAmount;
        remaining = airdropTotalAmount - claimedAmount;
        startTime = airdropStartTime;
        endTime = airdropEndTime;
    }
    
    /**
     * @dev 紧急提取合约中的代币（仅所有者）
     * @param amount 要提取的数量
     */
    function emergencyWithdraw(uint256 amount) external onlyOwner {
        require(amount <= balanceOf(address(this)), "Insufficient balance");
        _transfer(address(this), msg.sender, amount);
    }
    
    /**
     * @dev 销毁未领取的空投代币（仅所有者，空投结束后）
     */
    function burnUnclaimedTokens() external onlyOwner {
        require(block.timestamp > airdropEndTime, "Airdrop still active");
        uint256 unclaimedAmount = balanceOf(address(this));
        if (unclaimedAmount > 0) {
            _burn(address(this), unclaimedAmount);
        }
    }
}