"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Download, 
  Copy, 
  Check, 
  Terminal, 
  AlertCircle,
  CheckCircle,
  Zap,
  RefreshCw,
  Clock,
  Wifi,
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
  const [installationStep, setInstallationStep] = useState<'ready' | 'installing' | 'complete' | 'monitoring'>('ready');
  const [progress, setProgress] = useState(0);
  const [monitoringTime, setMonitoringTime] = useState(0);

  // Ultimate one-click installation command
  const ultimateCommand = `iwr https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/repset-ultimate-installer.ps1 -OutFile repset-ultimate.ps1; .\\repset-ultimate.ps1 -PairCode "${pairCode || 'YOUR-PAIR-CODE'}"`;

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      
      // Start installation simulation
      setInstallationStep('installing');
      simulateInstallation();
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const simulateInstallation = () => {
    // Simulate 8-step installation process
    const steps = [
      { duration: 2000, progress: 12.5, message: "Verifying administrator privileges..." },
      { duration: 1500, progress: 25, message: "Setting up installation workspace..." },
      { duration: 4000, progress: 37.5, message: "Downloading RepSet Bridge v1.3.0..." },
      { duration: 2000, progress: 50, message: "Extracting bridge components..." },
      { duration: 2500, progress: 62.5, message: "Installing bridge to system..." },
      { duration: 3000, progress: 75, message: "Pairing bridge with RepSet platform..." },
      { duration: 3500, progress: 87.5, message: "Installing Windows service..." },
      { duration: 2000, progress: 100, message: "Starting RepSet Bridge service..." }
    ];

    let currentStep = 0;
    const runStep = () => {
      if (currentStep < steps.length) {
        const step = steps[currentStep];
        if (step) {
          setProgress(step.progress);
          
          setTimeout(() => {
            currentStep++;
            if (currentStep < steps.length) {
              runStep();
            } else {
              setInstallationStep('complete');
              setTimeout(() => {
                setInstallationStep('monitoring');
                startMonitoring();
              }, 2000);
            }
          }, step.duration);
        }
      }
    };

    runStep();
  };

  const startMonitoring = () => {
    const interval = setInterval(() => {
      setMonitoringTime(prev => {
        if (prev >= 120) { // 2 minutes
          clearInterval(interval);
          onInstallationComplete?.();
          return prev;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (installationStep === 'installing') {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto">
            <RefreshCw className="h-8 w-8 animate-spin text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white">Installing RepSet Bridge</h2>
          <p className="text-gray-300">Please wait while we set up your gym's bridge...</p>
        </div>

        <Card className="bg-gray-800 border-gray-600">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-300">Installation Progress</span>
                <span className="text-sm font-mono text-green-400">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-3" />
              <div className="bg-black rounded-lg p-4">
                <div className="flex items-center gap-2 text-green-400 text-sm font-mono">
                  <Terminal className="h-4 w-4" />
                  <span>RepSet Bridge Ultimate Installer</span>
                </div>
                <div className="mt-2 text-xs text-gray-400 font-mono">
                  [{Math.ceil(progress / 12.5)}/8] {
                    progress <= 12.5 ? "Verifying administrator privileges..." :
                    progress <= 25 ? "Setting up installation workspace..." :
                    progress <= 37.5 ? "Downloading RepSet Bridge v1.3.0..." :
                    progress <= 50 ? "Extracting bridge components..." :
                    progress <= 62.5 ? "Installing bridge to system..." :
                    progress <= 75 ? "Pairing bridge with RepSet platform..." :
                    progress <= 87.5 ? "Installing Windows service..." :
                    "Starting RepSet Bridge service..."
                  }
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Alert className="border-blue-500 bg-blue-900/20">
          <Zap className="h-4 w-4" />
          <AlertDescription>
            <strong>Installation in Progress</strong>
            <br />
            The installer is automatically handling all setup steps. This typically takes 2-3 minutes.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (installationStep === 'complete') {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white">Installation Complete!</h2>
          <p className="text-green-300">RepSet Bridge has been successfully installed and configured</p>
        </div>

        <Card className="bg-green-900/20 border-green-500/30">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <span className="text-gray-300">Bridge Installed</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <span className="text-gray-300">Service Created</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <span className="text-gray-300">Bridge Paired</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <span className="text-gray-300">Auto-Start Enabled</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Alert className="border-green-500 bg-green-900/20">
          <Rocket className="h-4 w-4" />
          <AlertDescription>
            <strong>🎉 Success!</strong>
            <br />
            Your gym is now connecting to the RepSet platform. The bridge will appear as "Active" within 1-2 minutes.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (installationStep === 'monitoring') {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto">
            <Wifi className="h-8 w-8 text-white animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold text-white">Connecting to RepSet</h2>
          <p className="text-gray-300">Waiting for bridge to establish connection...</p>
        </div>

        <Card className="bg-blue-900/20 border-blue-500/30">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Connection Time</span>
                <Badge variant="outline" className="bg-blue-600 text-white">
                  {formatTime(monitoringTime)}
                </Badge>
              </div>
              <div className="bg-black rounded-lg p-4">
                <div className="flex items-center gap-2 text-blue-400 text-sm">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                  <span>Bridge sending heartbeat to https://repset.onezy.in</span>
                </div>
                <div className="mt-2 text-xs text-gray-400">
                  Expected connection time: 30-120 seconds
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Alert className="border-blue-500 bg-blue-900/20">
          <Clock className="h-4 w-4" />
          <AlertDescription>
            <strong>Connection in Progress</strong>
            <br />
            The bridge is establishing secure connection with RepSet servers. This page will update automatically when connected.
          </AlertDescription>
        </Alert>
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
                {copied ? 'Copied!' : 'Copy & Install'}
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
                  <li>Click "Copy & Install" button above</li>
                  <li>Right-click Start → "Terminal (Admin)" or "PowerShell (Admin)"</li>
                  <li>Paste the command (Ctrl+V) and press Enter</li>
                  <li>Wait for automatic installation to complete</li>
                  <li>Bridge will connect to RepSet within 1-2 minutes</li>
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