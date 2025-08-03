import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import csv from "csv-parser";
import { Readable } from "stream";
import { storage } from "./storage";
import { csvRowSchema, type CsvRow } from "@shared/schema";
import { generateMerkleTree, generateMerkleProof } from "./merkle-tree";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

interface ProcessedCsvData {
  valid: CsvRow[];
  invalid: { row: any; error: string; index: number }[];
}

function processCsvData(rawData: any[]): ProcessedCsvData {
  const valid: CsvRow[] = [];
  const invalid: { row: any; error: string; index: number }[] = [];
  const seenAddresses = new Set<string>();

  rawData.forEach((row, index) => {
    try {
      const validatedRow = csvRowSchema.parse(row);
      
      // Check for duplicate addresses
      const lowerAddress = validatedRow.address.toLowerCase();
      if (seenAddresses.has(lowerAddress)) {
        invalid.push({
          row,
          error: "Duplicate address",
          index: index + 1
        });
        return;
      }
      
      seenAddresses.add(lowerAddress);
      valid.push(validatedRow);
    } catch (error) {
      invalid.push({
        row,
        error: error instanceof Error ? error.message : "Invalid data format",
        index: index + 1
      });
    }
  });

  return { valid, invalid };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Download sample CSV file
  app.get("/api/sample-csv", (req, res) => {
    const sampleData = [
      "address,amount",
      "0x742d35Cc663473Cc6F8cd9D8A6a5b54f0aF7e8E8,1000.5",
      "0x8ba1f109551bD432803012645Hfd3847ce1ef6c14,750.25",
      "0x1234567890123456789012345678901234567890,500.0"
    ].join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="sample-airdrop.csv"');
    res.send(sampleData);
  });

  // Upload CSV and generate Merkle tree
  app.post("/api/upload", upload.single("csvFile"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      if (!req.file.originalname.toLowerCase().endsWith('.csv')) {
        return res.status(400).json({ error: "File must be a CSV" });
      }
      
      const { name, description, contractAddress, tokenSymbol, tokenDecimals, chainId } = req.body;
      if (!name || !name.trim()) {
        return res.status(400).json({ error: "Airdrop name is required" });
      }

      // Parse CSV
      const csvData: any[] = [];
      const stream = Readable.from(req.file.buffer);
      
      await new Promise((resolve, reject) => {
        stream
          .pipe(csv())
          .on('data', (data) => csvData.push(data))
          .on('end', resolve)
          .on('error', reject);
      });

      if (csvData.length === 0) {
        return res.status(400).json({ error: "CSV file is empty" });
      }

      if (csvData.length > 10000) {
        return res.status(400).json({ error: "Maximum 10,000 entries allowed" });
      }

      // Process and validate data
      const { valid, invalid } = processCsvData(csvData);

      if (valid.length === 0) {
        return res.status(400).json({ 
          error: "No valid entries found",
          details: { invalidCount: invalid.length, invalidEntries: invalid }
        });
      }

      // Generate Merkle tree
      const merkleTree = generateMerkleTree(valid);
      const totalAmount = valid.reduce((sum, entry) => sum + parseFloat(entry.amount), 0);

      // Store Merkle tree data
      const treeData = await storage.createMerkleTree({
        name: name.trim(),
        description: description?.trim() || null,
        contractAddress: contractAddress?.trim() || null,
        tokenSymbol: tokenSymbol?.trim() || null,
        tokenDecimals: tokenDecimals || "18",
        chainId: chainId || "1",
        root: merkleTree.root,
        totalEntries: valid.length.toString(),
        totalAmount: totalAmount.toString(),
        treeHeight: merkleTree.height.toString(),
        fileName: req.file.originalname,
      });

      // Generate and store proofs for each entry
      const airdropEntries = valid.map((entry, index) => ({
        treeId: treeData.id,
        address: entry.address,
        amount: entry.amount,
        proof: generateMerkleProof(merkleTree.leaves, merkleTree.tree, index),
        leafIndex: index.toString(),
      }));

      await storage.createAirdropEntries(airdropEntries);

      res.json({
        success: true,
        merkleRoot: merkleTree.root,
        totalEntries: valid.length,
        totalAmount,
        treeHeight: merkleTree.height,
        validEntries: valid.length,
        invalidEntries: invalid.length,
        invalidDetails: invalid.length > 0 ? invalid : undefined,
        treeId: treeData.id,
      });

    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get proof for specific address
  app.get("/api/proof/:address", async (req, res) => {
    try {
      const { address } = req.params;
      
      if (!address.match(/^0x[a-fA-F0-9]{40}$/)) {
        return res.status(400).json({ error: "Invalid Ethereum address format" });
      }

      const proof = await storage.getProofByAddress(address);
      
      if (!proof) {
        return res.status(404).json({ error: "Address not found in current tree" });
      }

      res.json(proof);
    } catch (error) {
      console.error("Proof lookup error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get current Merkle root
  app.get("/api/merkle-root", async (req, res) => {
    try {
      const root = await storage.getCurrentMerkleRoot();
      
      if (!root) {
        return res.status(404).json({ error: "No Merkle tree found" });
      }

      res.json({ root });
    } catch (error) {
      console.error("Merkle root error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // List all generated Merkle trees
  app.get("/api/trees", async (req, res) => {
    try {
      const trees = await storage.getAllMerkleTrees();
      res.json({ trees });
    } catch (error) {
      console.error("Trees list error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Download CSV for specific tree
  app.get("/api/trees/:treeId/download", async (req, res) => {
    try {
      const { treeId } = req.params;
      const entries = await storage.getEntriesByTreeId(treeId);
      const tree = await storage.getMerkleTree(treeId);
      
      if (!tree || entries.length === 0) {
        return res.status(404).json({ error: "Tree or entries not found" });
      }

      // Generate CSV content
      const csvHeader = "address,amount";
      const csvRows = entries.map(entry => `${entry.address},${entry.amount}`);
      const csvContent = [csvHeader, ...csvRows].join('\n');
      
      // Set response headers for download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${tree.name}-airdrop.csv"`);
      res.send(csvContent);
    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
