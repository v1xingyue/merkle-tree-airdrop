import { useState } from "react";
import FileUpload from "@/components/file-upload";
import MerkleResults from "@/components/merkle-results";
import ProofModal from "@/components/proof-modal";
import ApiSidebar from "@/components/api-sidebar";
import { TreePine, Circle } from "lucide-react";

interface UploadResult {
  success: boolean;
  merkleRoot: string;
  totalEntries: number;
  totalAmount: number;
  treeHeight: number;
  validEntries: number;
  invalidEntries: number;
  treeId: string;
}

export default function Home() {
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [showProofModal, setShowProofModal] = useState(false);
  const [selectedProof, setSelectedProof] = useState<any>(null);

  const handleUploadComplete = (result: UploadResult) => {
    setUploadResult(result);
  };

  const handleProofLookup = (proof: any) => {
    setSelectedProof(proof);
    setShowProofModal(true);
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <TreePine className="text-white" size={16} />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-slate-900">Merkle Tree Generator</h1>
                <p className="text-xs text-slate-500">CSV Airdrop Processing Service</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                <Circle className="text-green-400 mr-1" size={8} fill="currentColor" />
                API Online
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <FileUpload onUploadComplete={handleUploadComplete} />
            {uploadResult && (
              <MerkleResults 
                result={uploadResult} 
                onProofLookup={handleProofLookup}
              />
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <ApiSidebar />
          </div>
        </div>

        {/* Proof Modal */}
        {showProofModal && (
          <ProofModal
            proof={selectedProof}
            onClose={() => setShowProofModal(false)}
          />
        )}
      </div>
    </div>
  );
}
