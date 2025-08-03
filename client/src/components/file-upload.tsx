import { useState, useRef, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CloudUpload, FolderOpen, CheckCircle, XCircle, Play, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface CsvRow {
  address: string;
  amount: string;
  valid?: boolean;
  error?: string;
}

interface FileUploadProps {
  onUploadComplete: (result: any) => void;
}

interface AirdropFormData {
  name: string;
  description?: string;
  contractAddress?: string;
  tokenSymbol?: string;
  tokenDecimals?: string;
  chainId?: string;
}

export default function FileUpload({ onUploadComplete }: FileUploadProps) {
  const [csvData, setCsvData] = useState<CsvRow[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [airdropForm, setAirdropForm] = useState<AirdropFormData>({ 
    name: '', 
    description: '',
    contractAddress: '',
    tokenSymbol: '',
    tokenDecimals: '18',
    chainId: '1'
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      console.log('Uploading file:', file.name, 'Size:', file.size);
      const formData = new FormData();
      formData.append('csvFile', file);
      formData.append('name', airdropForm.name);
      if (airdropForm.description) {
        formData.append('description', airdropForm.description);
      }
      if (airdropForm.contractAddress) {
        formData.append('contractAddress', airdropForm.contractAddress);
      }
      if (airdropForm.tokenSymbol) {
        formData.append('tokenSymbol', airdropForm.tokenSymbol);
      }
      if (airdropForm.tokenDecimals) {
        formData.append('tokenDecimals', airdropForm.tokenDecimals);
      }
      if (airdropForm.chainId) {
        formData.append('chainId', airdropForm.chainId);
      }
      
      const response = await apiRequest('POST', '/api/upload', formData);
      console.log('Upload response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Upload error response:', errorText);
        throw new Error(`Upload failed with status ${response.status}: ${errorText}`);
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      console.log('Upload success:', data);
      toast({
        title: "Success",
        description: `Merkle tree generated with ${data.totalEntries} entries`,
      });
      onUploadComplete(data);
    },
    onError: (error: any) => {
      console.error('Upload mutation error:', error);
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to process CSV file",
        variant: "destructive",
      });
    },
  });

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const csvFile = files.find(file => file.name.toLowerCase().endsWith('.csv'));
    
    if (csvFile) {
      handleFileSelect(csvFile);
    } else {
      toast({
        title: "Invalid File",
        description: "Please select a CSV file",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleFileSelect = async (file: File) => {
    console.log('File selected:', file.name, 'Type:', file.type, 'Size:', file.size);
    setSelectedFile(file);
    
    // Preview CSV data
    const text = await file.text();
    console.log('File content preview:', text.substring(0, 200) + '...');
    const lines = text.split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      toast({
        title: "Invalid CSV",
        description: "CSV file must have at least a header and one data row",
        variant: "destructive",
      });
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    if (!headers.includes('address') || !headers.includes('amount')) {
      toast({
        title: "Invalid CSV Format",
        description: "CSV must contain 'address' and 'amount' columns",
        variant: "destructive",
      });
      return;
    }

    const addressIndex = headers.indexOf('address');
    const amountIndex = headers.indexOf('amount');
    
    const rows: CsvRow[] = lines.slice(1).map((line, index) => {
      const values = line.split(',').map(v => v.trim());
      const address = values[addressIndex] || '';
      const amount = values[amountIndex] || '';
      
      // Basic validation
      const addressValid = /^0x[a-fA-F0-9]{40}$/.test(address);
      const amountNum = parseFloat(amount);
      const amountValid = !isNaN(amountNum) && amountNum > 0;
      
      let error = '';
      if (!addressValid) error = 'Invalid address format';
      else if (!amountValid) error = 'Invalid amount';
      
      return {
        address,
        amount,
        valid: addressValid && amountValid,
        error: error || undefined,
      };
    });

    setCsvData(rows);
  };

  const handleUpload = () => {
    if (!airdropForm.name.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter an airdrop name",
        variant: "destructive",
      });
      return;
    }
    
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleDownloadSample = () => {
    window.open('/api/sample-csv', '_blank');
  };

  const validRows = csvData.filter(row => row.valid).length;
  const invalidRows = csvData.length - validRows;

  return (
    <Card className="overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">CSV File Upload</h2>
            <p className="text-sm text-slate-600 mt-1">Upload your CSV file containing addresses and airdrop amounts</p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleDownloadSample}
            className="flex items-center gap-2"
          >
            <Download size={16} />
            Download Sample
          </Button>
        </div>
      </div>
      
      <CardContent className="p-6">
        {/* Airdrop Information Form */}
        <div className="space-y-4 mb-6">
          <div>
            <Label htmlFor="airdrop-name">Airdrop Name *</Label>
            <Input
              id="airdrop-name"
              placeholder="Enter airdrop name (e.g., Community Rewards Q1 2024)"
              value={airdropForm.name}
              onChange={(e) => setAirdropForm(prev => ({ ...prev, name: e.target.value }))}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="airdrop-description">Description (Optional)</Label>
            <Textarea
              id="airdrop-description"
              placeholder="Describe your airdrop campaign..."
              value={airdropForm.description}
              onChange={(e) => setAirdropForm(prev => ({ ...prev, description: e.target.value }))}
              className="mt-1"
              rows={3}
            />
          </div>
        </div>

        {/* Contract Configuration */}
        <div className="space-y-4 border-t border-slate-200 pt-6 mb-6">
          <h3 className="text-lg font-semibold text-slate-900">合约配置 (可选)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="contract-address">合约地址</Label>
              <Input
                id="contract-address"
                placeholder="0x... (如果已部署)"
                value={airdropForm.contractAddress}
                onChange={(e) => setAirdropForm(prev => ({ ...prev, contractAddress: e.target.value }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="token-symbol">代币符号</Label>
              <Input
                id="token-symbol"
                placeholder="例如: USDT, ETH"
                value={airdropForm.tokenSymbol}
                onChange={(e) => setAirdropForm(prev => ({ ...prev, tokenSymbol: e.target.value }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="token-decimals">代币精度</Label>
              <Input
                id="token-decimals"
                placeholder="18"
                value={airdropForm.tokenDecimals}
                onChange={(e) => setAirdropForm(prev => ({ ...prev, tokenDecimals: e.target.value }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="chain-id">链 ID</Label>
              <Input
                id="chain-id"
                placeholder="1 (主网), 137 (Polygon)"
                value={airdropForm.chainId}
                onChange={(e) => setAirdropForm(prev => ({ ...prev, chainId: e.target.value }))}
                className="mt-1"
              />
            </div>
          </div>
        </div>

        {/* Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
            dragOver ? 'border-blue-400 bg-blue-50' : 'border-slate-300 hover:border-blue-400'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="w-12 h-12 mx-auto bg-blue-50 rounded-lg flex items-center justify-center mb-4">
            <CloudUpload className="text-blue-500" size={24} />
          </div>
          <h3 className="text-sm font-medium text-slate-900 mb-2">Drop your CSV file here</h3>
          <p className="text-sm text-slate-500 mb-4">or click to browse files</p>
          <Button type="button" className="bg-blue-600 hover:bg-blue-700">
            <FolderOpen className="mr-2" size={16} />
            Select File
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelect(file);
            }}
          />
        </div>

        {/* Upload Progress */}
        {uploadMutation.isPending && (
          <div className="mt-4">
            <Alert className="bg-blue-50 border-blue-200">
              <AlertDescription>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-blue-900">Processing CSV file...</span>
                </div>
                <Progress value={75} className="h-2" />
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* CSV Preview */}
        {csvData.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-medium text-slate-900 mb-3">CSV Preview</h3>
            <div className="bg-slate-50 rounded-lg border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Row</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Address</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-200">
                    {csvData.slice(0, 5).map((row, index) => (
                      <tr key={index}>
                        <td className="px-4 py-3 text-sm text-slate-900">{index + 1}</td>
                        <td className="px-4 py-3 text-sm font-mono text-slate-700">
                          {row.address.length > 20 ? `${row.address.slice(0, 20)}...` : row.address}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-900">{row.amount}</td>
                        <td className="px-4 py-3">
                          {row.valid ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              <CheckCircle className="mr-1" size={12} />
                              Valid
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              <XCircle className="mr-1" size={12} />
                              {row.error}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200">
                <p className="text-sm text-slate-600">
                  Showing {Math.min(5, csvData.length)} of {csvData.length} rows
                  • <span className="text-green-600 font-medium">{validRows} valid</span>
                  • <span className="text-red-600 font-medium">{invalidRows} invalid</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Generate Button */}
        {csvData.length > 0 && validRows > 0 && (
          <div className="mt-6 flex justify-end">
            <Button
              onClick={handleUpload}
              disabled={uploadMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Play className="mr-2" size={16} />
              Generate Merkle Tree
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
