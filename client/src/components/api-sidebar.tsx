import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, AlertTriangle, Download } from "lucide-react";

export default function ApiSidebar() {
  const { data: trees } = useQuery({
    queryKey: ['/api/trees'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  return (
    <div className="space-y-6">
      {/* API Endpoints */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">API Endpoints</h2>
          <p className="text-sm text-slate-600 mt-1">Available REST API endpoints</p>
        </div>
        
        <CardContent className="p-6 space-y-4">
          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <Badge className="bg-green-100 text-green-800 hover:bg-green-100">POST</Badge>
              <span className="text-xs text-slate-500">Upload CSV</span>
            </div>
            <code className="text-sm font-mono text-slate-700">/api/upload</code>
            <p className="text-xs text-slate-600 mt-2">Upload CSV file and generate Merkle tree</p>
          </div>

          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">GET</Badge>
              <span className="text-xs text-slate-500">Get Proof</span>
            </div>
            <code className="text-sm font-mono text-slate-700">/api/proof/:address</code>
            <p className="text-xs text-slate-600 mt-2">Retrieve Merkle proof for specific address</p>
          </div>

          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">GET</Badge>
              <span className="text-xs text-slate-500">Get Root</span>
            </div>
            <code className="text-sm font-mono text-slate-700">/api/merkle-root</code>
            <p className="text-xs text-slate-600 mt-2">Get current Merkle root hash</p>
          </div>

          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">GET</Badge>
              <span className="text-xs text-slate-500">List Trees</span>
            </div>
            <code className="text-sm font-mono text-slate-700">/api/trees</code>
            <p className="text-xs text-slate-600 mt-2">List all generated Merkle trees</p>
          </div>

          <div className="border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">GET</Badge>
              <span className="text-xs text-slate-500">Download CSV</span>
            </div>
            <code className="text-sm font-mono text-slate-700">/api/trees/:id/download</code>
            <p className="text-xs text-slate-600 mt-2">Download CSV file for specific airdrop</p>
          </div>
        </CardContent>
      </Card>

      {/* CSV Format Requirements */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">CSV Format</h2>
          <p className="text-sm text-slate-600 mt-1">Required file format specifications</p>
        </div>
        
        <CardContent className="p-6">
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <h3 className="text-sm font-medium text-slate-900 mb-2">Required Columns</h3>
            <ul className="text-sm text-slate-600 space-y-1">
              <li className="flex items-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                <code className="bg-slate-100 px-1 rounded text-xs">address</code> - Ethereum wallet address
              </li>
              <li className="flex items-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                <code className="bg-slate-100 px-1 rounded text-xs">amount</code> - Airdrop amount (numeric)
              </li>
            </ul>
          </div>

          <div className="mt-4 bg-amber-50 rounded-lg p-4 border border-amber-200">
            <h3 className="text-sm font-medium text-amber-900 mb-2">
              <AlertTriangle className="inline mr-1" size={16} />
              Validation Rules
            </h3>
            <ul className="text-sm text-amber-800 space-y-1">
              <li>• Addresses must be valid Ethereum format (0x...)</li>
              <li>• Amounts must be positive numbers</li>
              <li>• No duplicate addresses allowed</li>
              <li>• Maximum 10,000 entries per file</li>
            </ul>
          </div>

          <div className="mt-4">
            <h3 className="text-sm font-medium text-slate-900 mb-2">Example CSV</h3>
            <div className="bg-slate-800 rounded-lg p-3 text-xs">
              <code className="text-green-400">address,amount</code><br />
              <code className="text-slate-300">0x742d35Cc663...C173BcC1E,1000.50</code><br />
              <code className="text-slate-300">0x8ba1f109551...86dbA92E3,2500.00</code><br />
              <code className="text-slate-300">0x123456789ab...def123456,750.25</code>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">Recent Activity</h2>
          <p className="text-sm text-slate-600 mt-1">Latest Merkle tree generations</p>
        </div>
        
        <CardContent className="p-6">
          <div className="space-y-3">
            {trees?.trees?.slice(0, 3).map((tree: any, index: number) => (
              <div key={tree.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="text-green-600" size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{tree.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {tree.description || tree.fileName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {parseInt(tree.totalEntries).toLocaleString()} entries • {
                        new Date(tree.createdAt).toLocaleDateString()
                      }
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(`/api/trees/${tree.id}/download`, '_blank')}
                  className="flex items-center gap-1"
                >
                  <Download size={14} />
                  Download
                </Button>
              </div>
            )) || (
              <div className="text-center py-8 text-slate-500">
                <p className="text-sm">No recent activity</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}