# Replit.md

## Overview

This is a full-stack Merkle Tree Generator application designed for airdrop processing. The system allows users to upload CSV files containing wallet addresses and token amounts, automatically generates Merkle trees for efficient verification, and provides API endpoints for retrieving Merkle proofs. The application is built with a React frontend using shadcn/ui components and an Express.js backend with TypeScript throughout.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite with React plugin for development and bundling

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **File Processing**: Multer for handling CSV file uploads with in-memory storage
- **CSV Parsing**: csv-parser library for processing uploaded files
- **Data Validation**: Zod schemas for type-safe data validation
- **Storage Pattern**: Interface-based storage abstraction (currently in-memory implementation)

### Data Storage Design
- **Database**: PostgreSQL configured via Drizzle ORM (actively connected and in use)
- **Schema**: Enhanced with contract configuration fields (contract_address, token_symbol, token_decimals, chain_id)
- **ORM**: Drizzle with Neon Database serverless driver
- **Migrations**: Drizzle Kit for schema management and migrations
- **Storage Implementation**: Upgraded from MemStorage to DatabaseStorage for persistent data

### Smart Contract Integration (Added 2025-02-02)
- **Contract Configuration**: Added optional fields for contract address, token symbol, decimals, and chain ID
- **Frontend Forms**: Enhanced upload form with contract configuration section
- **API Enhancement**: Upload endpoint now accepts and stores contract metadata
- **Documentation**: Complete README with API docs and smart contract interfaces
- **Sample Contract**: Full AirdropToken.sol implementation with Merkle proof verification

### Merkle Tree Implementation
- **Algorithm**: Ethers.js keccak256-based Merkle tree generation (Ethereum-compatible)
- **Proof Generation**: Efficient proof calculation for address verification
- **Data Structure**: Binary tree with configurable height based on entry count
- **Validation**: Duplicate address detection and data format validation
- **Smart Contract Ready**: Generated proofs are compatible with Ethereum smart contracts

### API Design
- **REST Endpoints**: 
  - POST /api/upload - CSV file processing and tree generation
  - GET /api/proof/:address - Merkle proof retrieval
  - GET /api/merkle-root - Current tree root hash
  - GET /api/trees - List all generated trees
- **Error Handling**: Centralized error middleware with structured responses
- **Request Logging**: Custom middleware for API request monitoring

### File Upload System
- **Storage**: Multer with memory storage (10MB limit)
- **Validation**: File type checking and size restrictions
- **Processing**: Stream-based CSV parsing for memory efficiency
- **Error Recovery**: Detailed validation reporting for invalid entries

### Development Workflow
- **Development**: Vite dev server with HMR and Express backend
- **Production**: Vite build + esbuild for server bundling
- **Type Safety**: Shared types between client and server via /shared directory
- **Code Quality**: TypeScript strict mode with comprehensive type checking

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting
- **Drizzle ORM**: Type-safe database operations and schema management

### UI and Styling
- **Radix UI**: Accessible component primitives for complex UI elements
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **Lucide React**: Consistent icon library for UI elements

### Development Tools
- **Replit Integration**: Custom plugins for development environment
- **Vite Plugins**: Runtime error overlay and cartographer for debugging
- **TypeScript**: Full-stack type safety with path mapping

### File Processing
- **Multer**: Express middleware for multipart/form-data handling
- **csv-parser**: Streaming CSV parsing for large file processing

### State Management
- **TanStack Query**: Server state caching, synchronization, and error handling
- **React Hook Form**: Form state management with validation

### Cryptography
- **Node.js Crypto**: Built-in crypto module for SHA-256 hashing in Merkle tree operations