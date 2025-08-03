const { expect } = require("chai");
const { ethers } = require("hardhat");
const { MerkleTree } = require("merkletreejs");

describe("MerkleAirdrop", function () {
  let merkleAirdrop;
  let token;
  let owner;
  let user1;
  let user2;
  let user3;
  let merkleTree;
  let merkleRoot;
  let claims;

  beforeEach(async function () {
    // 获取测试账户
    [owner, user1, user2, user3] = await ethers.getSigners();

    // 部署测试代币
    const TestToken = await ethers.getContractFactory("TestERC20");
    token = await TestToken.deploy("Test Token", "TEST", ethers.parseEther("1000000"));

    // 创建空投数据
    claims = [
      { address: user1.address, amount: ethers.parseEther("100") },
      { address: user2.address, amount: ethers.parseEther("200") },
      { address: user3.address, amount: ethers.parseEther("300") },
    ];

    // 生成 Merkle 树
    const leaves = claims.map(claim => 
      ethers.keccak256(ethers.solidityPacked(["address", "uint256"], [claim.address, claim.amount]))
    );
    merkleTree = new MerkleTree(leaves, ethers.keccak256, { sortPairs: true });
    merkleRoot = merkleTree.getHexRoot();

    // 部署空投合约
    const startTime = Math.floor(Date.now() / 1000);
    const endTime = startTime + 86400; // 24小时后

    const MerkleAirdrop = await ethers.getContractFactory("MerkleAirdrop");
    merkleAirdrop = await MerkleAirdrop.deploy(
      await token.getAddress(),
      merkleRoot,
      startTime,
      endTime
    );

    // 向合约转入代币
    await token.transfer(await merkleAirdrop.getAddress(), ethers.parseEther("1000"));
  });

  describe("Deployment", function () {
    it("Should set the correct token address", async function () {
      expect(await merkleAirdrop.token()).to.equal(await token.getAddress());
    });

    it("Should set the correct merkle root", async function () {
      expect(await merkleAirdrop.merkleRoot()).to.equal(merkleRoot);
    });

    it("Should be active", async function () {
      expect(await merkleAirdrop.isAirdropActive()).to.be.true;
    });
  });

  describe("Merkle Proof Verification", function () {
    it("Should verify valid proofs", async function () {
      for (const claim of claims) {
        const leaf = ethers.keccak256(
          ethers.solidityPacked(["address", "uint256"], [claim.address, claim.amount])
        );
        const proof = merkleTree.getHexProof(leaf);
        
        expect(await merkleAirdrop.verifyProof(claim.address, claim.amount, proof)).to.be.true;
      }
    });

    it("Should reject invalid proofs", async function () {
      const invalidProof = ["0x1234567890123456789012345678901234567890123456789012345678901234"];
      expect(await merkleAirdrop.verifyProof(user1.address, ethers.parseEther("100"), invalidProof)).to.be.false;
    });

    it("Should reject wrong amounts", async function () {
      const leaf = ethers.keccak256(
        ethers.solidityPacked(["address", "uint256"], [user1.address, ethers.parseEther("100")])
      );
      const proof = merkleTree.getHexProof(leaf);
      
      expect(await merkleAirdrop.verifyProof(user1.address, ethers.parseEther("999"), proof)).to.be.false;
    });
  });

  describe("Eligibility Checking", function () {
    it("Should return correct eligibility for valid user", async function () {
      const claim = claims[0];
      const leaf = ethers.keccak256(
        ethers.solidityPacked(["address", "uint256"], [claim.address, claim.amount])
      );
      const proof = merkleTree.getHexProof(leaf);

      const [eligible, claimed, active, reason] = await merkleAirdrop.checkEligibility(
        claim.address, 
        claim.amount, 
        proof
      );

      expect(eligible).to.be.true;
      expect(claimed).to.be.false;
      expect(active).to.be.true;
      expect(reason).to.equal(0); // SUCCESS
    });

    it("Should return correct error for invalid proof", async function () {
      const invalidProof = ["0x1234567890123456789012345678901234567890123456789012345678901234"];
      
      const [eligible, claimed, active, reason] = await merkleAirdrop.checkEligibility(
        user1.address,
        ethers.parseEther("100"),
        invalidProof
      );

      expect(eligible).to.be.false;
      expect(reason).to.equal(2); // INVALID_PROOF
    });
  });

  describe("Claiming", function () {
    it("Should allow valid claims", async function () {
      const claim = claims[0];
      const leaf = ethers.keccak256(
        ethers.solidityPacked(["address", "uint256"], [claim.address, claim.amount])
      );
      const proof = merkleTree.getHexProof(leaf);

      const initialBalance = await token.balanceOf(user1.address);

      await expect(merkleAirdrop.connect(user1).claimAirdrop(claim.amount, proof))
        .to.emit(merkleAirdrop, "AirdropClaimed")
        .withArgs(user1.address, claim.amount, proof);

      const finalBalance = await token.balanceOf(user1.address);
      expect(finalBalance - initialBalance).to.equal(claim.amount);
      expect(await merkleAirdrop.hasClaimed(user1.address)).to.be.true;
    });

    it("Should prevent double claiming", async function () {
      const claim = claims[0];
      const leaf = ethers.keccak256(
        ethers.solidityPacked(["address", "uint256"], [claim.address, claim.amount])
      );
      const proof = merkleTree.getHexProof(leaf);

      // 第一次领取
      await merkleAirdrop.connect(user1).claimAirdrop(claim.amount, proof);

      // 第二次领取应该失败
      await expect(merkleAirdrop.connect(user1).claimAirdrop(claim.amount, proof))
        .to.be.revertedWith("MerkleAirdrop: already claimed");
    });

    it("Should reject invalid proofs", async function () {
      const invalidProof = ["0x1234567890123456789012345678901234567890123456789012345678901234"];

      await expect(merkleAirdrop.connect(user1).claimAirdrop(ethers.parseEther("100"), invalidProof))
        .to.be.revertedWith("MerkleAirdrop: invalid merkle proof");
    });

    it("Should update statistics correctly", async function () {
      const claim = claims[0];
      const leaf = ethers.keccak256(
        ethers.solidityPacked(["address", "uint256"], [claim.address, claim.amount])
      );
      const proof = merkleTree.getHexProof(leaf);

      await merkleAirdrop.connect(user1).claimAirdrop(claim.amount, proof);

      expect(await merkleAirdrop.totalClaimed()).to.equal(claim.amount);
      expect(await merkleAirdrop.uniqueClaimers()).to.equal(1);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to update merkle root", async function () {
      const newRoot = "0x1234567890123456789012345678901234567890123456789012345678901234";
      
      await expect(merkleAirdrop.setMerkleRoot(newRoot))
        .to.emit(merkleAirdrop, "MerkleRootUpdated")
        .withArgs(merkleRoot, newRoot, owner.address);

      expect(await merkleAirdrop.merkleRoot()).to.equal(newRoot);
    });

    it("Should allow owner to pause contract", async function () {
      await merkleAirdrop.setPaused(true);
      expect(await merkleAirdrop.paused()).to.be.true;

      const claim = claims[0];
      const leaf = ethers.keccak256(
        ethers.solidityPacked(["address", "uint256"], [claim.address, claim.amount])
      );
      const proof = merkleTree.getHexProof(leaf);

      await expect(merkleAirdrop.connect(user1).claimAirdrop(claim.amount, proof))
        .to.be.revertedWith("Pausable: paused");
    });

    it("Should allow emergency withdrawal", async function () {
      const amount = ethers.parseEther("100");
      const initialBalance = await token.balanceOf(owner.address);

      await merkleAirdrop.emergencyWithdraw(await token.getAddress(), amount);

      const finalBalance = await token.balanceOf(owner.address);
      expect(finalBalance - initialBalance).to.equal(amount);
    });

    it("Should prevent non-owner from admin functions", async function () {
      await expect(merkleAirdrop.connect(user1).setMerkleRoot("0x1234567890123456789012345678901234567890123456789012345678901234"))
        .to.be.revertedWith("Ownable: caller is not the owner");
    });
  });

  describe("Batch Operations", function () {
    it("Should check multiple addresses at once", async function () {
      const addresses = [user1.address, user2.address, user3.address];
      const results = await merkleAirdrop.batchCheckClaimed(addresses);

      expect(results).to.deep.equal([false, false, false]);
    });
  });
});

// 测试用的简单 ERC20 代币合约
const TestERC20Source = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract TestERC20 is ERC20 {
    constructor(string memory name, string memory symbol, uint256 initialSupply) ERC20(name, symbol) {
        _mint(msg.sender, initialSupply);
    }
}
`;