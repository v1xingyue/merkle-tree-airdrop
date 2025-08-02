import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, Copy, Search, ListOrdered, Coins, Table } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface MerkleResultsProps {
  result: {
    merkleRoot: string;
    totalEntries: number;
    totalAmount: number;
    treeHeight: number;
    validEntries: number;
    invalidEntries: number;
  };
  onProofLookup: (proof: any) => void;
}

export default function MerkleResults({ result, onProofLookup }: MerkleResultsProps) {
  const [lookupAddress, setLookupAddress] = useState("");
  const { toast } = useToast();

  const proofMutation = useMutation({
    mutationFn: async (address: string) => {
      const response = await apiRequest('GET', `/api/proof/${address}`);
      return response.json();
    },
    onSuccess: (data) => {
      onProofLookup(data);
    },
    onError: (error: any) => {
      toast({
        title: "Proof Not Found",
        description: error.message || "Address not found in current tree",
        variant: "destructive",
      });
    },
  });

  const handleCopyRoot = async () => {
    try {
      await navigator.clipboard.writeText(result.merkleRoot);
      toast({
        title: "Copied",
        description: "Merkle root copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleLookupProof = () => {
    if (!lookupAddress.trim()) {
      toast({
        title: "Invalid Input",
        description: "Please enter a wallet address",
        variant: "destructive",
      });
      return;
    }

    if (!lookupAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      toast({
        title: "Invalid Address",
        description: "Please enter a valid Ethereum address",
        variant: "destructive",
      });
      return;
    }

    proofMutation.mutate(lookupAddress);
  };

  return (
    <Card className="mt-8 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Merkle Tree Generated</h2>
            <p className="text-sm text-slate-600 mt-1">Tree data has been generated and stored successfully</p>
          </div>
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            <CheckCircle className="mr-2" size={16} />
            Complete
          </Badge>
        </div>
      </div>
      
      <CardContent className="p-6">
        {/* Merkle Root */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">Merkle Root</label>
          <div className="flex items-center space-x-2">
            <div className="flex-1 bg-slate-50 rounded-lg p-3 border border-slate-200">
              <code className="text-sm font-mono text-slate-900 break-all">
                {result.merkleRoot}
              </code>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyRoot}
            >
              <Copy size={16} />
            </Button>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ListOrdered className="text-blue-500" size={20} />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-blue-900">Total Entries</p>
                <p className="text-2xl font-semibold text-blue-700">{result.totalEntries.toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Coins className="text-green-500" size={20} />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-900">Total Amount</p>
                <p className="text-2xl font-semibold text-green-700">{result.totalAmount.toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-purple-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Table className="text-purple-500" size={20} />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-purple-900">Tree Height</p>
                <p className="text-2xl font-semibold text-purple-700">{result.treeHeight}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Proof Lookup */}
        <div className="bg-slate-50 rounded-lg p-4">
          <h3 className="text-sm font-medium text-slate-900 mb-3">Lookup Proof</h3>
          <div className="flex items-center space-x-2">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Enter wallet address (0x...)"
                value={lookupAddress}
                onChange={(e) => setLookupAddress(e.target.value)}
                className="font-mono"
              />
            </div>
            <Button
              onClick={handleLookupProof}
              disabled={proofMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Search className="mr-1" size={16} />
              {proofMutation.isPending ? "Searching..." : "Lookup"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
