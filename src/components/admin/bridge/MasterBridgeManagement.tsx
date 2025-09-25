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
  ExternalLink
} from "lucide-react";
import { api } from "@/trpc";

// Import our enhanced components
import EnhancedBridgeManagement from "./EnhancedBridgeManagement";
import BridgeNotifications from "./BridgeNotifications";
import BridgeSetupWizard from "./BridgeSetupWizard";

interface MasterBridgeManagementProps {
  gymId: string;
}

export default function MasterBridgeManagement({ gymId }: MasterBridgeManagementProps) {
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);

  // Query bridge deployment to determine if setup is needed
  const { data: bridgeDeployment, isLoading, refetch } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId },
    { refetchInterval: 30000 } // Refresh every 30 seconds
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

  // Show setup wizard for first-time users
  const shouldShowSetup = !bridgeDeployment?.deployment;

  return (
    <div className="space-y-6">
      {/* Header with Quick Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Bridge Management</h1>
          <p className="text-gray-400">
            Connect your gym's biometric devices to the RepSet platform
          </p>
        </div>
        <div className="flex items-center gap-3">
          {shouldShowSetup ? (
            <Button
              onClick={() => setShowSetupWizard(true)}
              className="bg-blue-600 hover:bg-blue-700"
              size="lg"
            >
              <Zap className="h-4 w-4 mr-2" />
              Quick Setup
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => setShowSetupWizard(true)}
                size="sm"
              >
                <Settings className="h-4 w-4 mr-1" />
                Setup Wizard
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowQuickActions(true)}
                size="sm"
              >
                <BookOpen className="h-4 w-4 mr-1" />
                Documentation
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Real-time Notifications */}
      <BridgeNotifications 
        gymId={gymId}
        bridgeStatus={bridgeDeployment?.deployment?.status}
        lastHeartbeat={bridgeDeployment?.deployment?.lastHeartbeat?.toISOString()}
        onStatusChange={(status) => {
          console.log(`Bridge status changed to: ${status}`);
          refetch();
        }}
      />

      {/* Main Bridge Management Interface */}
      {shouldShowSetup ? (
        // First-time setup experience
        <div className="space-y-6">
          <Card className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border-blue-500/20">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl text-white">
                Welcome to RepSet Bridge
              </CardTitle>
              <CardDescription className="text-lg">
                Let's get your gym connected in just a few minutes
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-gray-300">
                The RepSet Bridge connects your biometric devices and enables automated member check-ins.
                Even without biometric devices, you'll get QR code scanning and web portal access.
              </p>
              <div className="flex justify-center gap-4">
                <Button
                  onClick={() => setShowSetupWizard(true)}
                  className="bg-blue-600 hover:bg-blue-700"
                  size="lg"
                >
                  <Zap className="h-5 w-5 mr-2" />
                  Start Setup Wizard
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowQuickActions(true)}
                >
                  <BookOpen className="h-4 w-4 mr-2" />
                  View Documentation
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        // Enhanced management interface for existing deployments
        <EnhancedBridgeManagement gymId={gymId} />
      )}

      {/* Setup Wizard Dialog */}
      <Dialog open={showSetupWizard} onOpenChange={setShowSetupWizard}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Bridge Setup Wizard</DialogTitle>
            <DialogDescription>
              Follow the step-by-step guide to set up your RepSet Bridge
            </DialogDescription>
          </DialogHeader>
          <BridgeSetupWizard 
            gymId={gymId}
            onComplete={handleSetupComplete}
          />
        </DialogContent>
      </Dialog>

      {/* Documentation Dialog */}
      <Dialog open={showQuickActions} onOpenChange={setShowQuickActions}>
        <DialogContent className="max-w-4xl bg-gray-900 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Bridge Documentation & Resources</DialogTitle>
            <DialogDescription>
              Helpful resources for managing your RepSet Bridge
            </DialogDescription>
          </DialogHeader>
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
        </DialogContent>
      </Dialog>
    </div>
  );
}