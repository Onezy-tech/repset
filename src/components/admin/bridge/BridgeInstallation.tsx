"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import {
  AlertCircle,
  CheckCircle,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  Play,
  RefreshCw,
  Shield,
  Terminal,
  Wifi
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../../trpc";

interface BridgeInstallationProps {
  gymId: string;
}

export default function BridgeInstallation({ gymId }: BridgeInstallationProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [command, setCommand] = useState<string>("");

  // Fetch pair code from database
  const { data: pairCodeData, refetch: refetchPairCode, isLoading: isPairCodeLoading } = api.gym.pairCode.getPairCode.useQuery(
    { gymId },
    {
      retry: 2,
      refetchOnWindowFocus: false,
    }
  );

  // Mutations for managing pair codes
  const generatePairCodeMutation = api.gym.pairCode.generatePairCode.useMutation({
    onSuccess: (data: any) => {
      toast.success(data.message || "Pair code generated successfully!");
      refetchPairCode();
    },
    onError: (error: any) => {
      toast.error(`Failed to generate pair code: ${error.message}`);
    },
  });

  const regeneratePairCodeMutation = api.gym.pairCode.regeneratePairCode.useMutation({
    onSuccess: (data: any) => {
      toast.success(data.message || "Pair code regenerated successfully!");
      refetchPairCode();
    },
    onError: (error: any) => {
      toast.error(`Failed to regenerate pair code: ${error.message}`);
    },
  });

  const pairCode = pairCodeData?.data?.pairCode || null;

  const handleGeneratePairCode = () => {
    generatePairCodeMutation.mutate({ gymId });
  };

  const handleRegeneratePairCode = () => {
    regeneratePairCodeMutation.mutate({ gymId });
  };

  const generateInstaller = async (format: 'powershell' | 'batch' | 'oneliner' = 'oneliner') => {
    if (!pairCode) {
      toast.error("No pair code available. Please generate a pair code first.");
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('/api/bridge/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gymId, format, pairCode })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        setCommand(data.command);
        toast.success("Installer command generated successfully!");
      } else {
        throw new Error(data.error || 'Failed to generate installer');
      }
    } catch (error) {
      console.error('Error generating installer:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast.error(`Failed to generate installer: ${errorMessage}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard!");
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      toast.error("Failed to copy to clipboard");
    }
  };

  const downloadFile = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Show loading state
  if (isPairCodeLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Gym Door Bridge</h2>
            <p className="text-gray-400">Connect your biometric devices to the cloud</p>
          </div>
        </div>
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-center">
              <RefreshCw className="h-6 w-6 animate-spin text-blue-500" />
              <span className="ml-2 text-gray-400">Loading pair code...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Gym Door Bridge</h2>
          <p className="text-gray-400">Connect your biometric devices to the cloud</p>
        </div>
        <Badge variant="outline" className="text-blue-400 border-blue-400">
          Auto-Discovery Enabled
        </Badge>
      </div>

      {/* Installation Card */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Download className="h-5 w-5" />
            One-Click Installation
          </CardTitle>
          <CardDescription>
            Automatically installs and configures the bridge service with device discovery
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="text-sm text-gray-300">Windows Service Auto-Start</span>
            </div>
            <div className="flex items-center gap-3">
              <Wifi className="h-5 w-5 text-blue-500" />
              <span className="text-sm text-gray-300">Device Auto-Discovery</span>
            </div>
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-yellow-500" />
              <span className="text-sm text-gray-300">Secure HMAC Authentication</span>
            </div>
            <div className="flex items-center gap-3">
              <Terminal className="h-5 w-5 text-purple-500" />
              <span className="text-sm text-gray-300">Start Menu Integration</span>
            </div>
          </div>

          <Separator />

          {/* Pairing Information */}
          {pairCode ? (
            <Alert className="bg-blue-900/20 border-blue-700">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span>Device Pairing Code: <strong className="text-blue-400">{pairCode}</strong></span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(pairCode)}
                      className="text-blue-400 hover:text-blue-300 p-1 h-auto"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleRegeneratePairCode}
                      disabled={regeneratePairCodeMutation.isPending}
                      className="text-yellow-400 hover:text-yellow-300 p-1 h-auto"
                    >
                      <RefreshCw className={`h-4 w-4 ${regeneratePairCodeMutation.isPending ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="bg-yellow-900/20 border-yellow-700">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <span>No pair code generated yet. Generate one to enable device pairing.</span>
                  <Button
                    size="sm"
                    onClick={handleGeneratePairCode}
                    disabled={generatePairCodeMutation.isPending}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {generatePairCodeMutation.isPending ? (
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    Generate Pair Code
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Installation Methods - Only show if pair code exists */}
          {pairCode && (
            <>
              <div className="space-y-4">
                <h3 className="font-semibold text-white">Installation Methods</h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* PowerShell One-Liner */}
                  <Card className="bg-gray-800 border-gray-600">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm text-white flex items-center gap-2">
                        <Terminal className="h-4 w-4" />
                        PowerShell (Recommended)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-gray-400 mb-3">
                        One command installs everything automatically
                      </p>
                      <Button
                        onClick={() => generateInstaller('oneliner')}
                        disabled={isGenerating}
                        className="w-full bg-blue-600 hover:bg-blue-700"
                        size="sm"
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Generate Command
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Batch File */}
                  <Card className="bg-gray-800 border-gray-600">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm text-white flex items-center gap-2">
                        <FileDown className="h-4 w-4" />
                        Batch File
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-gray-400 mb-3">
                        Download and double-click to install
                      </p>
                      <Button
                        onClick={() => downloadFile(`/api/bridge/install?format=batch&pairCode=${pairCode}&gymId=${gymId}`, 'install-gym-bridge.bat')}
                        variant="outline"
                        className="w-full"
                        size="sm"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download .bat
                      </Button>
                    </CardContent>
                  </Card>

                  {/* PowerShell Script */}
                  <Card className="bg-gray-800 border-gray-600">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm text-white flex items-center gap-2">
                        <FileDown className="h-4 w-4" />
                        PowerShell Script
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-gray-400 mb-3">
                        Download .ps1 file for manual execution
                      </p>
                      <Button
                        onClick={() => downloadFile(`/api/bridge/install?format=powershell&pairCode=${pairCode}&gymId=${gymId}`, 'install-gym-bridge.ps1')}
                        variant="outline"
                        className="w-full"
                        size="sm"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download .ps1
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Generated Command */}
              {command && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white">PowerShell Command (Run as Administrator):</label>
                  <div className="relative">
                    <pre className="bg-gray-950 border border-gray-700 rounded-lg p-4 text-sm text-green-400 overflow-x-auto">
                      <code>{command}</code>
                    </pre>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(command)}
                      className="absolute top-2 right-2 text-gray-400 hover:text-white"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              <Separator />

              {/* Instructions */}
              <div className="space-y-4">
                <h3 className="font-semibold text-white">Installation Instructions</h3>

                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      1
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium">Open PowerShell as Administrator</p>
                      <p className="text-xs text-gray-400">Right-click PowerShell and select "Run as administrator"</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      2
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium">Copy and paste the command</p>
                      <p className="text-xs text-gray-400">The installer will automatically discover devices and install the service</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      3
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium">Wait for completion</p>
                      <p className="text-xs text-gray-400">Device discovery and installation takes 1-2 minutes</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      ✓
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium">Service installed and running</p>
                      <p className="text-xs text-gray-400">The bridge will automatically start on Windows boot</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Supported Devices */}
              <div className="space-y-3">
                <h4 className="font-medium text-white">Supported Devices (Auto-Discovered)</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <Badge variant="secondary" className="text-xs">ZKTeco</Badge>
                  <Badge variant="secondary" className="text-xs">ESSL</Badge>
                  <Badge variant="secondary" className="text-xs">Realtime</Badge>
                  <Badge variant="secondary" className="text-xs">Generic Biometric</Badge>
                </div>
              </div>
            </>
          )}

          {/* Support Links */}
          <div className="flex gap-4 pt-4">
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-400 hover:text-white"
              onClick={() => window.open('https://github.com/MAnishSingh13275/repset_bridge/releases', '_blank')}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              GitHub Releases
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-400 hover:text-white"
              onClick={() => window.open('https://github.com/MAnishSingh13275/repset_bridge/blob/main/README.md', '_blank')}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Documentation
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}