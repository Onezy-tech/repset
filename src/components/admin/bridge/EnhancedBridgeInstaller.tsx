"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  Copy, 
  Check, 
  Terminal, 
  AlertCircle,
  CheckCircle,
  Wrench,
  RefreshCw,
  ExternalLink
} from "lucide-react";

interface EnhancedBridgeInstallerProps {
  gymId: string;
  pairCode?: string;
  onClose?: () => void;
}

export default function EnhancedBridgeInstaller({ 
  gymId, 
  pairCode,
  onClose 
}: EnhancedBridgeInstallerProps) {
  const [copied, setCopied] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'enhanced' | 'standard' | 'simple'>('simple');

  // Simple installer command - easiest option for customers
  const simpleCommand = `iwr https://repset.onezy.in/simple-install.ps1 -OutFile simple-install.ps1; .\simple-install.ps1${pairCode ? ` -PairCode "${pairCode}"` : ' -PairCode "YOUR-PAIR-CODE"'}`;
  
  // Enhanced installer command - direct from GitHub
  const enhancedCommand = `iwr https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/repset-final-installer.ps1 -OutFile repset-installer.ps1; .\repset-installer.ps1${pairCode ? ` -PairCode "${pairCode}"` : ' -PairCode "MANUAL_PAIRING_REQUIRED"'}`;
  
  // Standard installer command - using platform web installer  
  const standardCommand = `iwr https://repset.onezy.in/install-bridge.ps1 -OutFile web-installer.ps1; .\web-installer.ps1${pairCode ? ` -PairCode "${pairCode}"` : ''}`;

  // Manual installation steps
  const manualSteps = [
    "Download bridge from GitHub releases",
    "Run as administrator: gym-door-bridge.exe service install",
    "Configure config.yaml with server_url: https://repset.onezy.in",
    `Pair with: gym-door-bridge.exe pair --pair-code ${pairCode || 'YOUR_CODE'}`,
    "Start service: Start-Service GymDoorBridge"
  ];

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-white">Enhanced Bridge Installer</h2>
        <p className="text-gray-300">
          Choose your installation method - we recommend the enhanced installer for best results
        </p>
      </div>

      {/* Method Selection */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card 
          className={`cursor-pointer transition-all ${
            selectedMethod === 'simple' 
              ? 'border-green-500 bg-green-900/20' 
              : 'border-gray-600 hover:border-green-400'
          }`}
          onClick={() => setSelectedMethod('simple')}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <CheckCircle className="h-5 w-5 text-green-400" />
              Simple Installer
              <Badge variant="outline" className="bg-green-600 text-white border-green-400">
                Recommended
              </Badge>
            </CardTitle>
            <CardDescription>
              One command does everything - perfect for most customers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Single command install
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Automatic cleanup
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Works on all Windows
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Perfect for beginners
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card 
          className={`cursor-pointer transition-all ${
            selectedMethod === 'enhanced' 
              ? 'border-blue-500 bg-blue-900/20' 
              : 'border-gray-600 hover:border-blue-400'
          }`}
          onClick={() => setSelectedMethod('enhanced')}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Wrench className="h-5 w-5 text-blue-400" />
              Enhanced Installer
            </CardTitle>
            <CardDescription>
              Direct working installer - no Unicode issues, reliable pairing, proper permissions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Simple download and run
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Works on all Windows versions
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                No complex PowerShell syntax
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Always gets the latest version
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card 
          className={`cursor-pointer transition-all ${
            selectedMethod === 'standard' 
              ? 'border-blue-500 bg-blue-900/20' 
              : 'border-gray-600 hover:border-blue-400'
          }`}
          onClick={() => setSelectedMethod('standard')}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Terminal className="h-5 w-5 text-blue-400" />
              Standard Installer
            </CardTitle>
            <CardDescription>
              Uses platform web installer - downloads the working installer automatically
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Hosted on your domain
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Downloads the working installer
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-400" />
                Same end result as Enhanced
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Installation Instructions */}
      <Card className="bg-gray-800 border-gray-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Terminal className="h-5 w-5" />
            Installation Command
          </CardTitle>
          <CardDescription>
            {selectedMethod === 'simple'
              ? "Perfect for customers: One simple command does everything automatically"
              : selectedMethod === 'enhanced' 
              ? "Advanced: Direct from GitHub with 2-step download and run" 
              : "Alternative: Platform-hosted installer downloads working version"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Command Display */}
          <div className="relative">
            <div className="bg-black/50 rounded-lg p-4 font-mono text-sm text-green-300 border border-gray-600">
              <pre className="whitespace-pre-wrap break-all">
                {selectedMethod === 'simple' ? simpleCommand : selectedMethod === 'enhanced' ? enhancedCommand : standardCommand}
              </pre>
            </div>
            <Button
              onClick={() => copyToClipboard(selectedMethod === 'simple' ? simpleCommand : selectedMethod === 'enhanced' ? enhancedCommand : standardCommand)}
              className="absolute top-2 right-2"
              size="sm"
              variant="outline"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          {/* Installation Steps */}
          <Alert className="border-blue-500/20 bg-blue-500/10">
            <Terminal className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-3">
                <p className="font-medium">How to install:</p>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>Copy the command above</li>
                  <li>Right-click Start → select "Windows PowerShell (Admin)" or "Terminal (Admin)"</li>
                  <li>Paste the command and press Enter</li>
                  <li>Wait 1-2 minutes for installation to complete</li>
                  <li>Bridge will automatically connect to your gym</li>
                </ol>
              </div>
            </AlertDescription>
          </Alert>

          {/* Benefits for different methods */}
          {selectedMethod === 'simple' && pairCode && (
            <Alert className="border-green-500 bg-green-900/20">
              <CheckCircle className="h-4 w-4 text-green-400" />
              <AlertDescription className="text-green-300">
                <strong>Perfect choice!</strong> This is the easiest installer for your customers. 
                One command downloads, installs, pairs, and cleans up automatically.
              </AlertDescription>
            </Alert>
          )}
          
          {selectedMethod === 'enhanced' && pairCode && (
            <Alert className="border-blue-500 bg-blue-900/20">
              <CheckCircle className="h-4 w-4 text-blue-400" />
              <AlertDescription className="text-blue-300">
                <strong>Direct approach!</strong> This downloads the installer directly from GitHub and runs it.
                Good for users who want the latest version immediately.
              </AlertDescription>
            </Alert>
          )}
          
          {selectedMethod === 'standard' && pairCode && (
            <Alert className="border-purple-500 bg-purple-900/20">
              <CheckCircle className="h-4 w-4 text-purple-400" />
              <AlertDescription className="text-purple-300">
                <strong>Platform hosted!</strong> This uses your RepSet domain to download the working installer.
                Good for customers who prefer your branded installation.
              </AlertDescription>
            </Alert>
          )}

          {selectedMethod === 'enhanced' && !pairCode && (
            <Alert className="border-yellow-500 bg-yellow-900/20">
              <AlertCircle className="h-4 w-4 text-yellow-400" />
              <AlertDescription className="text-yellow-300">
                <strong>Manual pairing needed:</strong> After installation, you'll need to pair the bridge 
                using the admin dashboard.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Troubleshooting Section */}
      <Card className="bg-orange-900/20 border-orange-500/30">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Wrench className="h-5 w-5 text-orange-400" />
            Troubleshooting & Diagnostics
          </CardTitle>
          <CardDescription>
            Use these tools if you encounter issues
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Diagnostic Commands */}
            <div className="space-y-3">
              <h4 className="font-semibold text-white">Diagnostic Commands</h4>
              <div className="space-y-2 text-sm">
                <div className="bg-black/30 rounded p-2 font-mono text-green-300">
                  Get-Service GymDoorBridge
                </div>
                <div className="bg-black/30 rounded p-2 font-mono text-green-300">
                  gym-door-bridge.exe status
                </div>
                <div className="bg-black/30 rounded p-2 font-mono text-green-300">
                  gym-door-bridge.exe unpair
                </div>
              </div>
            </div>

            {/* Common Solutions */}
            <div className="space-y-3">
              <h4 className="font-semibold text-white">Common Solutions</h4>
              <ul className="space-y-1 text-sm text-gray-300">
                <li>• Run PowerShell as Administrator</li>
                <li>• Check Windows Firewall settings</li>
                <li>• Disable antivirus temporarily</li>
                <li>• Verify internet connectivity</li>
                <li>• Restart after installation</li>
              </ul>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => window.location.href = '/docs/bridge-troubleshooting'}
              variant="outline"
              size="sm"
              className="text-orange-300 border-orange-400 hover:bg-orange-900/30"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Detailed Troubleshooting Guide
            </Button>
            <Button
              onClick={() => copyToClipboard('Get-Service GymDoorBridge | Format-List *')}
              variant="outline"
              size="sm"
              className="text-blue-300 border-blue-400 hover:bg-blue-900/30"
            >
              <Terminal className="h-4 w-4 mr-2" />
              Copy Service Diagnostic
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Manual Installation (Fallback) */}
      <Card className="bg-gray-800 border-gray-600">
        <CardHeader>
          <CardTitle className="text-white">Manual Installation (Advanced)</CardTitle>
          <CardDescription>
            If the automated installers don't work, follow these manual steps
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm text-gray-300">
            {manualSteps.map((step, index) => (
              <li key={index} className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 mt-0.5">
                  {index + 1}
                </div>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Footer Actions */}
      {onClose && (
        <div className="flex justify-center pt-4">
          <Button onClick={onClose} variant="outline">
            Close Instructions
          </Button>
        </div>
      )}
    </div>
  );
}