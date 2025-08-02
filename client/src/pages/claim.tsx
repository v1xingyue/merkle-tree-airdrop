import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Search, 
  Wallet, 
  Gift,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  Coins,
  Hash,
  Shield
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ClaimInfo {
  address: string;
  amount: string;
  proof: string[];
  leaf: string;
  root: string;
  eligible: boolean;
}

export default function ClaimPage() {
  const [walletAddress, setWalletAddress] = useState("");
  const [claimInfo, setClaimInfo] = useState<ClaimInfo | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const { toast } = useToast();

  const { data: currentRoot } = useQuery({
    queryKey: ['/api/merkle-root'],
    refetchInterval: 30000,
  });

  const checkEligibility = async () => {
    if (!walletAddress.trim()) {
      toast({
        title: "错误",
        description: "请输入您的钱包地址",
        variant: "destructive",
      });
      return;
    }

    if (!walletAddress.startsWith("0x") || walletAddress.length !== 42) {
      toast({
        title: "格式错误",
        description: "请输入有效的以太坊钱包地址",
        variant: "destructive",
      });
      return;
    }

    setIsChecking(true);
    try {
      const response = await fetch(`/api/proof/${walletAddress.trim()}`);
      const data = await response.json();
      
      if (response.ok && data.proof) {
        setClaimInfo({
          ...data,
          eligible: true
        });
        toast({
          title: "恭喜！",
          description: "您有资格领取空投奖励",
        });
      } else {
        setClaimInfo({
          address: walletAddress,
          amount: "0",
          proof: [],
          leaf: "",
          root: "",
          eligible: false
        });
        toast({
          title: "未符合条件",
          description: "您的地址不在本次空投白名单中",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Check error:", error);
      toast({
        title: "查询失败",
        description: "网络错误，请稍后重试",
        variant: "destructive",
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handleClaim = async () => {
    if (!claimInfo?.eligible) return;

    setIsClaiming(true);
    
    // 模拟智能合约交互
    setTimeout(() => {
      toast({
        title: "领取成功！",
        description: `已成功领取 ${parseFloat(claimInfo.amount).toLocaleString()} 代币`,
      });
      setIsClaiming(false);
    }, 2000);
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

  const connectWallet = () => {
    if (typeof window !== 'undefined' && (window as any).ethereum) {
      (window as any).ethereum.request({ method: 'eth_requestAccounts' })
        .then((accounts: string[]) => {
          if (accounts.length > 0) {
            setWalletAddress(accounts[0]);
            toast({
              title: "钱包已连接",
              description: "已成功连接您的 MetaMask 钱包",
            });
          }
        })
        .catch((error: any) => {
          console.error('Wallet connection error:', error);
          toast({
            title: "连接失败",
            description: "无法连接钱包，请检查 MetaMask",
            variant: "destructive",
          });
        });
    } else {
      toast({
        title: "未安装钱包",
        description: "请安装 MetaMask 或其他兼容钱包",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6 pt-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
              <Gift className="text-white" size={32} />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-slate-900">空投领取</h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            输入您的钱包地址，检查是否有资格领取空投奖励
          </p>
        </div>

        {/* Current Airdrop Info */}
        {(currentRoot as any)?.root && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader className="pb-3">
              <div className="flex items-center space-x-2">
                <Shield className="text-blue-600" size={20} />
                <CardTitle className="text-blue-800">当前空投活动</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-blue-700 font-medium">Merkle Root:</span>
                  <div className="flex items-center space-x-2">
                    <code className="text-sm font-mono text-blue-800 bg-white px-2 py-1 rounded">
                      {formatHash((currentRoot as any).root)}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard((currentRoot as any).root, "Merkle Root")}
                    >
                      <Copy size={14} />
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-blue-600">
                  使用此 Root 验证您的领取资格
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Wallet Connection & Check */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Wallet size={20} />
              <span>钱包连接与资格检查</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex space-x-4">
              <div className="flex-1">
                <Label htmlFor="wallet-address">钱包地址</Label>
                <Input
                  id="wallet-address"
                  placeholder="0x... 或点击连接钱包"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div className="flex items-end space-x-2">
                <Button 
                  variant="outline"
                  onClick={connectWallet}
                  className="flex items-center space-x-2"
                >
                  <Wallet size={16} />
                  <span>连接钱包</span>
                </Button>
                <Button 
                  onClick={checkEligibility}
                  disabled={isChecking}
                  className="flex items-center space-x-2"
                >
                  <Search size={16} />
                  <span>{isChecking ? "检查中..." : "检查资格"}</span>
                </Button>
              </div>
            </div>

            {/* Result Display */}
            {claimInfo && (
              <div className="mt-6 space-y-4">
                {claimInfo.eligible ? (
                  <Alert className="border-green-200 bg-green-50">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      <strong>恭喜！</strong> 您符合领取条件，可以领取 {parseFloat(claimInfo.amount).toLocaleString()} 代币
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert className="border-orange-200 bg-orange-50">
                    <AlertCircle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-orange-800">
                      很抱歉，您的地址不在本次空投白名单中
                    </AlertDescription>
                  </Alert>
                )}

                {claimInfo.eligible && (
                  <Card className="border-green-200">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-green-800 flex items-center space-x-2">
                        <Coins size={20} />
                        <span>领取详情</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-600">可领取数量</Label>
                          <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                            <span className="text-2xl font-bold text-green-600">
                              {parseFloat(claimInfo.amount).toLocaleString()}
                            </span>
                            <span className="text-green-600 ml-2">代币</span>
                          </div>
                        </div>
                        
                        <div>
                          <Label className="text-slate-600">您的地址</Label>
                          <div className="flex items-center space-x-2 bg-slate-50 rounded-lg p-3 border">
                            <code className="text-sm font-mono flex-1">{formatHash(claimInfo.address)}</code>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => copyToClipboard(claimInfo.address, "钱包地址")}
                            >
                              <Copy size={14} />
                            </Button>
                          </div>
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-3">
                        <Label className="text-slate-600">Merkle 验证信息</Label>
                        
                        <div>
                          <Label className="text-sm text-slate-500">Leaf Hash</Label>
                          <div className="flex items-center space-x-2 bg-slate-50 rounded-lg p-2 border">
                            <code className="text-xs font-mono flex-1">{formatHash(claimInfo.leaf)}</code>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => copyToClipboard(claimInfo.leaf, "Leaf Hash")}
                              className="p-1 h-auto"
                            >
                              <Copy size={12} />
                            </Button>
                          </div>
                        </div>

                        <div>
                          <Label className="text-sm text-slate-500">验证路径 ({claimInfo.proof.length} 步)</Label>
                          <div className="bg-slate-50 rounded-lg p-3 border max-h-32 overflow-y-auto">
                            <div className="space-y-1">
                              {claimInfo.proof.map((hash, index) => (
                                <div key={index} className="flex items-center justify-between text-xs">
                                  <span className="text-slate-500">步骤 {index + 1}:</span>
                                  <div className="flex items-center space-x-1">
                                    <code className="font-mono">{formatHash(hash)}</code>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => copyToClipboard(hash, `验证步骤 ${index + 1}`)}
                                      className="p-1 h-auto"
                                    >
                                      <Copy size={10} />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4">
                        <Button 
                          onClick={handleClaim}
                          disabled={isClaiming}
                          size="lg"
                          className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                        >
                          {isClaiming ? "领取中..." : "立即领取空投"}
                        </Button>
                        <p className="text-xs text-slate-500 mt-2 text-center">
                          点击后将打开您的钱包进行确认
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* How it Works */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Hash size={20} />
              <span>工作原理</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center space-y-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <Search className="text-blue-600" size={24} />
                </div>
                <h3 className="font-semibold">1. 检查资格</h3>
                <p className="text-sm text-slate-600">
                  输入钱包地址，系统将检查您是否在白名单中
                </p>
              </div>
              
              <div className="text-center space-y-3">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <Shield className="text-green-600" size={24} />
                </div>
                <h3 className="font-semibold">2. 验证证明</h3>
                <p className="text-sm text-slate-600">
                  使用 Merkle 树验证您的领取权限，确保安全可靠
                </p>
              </div>
              
              <div className="text-center space-y-3">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                  <Gift className="text-purple-600" size={24} />
                </div>
                <h3 className="font-semibold">3. 领取奖励</h3>
                <p className="text-sm text-slate-600">
                  连接钱包并确认交易，即可领取您的空投代币
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}