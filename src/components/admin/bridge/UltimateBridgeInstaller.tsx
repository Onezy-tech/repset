"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  Copy, 
  Check, 
  Terminal, 
  CheckCircle,
  Zap,
  Shield,
  Rocket
} from "lucide-react";

interface UltimateBridgeInstallerProps {
  gymId: string;
  pairCode?: string;
  onClose?: () => void;
  onInstallationComplete?: () => void;
}

export default function UltimateBridgeInstaller({ 
  gymId, 
  pairCode,
  onClose,
  onInstallationComplete
}: UltimateBridgeInstallerProps) {
  const [copied, setCopied] = useState(false);
  // Remove installation simulation - users run actual PowerShell commands

  // Ultimate one-click installation command - Fixed to use working installer
  const ultimateCommand = `Invoke-Expression "& {$(Invoke-RestMethod 'https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/simple-repset-installer.ps1')} -PairCode '${pairCode || 'YOUR-PAIR-CODE'}'"`;

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
      
      // Show instructions after copying
      showPostCopyInstructions();
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  // Show post-copy instructions
  const [showInstructions, setShowInstructions] = useState(false);
  
  const showPostCopyInstructions = () => {
    setShowInstructions(true);
    // Auto-hide after 30 seconds
    setTimeout(() => setShowInstructions(false), 30000);
  };

  // Show post-copy instructions when command is copied
  if (showInstructions) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white">Command Copied!</h2>
          <p className="text-green-300">Now run the command in Administrator PowerShell</p>
        </div>

        <Card className="bg-blue-900/20 border-blue-500/30">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Terminal className="h-5 w-5" />
              Next Steps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">1</div>
                <div>
                  <p className="text-white font-medium">Open Administrator PowerShell</p>
                  <p className="text-sm text-gray-300">Right-click Start → "Terminal (Admin)" or "PowerShell (Admin)"</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">2</div>
                <div>
                  <p className="text-white font-medium">Paste the command</p>
                  <p className="text-sm text-gray-300">Press Ctrl+V and then Enter</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">3</div>
                <div>
                  <p className="text-white font-medium">Wait for installation</p>
                  <p className="text-sm text-gray-300">Installation takes 2-3 minutes and shows progress</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">✓</div>
                <div>
                  <p className="text-white font-medium">Bridge connects automatically</p>
                  <p className="text-sm text-gray-300">Status will show "Active" in this dashboard within 1-2 minutes</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Alert className="border-green-500 bg-green-900/20">
          <Rocket className="h-4 w-4" />
          <AlertDescription>
            <strong>Installation Command Ready!</strong>
            <br />
            The command is copied to your clipboard. Run it in Administrator PowerShell to install the bridge.
          </AlertDescription>
        </Alert>

        <div className="text-center">
          <Button 
            onClick={() => setShowInstructions(false)}
            variant="outline"
          >
            Back to Installer
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-white">Ultimate Bridge Installer</h2>
        <p className="text-gray-300">
          One command installs everything automatically - zero technical knowledge required
        </p>
      </div>

      {/* Main Installation Card */}
      <Card className="bg-gradient-to-r from-green-900/20 to-blue-900/20 border-green-500/30">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            <Zap className="h-6 w-6 text-green-400" />
            One-Click Installation
            <Badge className="bg-green-600 text-white">Recommended</Badge>
          </CardTitle>
          <CardDescription className="text-lg">
            Complete automated setup with service installation, pairing, and configuration
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-gray-800/50 rounded-lg p-4 text-center">
              <Shield className="h-8 w-8 mx-auto text-green-400 mb-2" />
              <h3 className="font-semibold text-white mb-1">Fully Automated</h3>
              <p className="text-sm text-gray-300">No manual configuration needed</p>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4 text-center">
              <CheckCircle className="h-8 w-8 mx-auto text-blue-400 mb-2" />
              <h3 className="font-semibold text-white mb-1">Error Recovery</h3>
              <p className="text-sm text-gray-300">Automatic retry and fallback methods</p>
            </div>
            <div className="bg-gray-800/50 rounded-lg p-4 text-center">
              <Rocket className="h-8 w-8 mx-auto text-purple-400 mb-2" />
              <h3 className="font-semibold text-white mb-1">Ready to Go</h3>
              <p className="text-sm text-gray-300">Service starts automatically</p>
            </div>
          </div>

          {/* Installation Command */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Installation Command:</h3>
            <div className="relative">
              <div className="bg-black rounded-lg p-4 font-mono text-sm text-green-300 border border-gray-600">
                <pre className="whitespace-pre-wrap break-all">
                  {ultimateCommand}
                </pre>
              </div>
              <Button
                onClick={() => copyToClipboard(ultimateCommand)}
                className="absolute top-2 right-2 bg-green-600 hover:bg-green-700"
                size="sm"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied! Run in PowerShell' : 'Copy Installation Command'}
              </Button>
            </div>
          </div>

          {/* Installation Steps */}
          <Alert className="border-blue-500/20 bg-blue-500/10">
            <Terminal className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-3">
                <p className="font-medium">How to install (takes 2-3 minutes):</p>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>Click "Copy Installation Command" button above</li>
                  <li>Right-click Start → "Terminal (Admin)" or "PowerShell (Admin)"</li>
                  <li>Paste the command (Ctrl+V) and press Enter</li>
                  <li>Watch the automated installation progress in PowerShell</li>
                  <li>Bridge will connect to RepSet within 1-2 minutes after installation</li>
                </ol>
              </div>
            </AlertDescription>
          </Alert>

          {/* What It Does */}
          <div className="bg-gray-800/30 rounded-lg p-4">
            <h3 className="font-semibold text-white mb-3">This installer automatically:</h3>
            <div className="grid md:grid-cols-2 gap-2 text-sm text-gray-300">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                Downloads latest bridge software
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                Creates proper configuration
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                Pairs with your gym account
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                Installs Windows service
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                Starts bridge automatically
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                Handles all error recovery
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Requirements */}
      <Card className="bg-gray-800 border-gray-600">
        <CardHeader>
          <CardTitle className="text-white">System Requirements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-white mb-2">Minimum Requirements:</h4>
              <ul className="space-y-1 text-sm text-gray-300">
                <li>• Windows 10 or Windows 11</li>
                <li>• Administrator access</li>
                <li>• Internet connection</li>
                <li>• 50MB free disk space</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">What You Get:</h4>
              <ul className="space-y-1 text-sm text-gray-300">
                <li>• Automatic member check-ins</li>
                <li>• Device discovery and management</li>
                <li>• QR code and web portal support</li>
                <li>• Real-time analytics</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {onClose && (
        <div className="flex justify-center">
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
        </div>
      )}
    </div>
  );
}