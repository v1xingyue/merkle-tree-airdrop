import { 
  type User, 
  type InsertUser, 
  type MerkleTreeData, 
  type InsertMerkleTreeData,
  type AirdropEntry,
  type InsertAirdropEntry,
  type MerkleProofResponse
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Merkle tree operations
  createMerkleTree(data: InsertMerkleTreeData): Promise<MerkleTreeData>;
  getMerkleTree(id: string): Promise<MerkleTreeData | undefined>;
  getCurrentMerkleRoot(): Promise<string | null>;
  getAllMerkleTrees(): Promise<MerkleTreeData[]>;
  
  // Airdrop entry operations
  createAirdropEntries(entries: InsertAirdropEntry[]): Promise<AirdropEntry[]>;
  getProofByAddress(address: string): Promise<MerkleProofResponse | null>;
  getEntriesByTreeId(treeId: string): Promise<AirdropEntry[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private merkleTrees: Map<string, MerkleTreeData>;
  private airdropEntries: Map<string, AirdropEntry>;
  private currentTreeId: string | null;

  constructor() {
    this.users = new Map();
    this.merkleTrees = new Map();
    this.airdropEntries = new Map();
    this.currentTreeId = null;
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createMerkleTree(data: InsertMerkleTreeData): Promise<MerkleTreeData> {
    const id = randomUUID();
    const merkleTree: MerkleTreeData = { 
      ...data, 
      description: data.description || null,
      id, 
      createdAt: new Date() 
    };
    this.merkleTrees.set(id, merkleTree);
    this.currentTreeId = id;
    return merkleTree;
  }

  async getMerkleTree(id: string): Promise<MerkleTreeData | undefined> {
    return this.merkleTrees.get(id);
  }

  async getCurrentMerkleRoot(): Promise<string | null> {
    if (!this.currentTreeId) return null;
    const tree = this.merkleTrees.get(this.currentTreeId);
    return tree?.root || null;
  }

  async getAllMerkleTrees(): Promise<MerkleTreeData[]> {
    return Array.from(this.merkleTrees.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createAirdropEntries(entries: InsertAirdropEntry[]): Promise<AirdropEntry[]> {
    const createdEntries: AirdropEntry[] = [];
    
    for (const entry of entries) {
      const id = randomUUID();
      const airdropEntry: AirdropEntry = { ...entry, id };
      this.airdropEntries.set(id, airdropEntry);
      createdEntries.push(airdropEntry);
    }
    
    return createdEntries;
  }

  async getProofByAddress(address: string): Promise<MerkleProofResponse | null> {
    const entry = Array.from(this.airdropEntries.values())
      .find(e => e.address.toLowerCase() === address.toLowerCase());
    
    if (!entry) return null;
    
    return {
      address: entry.address,
      amount: entry.amount,
      proof: entry.proof as string[],
      leafIndex: parseInt(entry.leafIndex),
    };
  }

  async getEntriesByTreeId(treeId: string): Promise<AirdropEntry[]> {
    return Array.from(this.airdropEntries.values())
      .filter(entry => entry.treeId === treeId);
  }
}

import { DatabaseStorage } from "./db-storage";

export const storage = new DatabaseStorage();
