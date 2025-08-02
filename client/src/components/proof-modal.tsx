import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Copy, Download, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ProofModalProps {
  proof: {
    address: string;
    amount: string;
    proof: string[];
    leafIndex: number;
  } | null;
  onClose: () => void;
}

export default function ProofModal({ proof, onClose }: ProofModalProps) {
  const { toast } = useToast();

  if (!proof) return null;

  const handleCopyProof = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(proof.proof, null, 2));
      toast({
        title: "Copied",
        description: "Proof array copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleDownloadProof = () => {
    const data = {
      address: proof.address,
      amount: proof.amount,
      proof: proof.proof,
      leafIndex: proof.leafIndex,
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `merkle-proof-${proof.address.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Downloaded",
      description: "Proof file downloaded successfully",
    });
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-96 overflow-hidden">
        <DialogHeader>
          <DialogTitle>Merkle Proof</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Address</label>
            <code className="block bg-slate-50 rounded p-2 text-sm font-mono break-all">
              {proof.address}
            </code>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Amount</label>
            <span className="text-lg font-semibold text-slate-900">{proof.amount}</span>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Proof Array</label>
            <div className="bg-slate-800 rounded-lg p-4 max-h-48 overflow-y-auto">
              <code className="text-green-400 text-xs whitespace-pre-wrap">
                {JSON.stringify(proof.proof, null, 2)}
              </code>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={handleCopyProof}
          >
            <Copy className="mr-1" size={16} />
            Copy Proof
          </Button>
          <Button
            onClick={handleDownloadProof}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Download className="mr-1" size={16} />
            Download JSON
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
