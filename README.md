# Merkle Airdrop System

一个基于 Merkle 树的空投管理系统，支持 CSV 文件上传、Merkle 证明生成和智能合约集成。

## 功能特性

- 📁 CSV 文件上传和验证
- 🌳 Merkle 树生成和存储
- 🔍 Merkle 证明查询和验证
- 💾 PostgreSQL 数据库持久化存储
- 🎯 空投元数据管理（名称、描述、合约信息）
- 💼 钱包连接和空投领取界面
- 📊 空投活动管理面板

## 技术栈

### 前端
- React 18 + TypeScript
- Vite 构建工具
- Tailwind CSS + shadcn/ui 组件库
- TanStack Query 状态管理
- Wouter 路由

### 后端
- Node.js + Express
- TypeScript
- Drizzle ORM + PostgreSQL
- Multer 文件上传
- Ethers.js Merkle 树生成

## 快速开始

### 环境要求
- Node.js 16+
- PostgreSQL 数据库

### 安装依赖
```bash
npm install
```

### 环境配置
创建 `.env` 文件：
```env
DATABASE_URL=postgresql://username:password@localhost:5432/airdrop_db
```

### 数据库迁移
```bash
npm run db:push
```

### 启动开发服务器
```bash
npm run dev
```

应用将在 http://localhost:5000 启动

## API 接口

### 上传 CSV 并生成 Merkle 树
```http
POST /api/upload
Content-Type: multipart/form-data

参数:
- csvFile: CSV 文件
- name: 空投名称 (必需)
- description: 空投描述 (可选)
- contractAddress: 合约地址 (可选)
- tokenSymbol: 代币符号 (可选)
- tokenDecimals: 代币精度 (可选，默认 18)
- chainId: 链 ID (可选，默认 1)

响应:
{
  "success": true,
  "treeId": "tree-uuid",
  "root": "0x...",
  "totalEntries": 1000,
  "totalAmount": "50000.00"
}
```

### 获取 Merkle 证明
```http
GET /api/proof/:address

响应:
{
  "address": "0x...",
  "amount": "100.00", 
  "proof": ["0x...", "0x..."],
  "leaf": "0x...",
  "root": "0x..."
}
```

### 获取当前 Merkle Root
```http
GET /api/merkle-root

响应:
{
  "root": "0x..."
}
```

### 获取所有空投活动
```http
GET /api/trees

响应:
{
  "trees": [
    {
      "id": "uuid",
      "name": "Community Airdrop",
      "description": "Q1 2024 rewards",
      "contractAddress": "0x...",
      "tokenSymbol": "TOKEN",
      "tokenDecimals": "18",
      "chainId": "1",
      "root": "0x...",
      "totalEntries": "1000",
      "totalAmount": "50000.00",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### 下载空投 CSV
```http
GET /api/trees/:id/download

响应: CSV 文件下载
```

## 智能合约集成

### Claim 接口定义

智能合约应实现以下接口用于空投领取：

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

interface IAirdropClaim {
    /**
     * @dev 领取空投代币
     * @param amount 可领取的代币数量 (包含精度)
     * @param merkleProof Merkle 证明数组
     */
    function claim(uint256 amount, bytes32[] calldata merkleProof) external;
    
    /**
     * @dev 检查地址是否已领取
     * @param account 要检查的地址
     * @return 是否已领取
     */
    function isClaimed(address account) external view returns (bool);
    
    /**
     * @dev 验证 Merkle 证明
     * @param account 领取地址
     * @param amount 领取数量
     * @param merkleProof Merkle 证明
     * @return 验证是否通过
     */
    function verify(
        address account,
        uint256 amount,
        bytes32[] memory merkleProof
    ) external view returns (bool);
    
    /**
     * @dev 获取当前 Merkle Root
     * @return 当前的 Merkle Root
     */
    function merkleRoot() external view returns (bytes32);
}

// 事件定义
event Claimed(address indexed account, uint256 amount);
event MerkleRootUpdated(bytes32 indexed oldRoot, bytes32 indexed newRoot);
```

### 数据格式

系统生成的 Merkle 树使用以下格式：

```solidity
// Leaf 节点计算方式
bytes32 leaf = keccak256(abi.encodePacked(account, amount));

// Merkle 证明验证
function verifyProof(
    bytes32[] memory proof,
    bytes32 root,
    bytes32 leaf
) internal pure returns (bool) {
    bytes32 computedHash = leaf;
    
    for (uint256 i = 0; i < proof.length; i++) {
        bytes32 proofElement = proof[i];
        if (computedHash <= proofElement) {
            computedHash = keccak256(abi.encodePacked(computedHash, proofElement));
        } else {
            computedHash = keccak256(abi.encodePacked(proofElement, computedHash));
        }
    }
    
    return computedHash == root;
}
```

## CSV 文件格式

### 必需列
- `address`: 以太坊钱包地址 (0x...)
- `amount`: 空投数量 (数字格式)

### 示例 CSV
```csv
address,amount
0x742d35Cc663C7bAB1cC173BcC1E2B912a7a1d3A1,1000.50
0x8ba1f109551bD432803012645Hac136c86dbA92E3,2500.00
0x123456789abcdef123456789abcdef123456789a,750.25
```

### 验证规则
- 地址必须是有效的以太坊格式
- 数量必须是正数
- 不允许重复地址
- 单次最多支持 10,000 条记录

## 开发指南

### 项目结构
```
├── client/               # React 前端
│   ├── src/
│   │   ├── components/   # UI 组件
│   │   ├── pages/       # 页面组件
│   │   └── lib/         # 工具函数
├── server/              # Express 后端
│   ├── routes.ts        # API 路由
│   ├── storage.ts       # 存储接口
│   ├── db-storage.ts    # 数据库实现
│   └── merkle-tree.ts   # Merkle 树生成
├── shared/              # 共享类型定义
│   └── schema.ts        # 数据库 Schema
└── contracts/           # 智能合约示例
```

### 数据库 Schema

```sql
-- 空投活动表
CREATE TABLE merkle_tree_data (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    contract_address TEXT,
    token_symbol TEXT,
    token_decimals DECIMAL DEFAULT 18,
    chain_id DECIMAL DEFAULT 1,
    root TEXT NOT NULL,
    total_entries DECIMAL NOT NULL,
    total_amount DECIMAL NOT NULL,
    tree_height DECIMAL NOT NULL,
    file_name TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 空投条目表
CREATE TABLE airdrop_entries (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    tree_id VARCHAR REFERENCES merkle_tree_data(id),
    address TEXT NOT NULL,
    amount DECIMAL NOT NULL,
    proof JSONB NOT NULL,
    leaf_index DECIMAL NOT NULL
);
```

## 许可证

MIT License