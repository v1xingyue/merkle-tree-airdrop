import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const merkleTreeData = pgTable("merkle_tree_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  contractAddress: text("contract_address"),
  tokenSymbol: text("token_symbol"),
  tokenDecimals: decimal("token_decimals").default("18"),
  chainId: decimal("chain_id").default("1"),
  root: text("root").notNull(),
  totalEntries: decimal("total_entries").notNull(),
  totalAmount: decimal("total_amount").notNull(),
  treeHeight: decimal("tree_height").notNull(),
  fileName: text("file_name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const airdropEntries = pgTable("airdrop_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  treeId: varchar("tree_id").references(() => merkleTreeData.id).notNull(),
  address: text("address").notNull(),
  amount: decimal("amount").notNull(),
  proof: jsonb("proof").notNull(),
  leafIndex: decimal("leaf_index").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertMerkleTreeSchema = createInsertSchema(merkleTreeData).omit({
  id: true,
  createdAt: true,
});

export const insertAirdropEntrySchema = createInsertSchema(airdropEntries).omit({
  id: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type MerkleTreeData = typeof merkleTreeData.$inferSelect;
export type InsertMerkleTreeData = z.infer<typeof insertMerkleTreeSchema>;
export type AirdropEntry = typeof airdropEntries.$inferSelect;
export type InsertAirdropEntry = z.infer<typeof insertAirdropEntrySchema>;

// CSV row validation schema
export const csvRowSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address format"),
  amount: z.string().transform((val) => {
    const num = parseFloat(val);
    if (isNaN(num) || num <= 0) {
      throw new Error("Amount must be a positive number");
    }
    return num.toString();
  }),
});

export type CsvRow = z.infer<typeof csvRowSchema>;

// API response types
export const merkleProofResponseSchema = z.object({
  address: z.string(),
  amount: z.string(),
  proof: z.array(z.string()),
  leafIndex: z.number(),
});

export type MerkleProofResponse = z.infer<typeof merkleProofResponseSchema>;
