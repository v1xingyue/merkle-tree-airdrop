# Merkle Tree Generator for Airdrops

一个用于处理CSV文件并生成Merkle树数据的全栈应用，专门用于空投处理。该系统允许用户上传包含钱包地址和代币数量的CSV文件，自动生成用于高效验证的Merkle树，并提供API端点来检索Merkle证明。

## 功能特性

- ✅ **CSV文件上传和验证** - 支持拖放上传，自动验证地址格式和金额
- ✅ **Merkle树生成** - 使用SHA256算法生成安全的Merkle树
- ✅ **数据存储** - 完整的数据库架构存储树数据和证明
- ✅ **证明查询** - 快速查询任何地址的Merkle证明
- ✅ **现代化UI** - 使用React和shadcn/ui组件构建的响应式界面
- ✅ **REST API** - 完整的API端点支持第三方集成

## 技术架构

### 前端
- **React 18** with TypeScript
- **shadcn/ui** components (基于 Radix UI)
- **Tailwind CSS** 样式系统
- **TanStack Query** 状态管理
- **Wouter** 路由
- **Vite** 构建工具

### 后端
- **Node.js** with Express.js
- **TypeScript** 全栈类型安全
- **Multer** 文件上传处理
- **csv-parser** CSV解析
- **Zod** 数据验证

### 数据库
- **PostgreSQL** (通过 Drizzle ORM)
- **Neon Database** serverless 驱动
- **Drizzle Kit** 迁移管理

## API 端点

| 方法 | 端点 | 描述 |
|------|------|------|
| POST | `/api/upload` | 上传CSV文件并生成Merkle树 |
| GET | `/api/proof/:address` | 获取特定地址的Merkle证明 |
| GET | `/api/merkle-root` | 获取当前Merkle根哈希 |
| GET | `/api/trees` | 列出所有生成的Merkle树 |

## CSV 文件格式

上传的CSV文件必须包含以下列：

```csv
address,amount
0x742d35Cc663...C173BcC1E,1000.50
0x8ba1f109551...86dbA92E3,2500.00
0x123456789ab...def123456,750.25
```

### 验证规则
- 地址必须是有效的以太坊地址格式 (0x...)
- 金额必须是正数
- 不允许重复地址
- 每个文件最多10,000条记录

## 快速开始

### 前提条件
- Node.js 20+
- PostgreSQL 数据库

### 安装和运行

1. **克隆仓库**
```bash
git clone <your-repo-url>
cd merkle-tree-generator
```

2. **安装依赖**
```bash
npm install
```

3. **配置环境变量**
创建 `.env` 文件：
```env
DATABASE_URL=your_postgresql_connection_string
NODE_ENV=development
```

4. **运行数据库迁移**
```bash
npx drizzle-kit push
```

5. **启动开发服务器**
```bash
npm run dev
```

应用将在 http://localhost:5000 启动。

## 项目结构

```
├── client/                 # React 前端
│   ├── src/
│   │   ├── components/     # UI 组件
│   │   ├── lib/           # 工具库
│   │   ├── pages/         # 页面组件
│   │   └── hooks/         # React hooks
├── server/                # Express 后端
│   ├── index.ts          # 服务器入口
│   ├── routes.ts         # API 路由
│   └── storage.ts        # 数据存储接口
├── shared/               # 共享类型和模式
│   └── schema.ts         # 数据库模式和验证
└── package.json
```

## Merkle树实现

该应用使用自定义的SHA-256基础Merkle树实现：

- **叶子节点生成**: `hash(address + amount)`
- **内部节点**: `hash(左子节点 + 右子节点)`
- **证明生成**: 高效的证明计算用于地址验证
- **验证**: 客户端可以验证任何地址的Merkle证明

## 部署

### 使用 Replit
该项目已配置为在Replit上运行。只需点击部署按钮即可部署到生产环境。

### 手动部署
1. 构建项目：`npm run build`
2. 设置生产环境变量
3. 运行生产服务器：`npm start`

## 许可证

MIT License

## 贡献

欢迎提交问题和拉取请求。对于重大更改，请先开启问题讨论您想要改变的内容。