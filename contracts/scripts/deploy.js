const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying AirdropToken contract...");

  // 合约参数
  const name = "Airdrop Token";
  const symbol = "AIRDROP";
  const initialSupply = 1000000; // 1,000,000 tokens
  const merkleRoot = "0x0000000000000000000000000000000000000000000000000000000000000000"; // 占位符

  // 部署合约
  const AirdropToken = await ethers.getContractFactory("AirdropToken");
  const airdropToken = await AirdropToken.deploy(
    name,
    symbol,
    initialSupply,
    merkleRoot
  );

  await airdropToken.waitForDeployment();

  const contractAddress = await airdropToken.getAddress();
  console.log("AirdropToken deployed to:", contractAddress);

  // 输出部署信息
  console.log("\nDeployment Summary:");
  console.log("==================");
  console.log("Contract Address:", contractAddress);
  console.log("Token Name:", name);
  console.log("Token Symbol:", symbol);
  console.log("Initial Supply:", initialSupply.toLocaleString());
  console.log("Merkle Root:", merkleRoot);

  // 如果在测试网络上，可以进行一些初始化操作
  if (network.name !== "mainnet") {
    console.log("\nInitializing contract for testing...");
    
    // 预存一些代币用于空投
    const airdropAmount = ethers.parseEther("100000"); // 100,000 tokens
    await airdropToken.depositAirdropTokens(airdropAmount);
    console.log("Deposited", ethers.formatEther(airdropAmount), "tokens for airdrop");
    
    // 获取空投统计信息
    const stats = await airdropToken.getAirdropStats();
    console.log("Airdrop Total Amount:", ethers.formatEther(stats.totalAmount));
    console.log("Airdrop Start Time:", new Date(Number(stats.startTime) * 1000).toISOString());
    console.log("Airdrop End Time:", new Date(Number(stats.endTime) * 1000).toISOString());
  }

  // 验证合约（如果在 Etherscan 支持的网络上）
  if (network.name !== "hardhat" && network.name !== "localhost") {
    console.log("\nWaiting for block confirmations...");
    await airdropToken.deploymentTransaction().wait(5);
    
    console.log("Verifying contract on Etherscan...");
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [name, symbol, initialSupply, merkleRoot],
      });
      console.log("Contract verified successfully");
    } catch (error) {
      console.log("Verification failed:", error.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });