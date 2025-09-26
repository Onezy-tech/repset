"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Settings, 
  Zap,
  BookOpen,
  RefreshCw,
  ExternalLink,
  Download,
  Monitor,
  Play,
  CheckCircle,
  AlertCircle,
  Clock
} from "lucide-react";
import { api } from "@/trpc";

// Import our enhanced components
import EnhancedBridgeManagement from "./EnhancedBridgeManagement";
import BridgeNotifications from "./BridgeNotifications";
import BridgeSetupWizard from "./BridgeSetupWizard";
import UltimateBridgeInstaller from "./UltimateBridgeInstaller";

interface MasterBridgeManagementProps {
  gymId: string;
}

export default function MasterBridgeManagement({ gymId }: MasterBridgeManagementProps) {
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [showUltimateInstaller, setShowUltimateInstaller] = useState(false);

  // Query bridge deployment with real-time monitoring for better UX
  const { data: bridgeDeployment, isLoading, refetch } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId },
    { 
      refetchInterval: (data) => {
        const deployment = data?.deployment;
        return deployment?.status === 'pending' ? 10000 : 30000; // Fast refresh when pending
      },
      refetchOnWindowFocus: true,
      refetchOnReconnect: true
    }
  );

  const handleSetupComplete = () => {
    setShowSetupWizard(false);
    refetch();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-2 text-gray-400">Loading bridge management...</span>
      </div>
    );
  }

  // Determine current status and what to show
  const deployment = bridgeDeployment?.deployment;
  const isFirstTime = !deployment;
  const isPending = deployment?.status === 'pending';
  const isActive = deployment?.status === 'active';
  const hasIssues = deployment?.status === 'offline' || deployment?.status === 'error';

  return (
    <div className="space-y-8">
      {/* Clear Status Header */}
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-white">RepSet Bridge Setup</h1>
        <p className="text-xl text-gray-300">
          Connect your gym's devices to enable automated member check-ins
        </p>
      </div>

      {/* Step-by-Step Status Display */}
      {isFirstTime && (
        <Card className="bg-gradient-to-r from-green-900/20 to-blue-900/20 border-green-500/30">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl text-white flex items-center justify-center gap-3">
              <Zap className="h-8 w-8 text-green-400" />
              Step 1: Start Bridge Setup
            </CardTitle>
            <CardDescription className="text-lg text-gray-300">
              Click the button below to begin the 3-step setup process
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-6">
            <div className="bg-gray-800/50 rounded-lg p-6 space-y-4">
              <h3 className="text-lg font-semibold text-white">What this will do:</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto">
                    <Settings className="h-6 w-6" />
                  </div>
                  <p className="text-sm text-gray-300">Create secure connection</p>
                </div>
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto">
                    <Download className="h-6 w-6" />
                  </div>
                  <p className="text-sm text-gray-300">Generate installer</p>
                </div>
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto">
                    <Monitor className="h-6 w-6" />
                  </div>
                  <p className="text-sm text-gray-300">Connect your devices</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              <Button
                onClick={() => setShowUltimateInstaller(true)}
                className="bg-green-600 hover:bg-green-700"
                size="lg"
              >
                <Zap className="h-5 w-5 mr-2" />
                Ultimate One-Click Install
              </Button>
              
              <Button
                onClick={() => setShowSetupWizard(true)}
                className="bg-blue-600 hover:bg-blue-700"
                size="sm"
                variant="outline"
              >
                <Play className="h-4 w-4 mr-2" />
                Advanced Setup
              </Button>
            </div>
            
            <div className="text-sm text-gray-400">
              Takes about 5 minutes • Works with or without biometric devices
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending Status - Clear Next Steps */}
      {isPending && (
        <Card className="bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border-yellow-500/30">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl text-white flex items-center justify-center gap-3">
              <Clock className="h-8 w-8 text-yellow-400" />
              Step 2: Install Bridge Software
            </CardTitle>
            <CardDescription className="text-lg text-gray-300">
              Your bridge is ready - now install it on your gym's computer
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-yellow-900/20 rounded-lg p-4 border border-yellow-500/20">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-yellow-300 mb-2">Ready for Installation</h4>
                  <p className="text-sm text-gray-300 mb-3">
                    Your bridge deployment is created and waiting for installation. Follow the steps below to complete setup.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">📋 What You Need:</h3>
                <ul className="space-y-2 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                    Windows computer at your gym
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                    Administrator access
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                    Internet connection
                  </li>
                </ul>
              </div>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">⏱️ Time Required:</h3>
                <p className="text-sm text-gray-300">About 2-3 minutes</p>
                <p className="text-xs text-gray-400">
                  The installer handles everything automatically including pairing and permissions
                </p>
              </div>
            </div>

            <div className="text-center space-y-3">
              <Button
                onClick={() => setShowUltimateInstaller(true)}
                className="bg-green-600 hover:bg-green-700"
                size="lg"
              >
                <Zap className="h-5 w-5 mr-2" />
                Ultimate One-Click Install
              </Button>
              
              <Button
                onClick={() => setShowSetupWizard(true)}
                className="bg-yellow-600 hover:bg-yellow-700"
                size="sm"
                variant="outline"
              >
                <Download className="h-4 w-4 mr-2" />
                Advanced Installation
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Status - Management Interface */}
      {isActive && (
        <Card className="bg-gradient-to-r from-green-900/20 to-emerald-900/20 border-green-500/30">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl text-white flex items-center justify-center gap-3">
              <CheckCircle className="h-8 w-8 text-green-400" />
              ✅ Bridge Active & Connected
            </CardTitle>
            <CardDescription className="text-lg text-green-300">
              Your gym is now connected to the RepSet platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4">
              <div className="bg-green-900/20 rounded-lg p-4 border border-green-500/20">
                <h4 className="font-semibold text-green-300 mb-2">🎉 Setup Complete!</h4>
                <p className="text-sm text-gray-300">
                  Your bridge is running and ready to handle member check-ins. 
                  You can now manage devices and view analytics.
                </p>
              </div>
              
              <Button
                onClick={() => setShowQuickActions(true)}
                className="bg-green-600 hover:bg-green-700"
                size="lg"
              >
                <Settings className="h-5 w-5 mr-2" />
                Manage Bridge & Devices
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Issues Status - Troubleshooting */}
      {hasIssues && (
        <Card className="bg-gradient-to-r from-red-900/20 to-pink-900/20 border-red-500/30">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl text-white flex items-center justify-center gap-3">
              <AlertCircle className="h-8 w-8 text-red-400" />
              Bridge Connection Issues
            </CardTitle>
            <CardDescription className="text-lg text-gray-300">
              Your bridge needs attention to restore connectivity
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-red-900/20 rounded-lg p-4 border border-red-500/20">
              <h4 className="font-semibold text-red-300 mb-2">Current Status: {deployment?.status?.toUpperCase()}</h4>
              <p className="text-sm text-gray-300">
                The bridge is installed but not communicating properly. This usually means:
              </p>
              <ul className="text-sm text-gray-300 mt-2 space-y-1">
                <li>• Internet connection issue at your gym</li>
                <li>• Bridge software stopped running</li>
                <li>• Computer was restarted</li>
              </ul>
            </div>
            
            <div className="text-center">
              <Button
                onClick={() => setShowQuickActions(true)}
                className="bg-red-600 hover:bg-red-700"
                size="lg"
              >
                <RefreshCw className="h-5 w-5 mr-2" />
                Troubleshoot & Fix Issues
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Real-time Notifications - Only show for active bridges */}
      {deployment && (
        <BridgeNotifications 
          gymId={gymId}
          bridgeStatus={deployment.status}
          lastHeartbeat={deployment.lastHeartbeat?.toISOString()}
          onStatusChange={(status) => {
            console.log(`Bridge status changed to: ${status}`);
            refetch();
          }}
        />
      )}

      {/* Ultimate Installer Dialog */}
      <Dialog open={showUltimateInstaller} onOpenChange={setShowUltimateInstaller}>
        <DialogContent className="w-full max-w-6xl mx-4 my-4 max-h-[95vh] overflow-y-auto bg-gray-900 border-gray-700 shadow-2xl">
          <DialogHeader className="sticky top-0 z-10 bg-gray-900 pb-4">
            <DialogTitle className="text-xl font-bold text-white">
              Ultimate Bridge Installer
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              One command installs everything automatically - zero technical knowledge required
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            <UltimateBridgeInstaller 
              gymId={gymId}
              pairCode={bridgeDeployment?.gym?.pairCode || undefined}
              onClose={() => setShowUltimateInstaller(false)}
              onInstallationComplete={() => {
                setShowUltimateInstaller(false);
                refetch();
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Setup Wizard Dialog */}
      <Dialog open={showSetupWizard} onOpenChange={setShowSetupWizard}>
        <DialogContent className="w-full max-w-7xl mx-4 my-4 max-h-[95vh] overflow-y-auto bg-gray-900 border-gray-700 shadow-2xl">
          <DialogHeader className="sticky top-0 z-10 bg-gray-900 pb-4">
            <DialogTitle className="text-xl font-bold text-white">
              {isFirstTime ? "Bridge Setup Wizard" : "Advanced Installation"}
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              {isFirstTime 
                ? "Follow the step-by-step guide to set up your RepSet Bridge" 
                : "Get advanced installation options and commands"
              }
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            <BridgeSetupWizard 
              gymId={gymId}
              onComplete={handleSetupComplete}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Management & Documentation Dialog */}
      <Dialog open={showQuickActions} onOpenChange={setShowQuickActions}>
        <DialogContent className="w-full max-w-7xl mx-4 my-4 max-h-[95vh] overflow-hidden bg-gray-900 border-gray-700 shadow-2xl flex flex-col">
          <DialogHeader className="flex-shrink-0 pb-4">
            <DialogTitle className="text-xl font-bold text-white">
              {isActive ? "Bridge Management" : hasIssues ? "Troubleshooting" : "Bridge Documentation"}
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              {isActive 
                ? "Manage your bridge, view analytics, and control connected devices" 
                : hasIssues 
                ? "Tools and resources to fix bridge connection issues"
                : "Resources and documentation for your RepSet Bridge"
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto">
            {isActive ? (
              <EnhancedBridgeManagement gymId={gymId} />
            ) : (
            <div className="space-y-6">
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-4 bg-gray-800">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="setup">Setup Guide</TabsTrigger>
                  <TabsTrigger value="troubleshooting">Troubleshooting</TabsTrigger>
                  <TabsTrigger value="faq">FAQ</TabsTrigger>
                </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">What is the RepSet Bridge?</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-gray-300">
                    <p>
                      The RepSet Bridge is a lightweight software that runs on a computer at your gym 
                      to connect biometric devices (fingerprint readers, door controllers) to the RepSet cloud platform.
                    </p>
                    <div className="bg-gray-900 p-3 rounded">
                      <h4 className="font-medium text-white mb-2">Key Features:</h4>
                      <ul className="list-disc list-inside space-y-1 text-sm">
                        <li>Automatic device discovery on your network</li>
                        <li>Real-time member check-in processing</li>
                        <li>Secure encrypted communication</li>
                        <li>Works with or without biometric devices</li>
                        <li>Enables QR code and web portal check-ins</li>
                        <li>Low resource usage (≤20MB RAM)</li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="setup" className="space-y-4">
                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">Quick Setup Guide</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-gray-300">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">1</div>
                        <div>
                          <h4 className="font-medium text-white">Create Deployment</h4>
                          <p className="text-sm">Generate secure credentials and pair code for your gym</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">2</div>
                        <div>
                          <h4 className="font-medium text-white">Install Bridge</h4>
                          <p className="text-sm">Run the PowerShell command on your gym's Windows computer</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">3</div>
                        <div>
                          <h4 className="font-medium text-white">Wait for Connection</h4>
                          <p className="text-sm">Bridge automatically connects within 1-2 minutes</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-medium">✓</div>
                        <div>
                          <h4 className="font-medium text-white">Ready to Use</h4>
                          <p className="text-sm">Monitor status, manage devices, and view analytics</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="troubleshooting" className="space-y-4">
                <div className="space-y-4">
                  <Card className="bg-gray-800 border-gray-700">
                    <CardHeader>
                      <CardTitle className="text-white">Common Issues</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-gray-300">
                      <div>
                        <h4 className="font-medium text-white mb-2">Bridge shows "Pending" status</h4>
                        <ul className="list-disc list-inside text-sm space-y-1">
                          <li>Check that the installation command completed without errors</li>
                          <li>Verify the computer has internet access</li>
                          <li>Ensure Windows Firewall allows the bridge application</li>
                          <li>Try restarting the bridge from the Management tab</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-medium text-white mb-2">PowerShell execution policy error</h4>
                        <p className="text-sm">Run this command first:</p>
                        <code className="block bg-gray-900 p-2 rounded mt-1 text-green-400">
                          Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
                        </code>
                      </div>
                      <div>
                        <h4 className="font-medium text-white mb-2">No biometric devices found</h4>
                        <p className="text-sm">
                          This is normal! Your gym can still operate with QR code check-ins, 
                          web portal access, and manual staff check-ins. Biometric devices 
                          will be discovered automatically when connected to your network.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="faq" className="space-y-4">
                <div className="space-y-4">
                  <Card className="bg-gray-800 border-gray-700">
                    <CardContent className="pt-6">
                      <div className="space-y-4 text-gray-300">
                        <div>
                          <h4 className="font-medium text-white mb-1">Do I need biometric devices to use the bridge?</h4>
                          <p className="text-sm">
                            No! The bridge enables QR code check-ins, web portal access, and manual check-ins 
                            even without any biometric devices.
                          </p>
                        </div>
                        <div>
                          <h4 className="font-medium text-white mb-1">What if my gym computer is turned off?</h4>
                          <p className="text-sm">
                            Members can still check in using QR codes on their phones or the web portal. 
                            Biometric devices will be offline until the computer is back online.
                          </p>
                        </div>
                        <div>
                          <h4 className="font-medium text-white mb-1">How much internet bandwidth does it use?</h4>
                          <p className="text-sm">
                            Very little - typically less than 1MB per day. It only sends small status updates 
                            and member check-in events.
                          </p>
                        </div>
                        <div>
                          <h4 className="font-medium text-white mb-1">Is my data secure?</h4>
                          <p className="text-sm">
                            Yes! All communication is encrypted with HTTPS, and the bridge only sends 
                            necessary check-in data - no personal information is stored locally.
                          </p>
                        </div>
                        <div>
                          <h4 className="font-medium text-white mb-1">Can I install it on multiple computers?</h4>
                          <p className="text-sm">
                            Each gym should have one bridge installation. Multiple bridges can cause 
                            conflicts with device discovery and member check-ins.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
            </div>
          )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}