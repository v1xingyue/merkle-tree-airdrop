const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying MerkleAirdrop contract...");

  // 获取部署账户
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  // 部署参数配置
  const config = {
    // 代币地址（如果是新部署的代币，需要先部署代币合约）
    tokenAddress: process.env.TOKEN_ADDRESS || "0x0000000000000000000000000000000000000000", // 替换为实际代币地址
    
    // Merkle Root（从 Merkle 树生成系统获取）
    merkleRoot: process.env.MERKLE_ROOT || "0x0000000000000000000000000000000000000000000000000000000000000000",
    
    // 空投时间设置
    startTime: Math.floor(Date.now() / 1000), // 当前时间
    endTime: Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60), // 30天后
  };

  // 验证配置
  if (config.tokenAddress === "0x0000000000000000000000000000000000000000") {
    console.log("Warning: Using zero address for token. Please set TOKEN_ADDRESS environment variable.");
  }
  
  if (config.merkleRoot === "0x0000000000000000000000000000000000000000000000000000000000000000") {
    console.log("Warning: Using zero merkle root. Please set MERKLE_ROOT environment variable.");
  }

  // 部署合约
  const MerkleAirdrop = await ethers.getContractFactory("MerkleAirdrop");
  const merkleAirdrop = await MerkleAirdrop.deploy(
    config.tokenAddress,
    config.merkleRoot,
    config.startTime,
    config.endTime
  );

  await merkleAirdrop.waitForDeployment();
  const contractAddress = await merkleAirdrop.getAddress();

  console.log("\n🎉 MerkleAirdrop deployed successfully!");
  console.log("==========================================");
  console.log("Contract Address:", contractAddress);
  console.log("Token Address:", config.tokenAddress);
  console.log("Merkle Root:", config.merkleRoot);
  console.log("Start Time:", new Date(config.startTime * 1000).toISOString());
  console.log("End Time:", new Date(config.endTime * 1000).toISOString());

  // 验证部署
  console.log("\n📋 Verifying deployment...");
  const deployedMerkleRoot = await merkleAirdrop.merkleRoot();
  const deployedToken = await merkleAirdrop.token();
  const isActive = await merkleAirdrop.isAirdropActive();

  console.log("✅ Deployed Merkle Root:", deployedMerkleRoot);
  console.log("✅ Deployed Token Address:", deployedToken);
  console.log("✅ Is Airdrop Active:", isActive);

  // 如果在测试网络，进行一些初始化操作
  if (network.name !== "mainnet") {
    console.log("\n🧪 Performing test network initialization...");
    
    try {
      // 获取合约统计信息
      const stats = await merkleAirdrop.getAirdropStats();
      console.log("📊 Airdrop Stats:");
      console.log("  - Total Supply:", ethers.formatEther(stats[0]));
      console.log("  - Total Claimed:", ethers.formatEther(stats[1]));
      console.log("  - Unique Claimers:", stats[2].toString());
      console.log("  - Start Time:", new Date(Number(stats[3]) * 1000).toISOString());
      console.log("  - End Time:", new Date(Number(stats[4]) * 1000).toISOString());
    } catch (error) {
      console.log("⚠️  Could not fetch stats:", error.message);
    }
  }

  // 保存部署信息到文件
  const deploymentInfo = {
    networkName: network.name,
    contractAddress: contractAddress,
    tokenAddress: config.tokenAddress,
    merkleRoot: config.merkleRoot,
    startTime: config.startTime,
    endTime: config.endTime,
    deployedAt: new Date().toISOString(),
    deployedBy: deployer.address,
    transactionHash: merkleAirdrop.deploymentTransaction().hash,
  };

  const fs = require('fs');
  const deploymentFile = `deployment-${network.name}-${Date.now()}.json`;
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\n💾 Deployment info saved to: ${deploymentFile}`);

  // 验证合约（如果在支持的网络上）
  if (network.name !== "hardhat" && network.name !== "localhost") {
    console.log("\n🔍 Waiting for block confirmations...");
    await merkleAirdrop.deploymentTransaction().wait(5);
    
    console.log("🔗 Verifying contract on Etherscan...");
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [
          config.tokenAddress,
          config.merkleRoot,
          config.startTime,
          config.endTime
        ],
      });
      console.log("✅ Contract verified successfully!");
    } catch (error) {
      console.log("❌ Verification failed:", error.message);
    }
  }

  // 输出使用说明
  console.log("\n📚 Usage Instructions:");
  console.log("=====================");
  console.log("1. Set the Merkle Root using setMerkleRoot() if needed:");
  console.log(`   merkleAirdrop.setMerkleRoot("YOUR_MERKLE_ROOT")`);
  console.log("\n2. Deposit tokens to the contract:");
  console.log(`   token.transfer("${contractAddress}", amount)`);
  console.log("\n3. Users can claim using claimAirdrop():");
  console.log(`   merkleAirdrop.claimAirdrop(amount, merkleProof)`);
  console.log("\n4. Check eligibility:");
  console.log(`   merkleAirdrop.checkEligibility(address, amount, proof)`);

  console.log("\n🎯 Next Steps:");
  console.log("- Update your frontend to use contract address:", contractAddress);
  console.log("- Deposit airdrop tokens to the contract");
  console.log("- Update the Merkle root with the actual root from your system");
  console.log("- Test the claim functionality");

  return {
    contractAddress,
    merkleAirdrop,
    config
  };
}

// 处理错误
main()
  .then((result) => {
    console.log("\n✨ Deployment completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });