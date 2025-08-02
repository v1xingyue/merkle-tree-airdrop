import { createHash } from "crypto";

export interface MerkleTreeResult {
  root: string;
  leaves: string[];
  tree: string[][];
  height: number;
}

function hashPair(left: string, right: string): string {
  const hash = createHash('sha256');
  hash.update(left);
  hash.update(right);
  return '0x' + hash.digest('hex');
}

function hashLeaf(address: string, amount: string): string {
  const hash = createHash('sha256');
  hash.update(address);
  hash.update(amount);
  return '0x' + hash.digest('hex');
}

export function generateMerkleTree(entries: Array<{ address: string; amount: string }>): MerkleTreeResult {
  if (entries.length === 0) {
    throw new Error("Cannot generate Merkle tree with no entries");
  }

  // Generate leaf hashes
  const leaves = entries.map(entry => hashLeaf(entry.address, entry.amount));
  
  // Build the tree level by level
  const tree: string[][] = [leaves];
  let currentLevel = leaves;

  while (currentLevel.length > 1) {
    const nextLevel: string[] = [];
    
    for (let i = 0; i < currentLevel.length; i += 2) {
      const left = currentLevel[i];
      const right = i + 1 < currentLevel.length ? currentLevel[i + 1] : left;
      nextLevel.push(hashPair(left, right));
    }
    
    tree.push(nextLevel);
    currentLevel = nextLevel;
  }

  return {
    root: currentLevel[0],
    leaves,
    tree,
    height: tree.length - 1,
  };
}

export function generateMerkleProof(leaves: string[], tree: string[][], leafIndex: number): string[] {
  const proof: string[] = [];
  let currentIndex = leafIndex;

  for (let level = 0; level < tree.length - 1; level++) {
    const currentLevel = tree[level];
    const isRightNode = currentIndex % 2 === 1;
    const siblingIndex = isRightNode ? currentIndex - 1 : currentIndex + 1;

    if (siblingIndex < currentLevel.length) {
      proof.push(currentLevel[siblingIndex]);
    }

    currentIndex = Math.floor(currentIndex / 2);
  }

  return proof;
}

export function verifyMerkleProof(
  proof: string[],
  leaf: string,
  root: string,
  leafIndex: number
): boolean {
  let computedHash = leaf;
  let index = leafIndex;

  for (const proofElement of proof) {
    if (index % 2 === 0) {
      computedHash = hashPair(computedHash, proofElement);
    } else {
      computedHash = hashPair(proofElement, computedHash);
    }
    index = Math.floor(index / 2);
  }

  return computedHash === root;
}
