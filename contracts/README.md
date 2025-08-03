# 智能合约文档

## 概述

此目录包含基于 Merkle 树验证的空投系统智能合约实现。

## 合约结构

### 1. IAirdropClaim.sol - 空投领取接口定义
- 定义了标准的空投领取接口
- 包含完整的事件定义和错误代码
- 支持批量操作和资格检查

### 2. MerkleAirdrop.sol - 主要实现合约
- 实现完整的 Merkle 空投功能
- 支持任何 ERC20 代币
- 包含管理员功能和安全机制

### 3. TestERC20.sol - 测试代币合约
- 用于测试的简单 ERC20 代币
- 支持铸造功能

## 核心功能

### 用户功能
- `claimAirdrop(amount, merkleProof)` - 领取空投
- `verifyProof(account, amount, proof)` - 验证证明
- `checkEligibility(account, amount, proof)` - 检查资格
- `hasClaimed(account)` - 检查是否已领取

### 管理员功能
- `setMerkleRoot(newRoot)` - 更新 Merkle Root
- `setAirdropPeriod(startTime, endTime)` - 设置活动时间
- `setPaused(paused)` - 暂停/恢复合约
- `emergencyWithdraw(token, amount)` - 紧急提取

### 查询功能
- `getAirdropStats()` - 获取统计信息
- `batchCheckClaimed(accounts)` - 批量检查状态
- `isAirdropActive()` - 检查活动状态

## 部署流程

### 1. 环境准备
```bash
cd contracts
npm install
```

### 2. 编译合约
```bash
npx hardhat compile
```

### 3. 运行测试
```bash
npx hardhat test
```

### 4. 部署合约
```bash
# 设置环境变量
export TOKEN_ADDRESS="0x..." # ERC20 代币地址
export MERKLE_ROOT="0x..."   # Merkle Root

# 部署到本地测试网
npx hardhat run scripts/deploy-merkle-airdrop.js --network localhost

# 部署到主网或测试网
npx hardhat run scripts/deploy-merkle-airdrop.js --network mainnet
```

## 接口标准

### 核心 Claim 接口
```solidity
interface IAirdropClaim {
    function claimAirdrop(uint256 amount, bytes32[] calldata merkleProof) external;
    function verifyProof(address account, uint256 amount, bytes32[] memory merkleProof) external view returns (bool);
    function hasClaimed(address account) external view returns (bool);
    function checkEligibility(address account, uint256 amount, bytes32[] memory merkleProof) 
        external view returns (bool eligible, bool claimed, bool active, uint8 reason);
}
```

### 数据格式
Merkle 叶子节点计算方式：
```solidity
bytes32 leaf = keccak256(abi.encodePacked(account, amount));
```

### 错误代码
- `0` - SUCCESS (成功)
- `1` - ALREADY_CLAIMED (已领取)
- `2` - INVALID_PROOF (无效证明)
- `3` - AIRDROP_NOT_ACTIVE (未开始)
- `4` - AIRDROP_ENDED (已结束)
- `5` - INSUFFICIENT_BALANCE (余额不足)
- `6` - PAUSED (已暂停)
- `7` - INVALID_AMOUNT (无效数量)

## 安全特性

### 1. 防重入攻击
- 使用 OpenZeppelin 的 `ReentrancyGuard`
- 状态更新在外部调用之前

### 2. 防暂停攻击
- 实现 `Pausable` 合约
- 管理员可以紧急暂停

### 3. 权限控制
- 使用 `Ownable` 控制管理功能
- 多重签名建议用于生产环境

### 4. 输入验证
- 验证 Merkle 证明
- 检查时间范围
- 防止重复领取

## 事件定义

```solidity
event AirdropClaimed(address indexed account, uint256 amount, bytes32[] merkleProof);
event MerkleRootUpdated(bytes32 indexed oldRoot, bytes32 indexed newRoot, address indexed updatedBy);
event AirdropStatusChanged(bool active, uint256 startTime, uint256 endTime);
```

## Gas 优化

### 1. 批量操作
- `batchCheckClaimed()` 批量检查状态
- `batchSetClaimed()` 批量设置状态

### 2. 存储优化
- 使用 `mapping` 而非数组存储状态
- 最小化状态变量数量

### 3. 计算优化
- 缓存重复计算结果
- 使用 view 函数减少 gas 消耗

## 与前端集成

### 1. Web3 连接
```javascript
const merkleAirdrop = new ethers.Contract(
    contractAddress,
    IAirdropClaim.abi,
    signer
);
```

### 2. 领取空投
```javascript
const tx = await merkleAirdrop.claimAirdrop(amount, merkleProof);
await tx.wait();
```

### 3. 检查资格
```javascript
const [eligible, claimed, active, reason] = await merkleAirdrop.checkEligibility(
    userAddress,
    amount,
    merkleProof
);
```

## 最佳实践

### 1. 生产部署
- 使用多重签名钱包作为 owner
- 在主网部署前充分测试
- 考虑时间锁定合约

### 2. Merkle Root 管理
- 定期备份 Merkle 树数据
- 验证新 Root 的正确性
- 记录所有根更新操作

### 3. 监控和维护
- 监控合约事件
- 定期检查余额
- 准备应急响应流程

## 兼容性

- Solidity ^0.8.0
- OpenZeppelin Contracts ^5.0.0
- 兼容 EIP-20 标准代币
- 支持所有 EVM 兼容链