import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import { 
  type User, 
  type InsertUser, 
  type MerkleTreeData, 
  type InsertMerkleTreeData,
  type AirdropEntry,
  type InsertAirdropEntry,
  type MerkleProofResponse,
  users,
  merkleTreeData,
  airdropEntries
} from "@shared/schema";
import type { IStorage } from "./storage";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(users).values(user).returning();
    return result[0];
  }

  async createMerkleTree(data: InsertMerkleTreeData): Promise<MerkleTreeData> {
    const result = await db.insert(merkleTreeData).values(data).returning();
    return result[0];
  }

  async getMerkleTree(id: string): Promise<MerkleTreeData | undefined> {
    const result = await db.select().from(merkleTreeData).where(eq(merkleTreeData.id, id)).limit(1);
    return result[0];
  }

  async getCurrentMerkleRoot(): Promise<string | null> {
    const result = await db.select()
      .from(merkleTreeData)
      .orderBy(merkleTreeData.createdAt)
      .limit(1);
    
    return result[0]?.root || null;
  }

  async getAllMerkleTrees(): Promise<MerkleTreeData[]> {
    const result = await db.select()
      .from(merkleTreeData)
      .orderBy(merkleTreeData.createdAt);
    
    return result;
  }

  async createAirdropEntries(entries: InsertAirdropEntry[]): Promise<AirdropEntry[]> {
    const result = await db.insert(airdropEntries).values(entries).returning();
    return result;
  }

  async getProofByAddress(address: string): Promise<MerkleProofResponse | null> {
    const result = await db.select()
      .from(airdropEntries)
      .where(eq(airdropEntries.address, address))
      .limit(1);
    
    const entry = result[0];
    if (!entry) return null;
    
    return {
      address: entry.address,
      amount: entry.amount,
      proof: entry.proof as string[],
      leafIndex: parseInt(entry.leafIndex),
    };
  }

  async getEntriesByTreeId(treeId: string): Promise<AirdropEntry[]> {
    const result = await db.select()
      .from(airdropEntries)
      .where(eq(airdropEntries.treeId, treeId));
    
    return result;
  }
}