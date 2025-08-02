import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { 
  Download, 
  Search, 
  Calendar, 
  Users, 
  Coins, 
  TreePine,
  Hash,
  FileText,
  Copy,
  CheckCircle2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface MerkleProofResult {
  address: string;
  amount: string;
  proof: string[];
  leaf: string;
  root: string;
}

export default function AirdropPage() {
  const [searchAddress, setSearchAddress] = useState("");
  const [proofResult, setProofResult] = useState<MerkleProofResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();

  const { data: trees, isLoading: treesLoading } = useQuery({
    queryKey: ['/api/trees'],
    refetchInterval: 30000,
  });

  const { data: currentRoot } = useQuery({
    queryKey: ['/api/merkle-root'],
    refetchInterval: 30000,
  });

  const handleSearch = async () => {
    if (!searchAddress.trim()) {
      toast({
        title: "错误",
        description: "请输入钱包地址",
        variant: "destructive",
      });
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`/api/proof/${searchAddress.trim()}`);
      const data = await response.json();
      
      if (response.ok && data.proof) {
        setProofResult(data);
        toast({
          title: "查找成功",
          description: "已找到该地址的 Merkle 证明",
        });
      } else {
        setProofResult(null);
        toast({
          title: "未找到",
          description: "该地址不在当前空投列表中",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Search error:", error);
      toast({
        title: "查询失败",
        description: "查询过程中出现错误，请重试",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "已复制",
      description: `${label} 已复制到剪贴板`,
    });
  };

  const formatHash = (hash: string) => {
    if (hash.length <= 12) return hash;
    return `${hash.slice(0, 6)}...${hash.slice(-6)}`;
  };

  const downloadCsv = (treeId: string, name: string) => {
    window.open(`/api/trees/${treeId}/download`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 pt-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-slate-900">空投管理中心</h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            管理和查询所有空投活动，验证 Merkle 证明，下载空投数据
          </p>
        </div>

        {/* Current Root Status */}
        {(currentRoot as any)?.root && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader className="pb-3">
              <div className="flex items-center space-x-2">
                <TreePine className="text-green-600" size={20} />
                <CardTitle className="text-green-800">当前 Merkle Root</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between bg-white rounded-lg p-3 border border-green-200">
                <code className="text-sm font-mono text-green-700">
                  {formatHash((currentRoot as any).root)}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyToClipboard((currentRoot as any).root, "Merkle Root")}
                  className="flex items-center gap-1"
                >
                  <Copy size={14} />
                  复制
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Search size={20} />
              <span>查询 Merkle 证明</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex space-x-4">
              <div className="flex-1">
                <Label htmlFor="search-address">钱包地址</Label>
                <Input
                  id="search-address"
                  placeholder="输入以太坊钱包地址 (0x...)"
                  value={searchAddress}
                  onChange={(e) => setSearchAddress(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="mt-1"
                />
              </div>
              <div className="flex items-end">
                <Button 
                  onClick={handleSearch}
                  disabled={isSearching}
                  className="flex items-center space-x-2"
                >
                  <Search size={16} />
                  <span>{isSearching ? "查询中..." : "查询"}</span>
                </Button>
              </div>
            </div>

            {/* Proof Result */}
            {proofResult && (
              <div className="mt-6 space-y-4">
                <div className="flex items-center space-x-2 text-green-600">
                  <CheckCircle2 size={20} />
                  <h3 className="text-lg font-semibold">证明结果</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <Label className="text-slate-600">地址</Label>
                      <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3 border">
                        <code className="text-sm font-mono">{formatHash(proofResult.address)}</code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(proofResult.address, "地址")}
                        >
                          <Copy size={14} />
                        </Button>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-slate-600">空投数量</Label>
                      <div className="bg-slate-50 rounded-lg p-3 border">
                        <span className="text-lg font-semibold text-green-600">
                          {parseFloat(proofResult.amount).toLocaleString()} 代币
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label className="text-slate-600">Leaf Hash</Label>
                      <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3 border">
                        <code className="text-sm font-mono">{formatHash(proofResult.leaf)}</code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(proofResult.leaf, "Leaf Hash")}
                        >
                          <Copy size={14} />
                        </Button>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-slate-600">Merkle Proof ({proofResult.proof.length} 层)</Label>
                      <div className="bg-slate-50 rounded-lg p-3 border max-h-32 overflow-y-auto">
                        <div className="space-y-1">
                          {proofResult.proof.map((hash, index) => (
                            <div key={index} className="flex items-center justify-between">
                              <code className="text-xs font-mono">{formatHash(hash)}</code>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => copyToClipboard(hash, `证明 ${index + 1}`)}
                                className="p-1 h-auto"
                              >
                                <Copy size={12} />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Airdrop List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText size={20} />
              <span>空投活动列表</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {treesLoading ? (
              <div className="text-center py-8">
                <p className="text-slate-500">加载中...</p>
              </div>
            ) : (trees as any)?.trees?.length > 0 ? (
              <div className="space-y-4">
                {(trees as any).trees.map((tree: any) => (
                  <div key={tree.id} className="border border-slate-200 rounded-lg p-6 hover:border-slate-300 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="space-y-3 flex-1">
                        <div>
                          <h3 className="text-xl font-semibold text-slate-900">{tree.name}</h3>
                          {tree.description && (
                            <p className="text-slate-600 mt-1">{tree.description}</p>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="flex items-center space-x-2">
                            <Users className="text-slate-400" size={16} />
                            <div>
                              <p className="text-sm text-slate-500">参与人数</p>
                              <p className="font-semibold">{parseInt(tree.totalEntries).toLocaleString()}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Coins className="text-slate-400" size={16} />
                            <div>
                              <p className="text-sm text-slate-500">总金额</p>
                              <p className="font-semibold">{parseFloat(tree.totalAmount).toLocaleString()}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <TreePine className="text-slate-400" size={16} />
                            <div>
                              <p className="text-sm text-slate-500">树高度</p>
                              <p className="font-semibold">{tree.treeHeight} 层</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Calendar className="text-slate-400" size={16} />
                            <div>
                              <p className="text-sm text-slate-500">创建时间</p>
                              <p className="font-semibold">{new Date(tree.createdAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-slate-600">Merkle Root</Label>
                          <div className="flex items-center space-x-2">
                            <code className="bg-slate-100 px-3 py-2 rounded text-sm font-mono flex-1">
                              {formatHash(tree.root)}
                            </code>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(tree.root, "Merkle Root")}
                            >
                              <Copy size={14} />
                            </Button>
                          </div>
                        </div>
                      </div>
                      
                      <div className="ml-6">
                        <Button
                          onClick={() => downloadCsv(tree.id, tree.name)}
                          className="flex items-center space-x-2"
                        >
                          <Download size={16} />
                          <span>下载 CSV</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FileText className="mx-auto text-slate-300 mb-4" size={48} />
                <h3 className="text-lg font-semibold text-slate-600 mb-2">暂无空投活动</h3>
                <p className="text-slate-500">上传 CSV 文件来创建您的第一个空投活动</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}