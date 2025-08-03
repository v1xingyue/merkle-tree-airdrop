# GitHub 推送指南

由于 Replit 环境限制，您需要手动将项目推送到 GitHub。以下是详细步骤：

## 步骤 1: 在 GitHub 上创建新仓库

1. 访问 https://github.com/new
2. 设置仓库名称，例如：`merkle-airdrop-system`
3. 添加描述：`A comprehensive Merkle tree-based airdrop management system with smart contract integration`
4. 选择 Public 或 Private
5. **不要** 初始化 README、.gitignore 或 license（我们已经准备好了）
6. 点击 "Create repository"

## 步骤 2: 本地设置和推送

在您的本地终端中运行以下命令：

### 2.1 下载项目代码
```bash
# 从 Replit 下载所有文件到本地目录
# 您可以使用 Replit 的下载功能或 git clone
```

### 2.2 初始化 Git 仓库
```bash
cd merkle-airdrop-system
git init
git branch -M main
```

### 2.3 添加远程仓库
```bash
# 替换 YOUR_USERNAME 和 YOUR_REPO_NAME
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
```

### 2.4 添加和提交文件
```bash
git add .
git commit -m "Initial commit: Merkle Airdrop System

Features:
- CSV file upload and Merkle tree generation
- PostgreSQL database with persistent storage  
- React frontend with airdrop management and claim pages
- Smart contract integration with configurable parameters
- Complete API documentation and example contracts
- Wallet connection and proof verification"
```

### 2.5 推送到 GitHub
```bash
git push -u origin main
```

## 步骤 3: 设置环境变量

在 GitHub 仓库中，建议添加以下环境变量说明：

### 3.1 创建 .env.example 文件
```env
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/airdrop_db

# Optional: If using Neon Database
# DATABASE_URL=postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/neondb

# Development
NODE_ENV=development
```

### 3.2 在 README.md 中添加部署说明
项目已包含完整的 README.md 文件，包含：
- 安装和配置说明
- API 文档
- 智能合约接口定义
- 开发指南

## 项目结构概览

您的项目包含以下关键文件：

```
merkle-airdrop-system/
├── client/                 # React 前端应用
│   ├── src/
│   │   ├── components/    # UI 组件
│   │   ├── pages/        # 页面组件
│   │   └── lib/          # 工具函数
├── server/                # Express 后端
│   ├── routes.ts         # API 路由
│   ├── storage.ts        # 存储接口
│   ├── db-storage.ts     # 数据库实现
│   └── merkle-tree.ts    # Merkle 树生成
├── shared/               # 共享类型定义
│   └── schema.ts         # 数据库 Schema
├── contracts/            # 智能合约
│   ├── AirdropToken.sol  # 示例空投合约
│   ├── package.json      # 合约依赖
│   └── scripts/          # 部署脚本
├── README.md             # 完整项目文档
├── package.json          # 项目依赖
├── .gitignore           # Git 忽略文件
└── replit.md            # 项目架构文档
```

## 功能特性

✅ **核心功能**
- CSV 文件上传和验证
- Merkle 树生成和存储
- Merkle 证明查询和验证
- PostgreSQL 数据库持久化

✅ **前端界面**
- 响应式 React 应用
- 空投管理页面 (/airdrop)
- 空投领取页面 (/claim)
- 钱包连接功能 (MetaMask)

✅ **智能合约集成**
- 合约配置字段（地址、代币信息、链ID）
- 完整的示例 AirdropToken.sol 合约
- Merkle 证明验证接口

✅ **开发者友好**
- 完整的 API 文档
- TypeScript 全栈支持
- Drizzle ORM 数据库管理
- 智能合约部署脚本

## 下一步建议

1. **推送到 GitHub** - 按照上述步骤操作
2. **设置 CI/CD** - 可以使用 GitHub Actions 进行自动部署
3. **部署到生产环境** - 推荐使用 Vercel、Railway 或 Heroku
4. **配置域名** - 为生产环境设置自定义域名
5. **智能合约部署** - 使用 contracts/ 目录中的脚本部署到主网或测试网

## 技术栈总结

- **前端**: React 18 + TypeScript + Tailwind CSS + shadcn/ui
- **后端**: Node.js + Express + TypeScript
- **数据库**: PostgreSQL + Drizzle ORM
- **智能合约**: Solidity + Hardhat + OpenZeppelin
- **构建工具**: Vite
- **状态管理**: TanStack Query

此项目已准备好用于生产环境部署和进一步开发。