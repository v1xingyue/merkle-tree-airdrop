// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title IAirdropClaim
 * @dev 空投领取接口定义
 * @notice 所有实现空投功能的合约都应该实现此接口
 */
interface IAirdropClaim {
    // ============ Events ============
    
    /**
     * @dev 当用户成功领取空投时触发
     * @param account 领取地址
     * @param amount 领取数量
     * @param merkleProof 使用的 Merkle 证明
     */
    event AirdropClaimed(
        address indexed account, 
        uint256 amount, 
        bytes32[] merkleProof
    );
    
    /**
     * @dev 当 Merkle Root 更新时触发
     * @param oldRoot 旧的 Merkle Root
     * @param newRoot 新的 Merkle Root
     * @param updatedBy 更新操作的执行者
     */
    event MerkleRootUpdated(
        bytes32 indexed oldRoot, 
        bytes32 indexed newRoot,
        address indexed updatedBy
    );
    
    /**
     * @dev 当空投活动状态改变时触发
     * @param active 是否激活
     * @param startTime 开始时间
     * @param endTime 结束时间
     */
    event AirdropStatusChanged(
        bool active,
        uint256 startTime,
        uint256 endTime
    );

    // ============ View Functions ============
    
    /**
     * @dev 获取当前的 Merkle Root
     * @return 当前有效的 Merkle Root
     */
    function merkleRoot() external view returns (bytes32);
    
    /**
     * @dev 检查指定地址是否已经领取过空投
     * @param account 要检查的地址
     * @return 如果已领取返回 true，否则返回 false
     */
    function hasClaimed(address account) external view returns (bool);
    
    /**
     * @dev 验证 Merkle 证明的有效性（不执行领取操作）
     * @param account 领取地址
     * @param amount 领取数量
     * @param merkleProof Merkle 证明数组
     * @return 如果证明有效返回 true，否则返回 false
     */
    function verifyProof(
        address account,
        uint256 amount,
        bytes32[] memory merkleProof
    ) external view returns (bool);
    
    /**
     * @dev 检查地址的完整领取资格信息
     * @param account 要检查的地址
     * @param amount 领取数量
     * @param merkleProof Merkle 证明
     * @return eligible 是否有资格领取
     * @return claimed 是否已经领取
     * @return active 空投活动是否进行中
     * @return reason 如果不能领取，返回原因代码
     */
    function checkEligibility(
        address account,
        uint256 amount,
        bytes32[] memory merkleProof
    ) external view returns (
        bool eligible,
        bool claimed, 
        bool active,
        uint8 reason
    );
    
    /**
     * @dev 获取空投活动的统计信息
     * @return totalSupply 空投代币总供应量
     * @return totalClaimed 已领取的总数量
     * @return uniqueClaimers 唯一领取者数量
     * @return startTime 活动开始时间
     * @return endTime 活动结束时间
     */
    function getAirdropStats() external view returns (
        uint256 totalSupply,
        uint256 totalClaimed,
        uint256 uniqueClaimers,
        uint256 startTime,
        uint256 endTime
    );

    // ============ State-Changing Functions ============
    
    /**
     * @dev 领取空投代币的主要函数
     * @param amount 要领取的代币数量（包含小数位）
     * @param merkleProof Merkle 证明数组，用于验证领取资格
     * 
     * Requirements:
     * - 空投活动必须处于进行中状态
     * - 调用者不能已经领取过
     * - Merkle 证明必须有效
     * - 合约必须有足够的代币余额
     */
    function claimAirdrop(
        uint256 amount,
        bytes32[] calldata merkleProof
    ) external;
    
    /**
     * @dev 批量检查多个地址的领取状态
     * @param accounts 要检查的地址数组
     * @return 对应的领取状态数组
     */
    function batchCheckClaimed(
        address[] calldata accounts
    ) external view returns (bool[] memory);
}

/**
 * @title IAirdropAdmin  
 * @dev 空投管理员接口，包含管理功能
 */
interface IAirdropAdmin {
    /**
     * @dev 设置新的 Merkle Root（仅管理员）
     * @param newRoot 新的 Merkle Root
     */
    function setMerkleRoot(bytes32 newRoot) external;
    
    /**
     * @dev 设置空投活动时间（仅管理员）
     * @param startTime 开始时间戳
     * @param endTime 结束时间戳
     */
    function setAirdropPeriod(uint256 startTime, uint256 endTime) external;
    
    /**
     * @dev 暂停或恢复空投活动（仅管理员）
     * @param paused 是否暂停
     */
    function setPaused(bool paused) external;
    
    /**
     * @dev 紧急提取合约中的代币（仅管理员）
     * @param token 代币地址
     * @param amount 提取数量
     */
    function emergencyWithdraw(address token, uint256 amount) external;
}

/**
 * @title ErrorCodes
 * @dev 错误代码定义，用于 checkEligibility 函数的返回值
 */
library ErrorCodes {
    uint8 public constant SUCCESS = 0;
    uint8 public constant ALREADY_CLAIMED = 1;
    uint8 public constant INVALID_PROOF = 2;
    uint8 public constant AIRDROP_NOT_ACTIVE = 3;
    uint8 public constant AIRDROP_ENDED = 4;
    uint8 public constant INSUFFICIENT_BALANCE = 5;
    uint8 public constant PAUSED = 6;
    uint8 public constant INVALID_AMOUNT = 7;
}