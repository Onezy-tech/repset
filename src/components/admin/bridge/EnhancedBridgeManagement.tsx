"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import {
  Server,
  Download,
  Monitor,
  RefreshCw,
  Play,
  CheckCircle,
  AlertCircle,
  Copy,
  ExternalLink,
  Activity,
  Wifi,
  WifiOff,
  Clock,
  HardDrive,
  Cpu,
  Settings,
  Terminal
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/trpc";

interface EnhancedBridgeManagementProps {
  gymId: string;
}

export default function EnhancedBridgeManagement({ gymId }: EnhancedBridgeManagementProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [setupStep, setSetupStep] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Queries with auto-refresh for real-time status
  const { data: bridgeDeployment, isLoading, refetch } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId },
    { 
      refetchInterval: autoRefresh ? 10000 : false, // Auto-refresh every 10 seconds
      refetchOnWindowFocus: true
    }
  );

  const { data: bridgeAnalytics } = api.bridgeManagement.getBridgeAnalytics.useQuery(
    { gymId, timeRange: '1h' },
    { 
      enabled: bridgeDeployment?.deployment?.status === 'active',
      refetchInterval: 30000 // Refresh analytics every 30 seconds
    }
  );

  // Mutations
  const createDeploymentMutation = api.bridgeManagement.createBridgeDeployment.useMutation({
    onSuccess: () => {
      toast.success("Bridge deployment created successfully!");
      setSetupStep(2);
      refetch();
    },
    onError: (error: any) => {
      toast.error(`Failed to create bridge deployment: ${error.message}`);
    }
  });

  const generateInstallerMutation = api.bridgeManagement.generateInstaller.useMutation({
    onSuccess: (data: any) => {
      toast.success("Installer generated successfully!");
      console.log('Generated installer:', data.installer);
      setSetupStep(3);
    },
    onError: (error: any) => {
      toast.error(`Failed to generate installer: ${error.message}`);
    }
  });

  const remoteBridgeActionMutation = api.bridgeManagement.remoteBridgeAction.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.action} command sent to bridge successfully`);
      refetch();
    },
    onError: (error: any) => {
      toast.error(`Bridge action failed: ${error.message}`);
    }
  });

  // Auto-refresh effect
  useEffect(() => {
    if (autoRefresh && bridgeDeployment?.deployment) {
      const interval = setInterval(() => {
        refetch();
      }, 10000);
      return () => clearInterval(interval);
    }
    return () => {}; // Return empty cleanup function for other code paths
  }, [autoRefresh, bridgeDeployment, refetch]);

  const handleCreateDeployment = () => {
    createDeploymentMutation.mutate({ gymId, platform: 'windows' });
  };

  const handleGenerateInstaller = () => {
    setIsGenerating(true);
    generateInstallerMutation.mutate(
      { gymId, format: 'powershell', platform: 'windows' },
      {
        onSettled: () => setIsGenerating(false)
      }
    );
  };

  const handleBridgeAction = (action: 'restart' | 'update' | 'configure' | 'status') => {
    remoteBridgeActionMutation.mutate({ gymId, action });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'text-green-400 border-green-400';
      case 'pending': return 'text-yellow-400 border-yellow-400';
      case 'offline': return 'text-red-400 border-red-400';
      default: return 'text-gray-400 border-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return <Wifi className="h-4 w-4 text-green-400" />;
      case 'pending': return <Clock className="h-4 w-4 text-yellow-400" />;
      case 'offline': return <WifiOff className="h-4 w-4 text-red-400" />;
      default: return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const formatUptime = (uptime: number) => {
    const seconds = Math.floor(uptime / 1000000000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-2 text-gray-400">Loading bridge information...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Simple Status Header */}
      <div className="text-center space-y-3">
        <div className="flex items-center justify-center gap-3">
          {bridgeDeployment?.deployment && (
            <>
              {getStatusIcon(bridgeDeployment.deployment.status)}
              <h2 className="text-2xl font-bold text-white">
                Bridge is {bridgeDeployment.deployment.status?.toUpperCase()}
              </h2>
            </>
          )}
        </div>
        <p className="text-gray-400">
          {bridgeDeployment?.deployment?.status === 'active' 
            ? "Your gym is connected and ready for member check-ins"
            : "Managing your bridge connection and devices"
          }
        </p>
        
        {bridgeDeployment?.deployment && (
          <div className="flex items-center justify-center gap-4">
            <Badge variant="outline" className={getStatusColor(bridgeDeployment.deployment.status)}>
              {bridgeDeployment.deployment.status?.toUpperCase()}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={autoRefresh ? "text-green-400 border-green-400" : "text-gray-400 border-gray-400"}
            >
              <Activity className="h-4 w-4 mr-1" />
              {autoRefresh ? "Live Updates" : "Updates Paused"}
            </Button>
          </div>
        )}
      </div>

      {/* Priority Actions Based on Status */}
      {bridgeDeployment?.deployment?.status === 'active' && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <Card className="bg-gray-900 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Quick Actions
              </CardTitle>
              <CardDescription>Most common bridge management tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                onClick={() => handleBridgeAction('status')}
                disabled={remoteBridgeActionMutation.isPending}
                variant="outline"
                className="w-full justify-start"
              >
                <Activity className="h-4 w-4 mr-2" />
                Check Bridge Status
              </Button>
              
              <Button
                onClick={() => handleBridgeAction('restart')}
                disabled={remoteBridgeActionMutation.isPending}
                variant="outline"
                className="w-full justify-start"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Restart Bridge Service
              </Button>
              
              <Button
                onClick={handleGenerateInstaller}
                disabled={isGenerating}
                variant="outline"
                className="w-full justify-start"
              >
                <Download className="h-4 w-4 mr-2" />
                Generate New Installer
              </Button>
            </CardContent>
          </Card>
          
          {/* Current Status */}
          <Card className="bg-gray-900 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Monitor className="h-5 w-5" />
                Current Status
              </CardTitle>
              <CardDescription>Real-time bridge information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-400">Status</div>
                  <Badge variant="outline" className={getStatusColor(bridgeDeployment.deployment.status)}>
                    {bridgeDeployment.deployment.status?.toUpperCase()}
                  </Badge>
                </div>
                
                <div>
                  <div className="text-sm text-gray-400">Last Seen</div>
                  <div className="text-sm text-white">
                    {bridgeDeployment.deployment.lastHeartbeat 
                      ? new Date(bridgeDeployment.deployment.lastHeartbeat).toLocaleTimeString()
                      : "Never"
                    }
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-400">Device ID</div>
                  <div className="flex items-center gap-2">
                    <code className="text-xs text-gray-300 font-mono bg-gray-800 px-2 py-1 rounded">
                      {bridgeDeployment.deployment.deviceId?.slice(-8)}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(bridgeDeployment.deployment?.deviceId || "", "Device ID")}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-400">Pair Code</div>
                  <div className="flex items-center gap-2">
                    <code className="text-xs text-blue-400 font-mono bg-gray-800 px-2 py-1 rounded">
                      {bridgeDeployment.deployment.pairCode}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(bridgeDeployment.deployment?.pairCode || "", "Pair Code")}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Advanced Options - Expandable */}
      <Tabs defaultValue="devices" className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-gray-800">
          <TabsTrigger value="devices">Connected Devices</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="advanced">Advanced</TabsTrigger>
        </TabsList>

        {/* Connected Devices Tab */}
        <TabsContent value="devices" className="space-y-6">
          {bridgeDeployment?.deployment ? (
            <>
              {/* Connected Devices */}
              {bridgeDeployment.deployment.devices && bridgeDeployment.deployment.devices.length > 0 ? (
                <Card className="bg-gray-900 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Monitor className="h-5 w-5" />
                      Connected Devices ({bridgeDeployment.deployment.devices.length})
                    </CardTitle>
                    <CardDescription>
                      Biometric devices discovered and connected by your bridge
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {bridgeDeployment.deployment.devices.map((device: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gray-800 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                              <Monitor className="h-5 w-5" />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-white">{device.deviceType}</div>
                              <div className="text-xs text-gray-400">{device.ipAddress}:{device.port}</div>
                            </div>
                          </div>
                          <Badge variant="outline" className={device.status === 'CONNECTED' ? 'text-green-400 border-green-400' : 'text-red-400 border-red-400'}>
                            {device.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-gray-900 border-gray-700 border-dashed">
                  <CardContent className="p-8 text-center">
                    <Monitor className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-medium text-white mb-3">✨ No Devices Detected</h3>
                    <p className="text-gray-400 mb-6 max-w-md mx-auto">
                      Your bridge is active but hasn't discovered any biometric devices on your network yet.
                    </p>
                    
                    <div className="bg-blue-900/20 rounded-lg p-4 border border-blue-500/20 mb-4">
                      <h4 className="font-medium text-blue-300 mb-2">💫 This is completely normal!</h4>
                      <p className="text-sm text-blue-200">
                        Your gym can operate perfectly with QR codes, web check-ins, and manual staff check-ins.
                        Biometric devices will appear here automatically when connected.
                      </p>
                    </div>
                    
                    <div className="text-sm text-gray-500 space-y-2">
                      <div className="font-medium text-gray-300 mb-2">Your members can check in using:</div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                          <span>QR codes on mobile app</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                          <span>Web portal access</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                          <span>Manual staff check-ins</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <div className="text-center py-8">
              <Monitor className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No Bridge Deployed</h3>
              <p className="text-gray-400">Set up your bridge first to see connected devices</p>
            </div>
          )}
        </TabsContent>

        {/* Installation Tab */}
        <TabsContent value="installation" className="space-y-6">
          <Card className="bg-gray-900 border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <Download className="h-5 w-5" />
                Installation
              </CardTitle>
              <CardDescription>
                Generate installation commands for your bridge
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {bridgeDeployment?.deployment ? (
                <div className="space-y-4">
                  <Button
                    onClick={handleGenerateInstaller}
                    disabled={isGenerating}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Generate PowerShell Installer
                      </>
                    )}
                  </Button>

                  {generateInstallerMutation.data && (
                    <div className="space-y-4">
                      <Card className="bg-gray-950 border-gray-700">
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm">Installation Command</CardTitle>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(generateInstallerMutation.data.installer.command, "Installation command")}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4">
                          <pre className="text-sm text-green-400 overflow-x-auto whitespace-pre-wrap">
                            {generateInstallerMutation.data.installer.command}
                          </pre>
                        </CardContent>
                      </Card>

                      <Alert className="border-blue-500/20 bg-blue-500/10">
                        <Terminal className="h-4 w-4" />
                        <AlertDescription>
                          <div className="space-y-2">
                            <p className="font-medium">Installation Instructions:</p>
                            <ol className="list-decimal list-inside space-y-1 text-sm">
                              <li>Copy the command above</li>
                              <li>Open PowerShell as Administrator on the gym computer</li>
                              <li>Paste and execute the command</li>
                              <li>The bridge will automatically start and connect</li>
                            </ol>
                          </div>
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}
                </div>
              ) : (
                <Alert className="border-yellow-500/20 bg-yellow-500/10">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Create a bridge deployment first to generate installation commands.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          {bridgeAnalytics ? (
            <div className="grid gap-6">
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Bridge Analytics</CardTitle>
                  <CardDescription>Performance metrics for the last hour</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-white">{bridgeAnalytics.analytics.totalEvents}</div>
                      <div className="text-sm text-gray-400">Total Events</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-400">{bridgeAnalytics.analytics.successfulEvents}</div>
                      <div className="text-sm text-gray-400">Successful</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-400">{bridgeAnalytics.analytics.uniqueUsers}</div>
                      <div className="text-sm text-gray-400">Unique Users</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-400">{bridgeAnalytics.analytics.successRate.toFixed(1)}%</div>
                      <div className="text-sm text-gray-400">Success Rate</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {bridgeAnalytics.recentEvents.length > 0 && (
                <Card className="bg-gray-900 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">Recent Events</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {bridgeAnalytics.recentEvents.map((event: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-800 rounded">
                          <div className="flex items-center gap-2">
                            <Activity className="h-4 w-4 text-blue-400" />
                            <span className="text-sm text-white">{event.type}</span>
                          </div>
                          <div className="text-xs text-gray-400">
                            {new Date(event.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Alert className="border-yellow-500/20 bg-yellow-500/10">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Analytics are available once the bridge is active and processing events.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        {/* Advanced Tab */}
        <TabsContent value="advanced" className="space-y-6">
          {bridgeDeployment?.deployment ? (
            <div className="space-y-4">
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Remote Bridge Management</CardTitle>
                  <CardDescription>
                    Send commands to your bridge remotely
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Button
                      onClick={() => handleBridgeAction('restart')}
                      disabled={remoteBridgeActionMutation.isPending}
                      variant="outline"
                      className="flex flex-col items-center gap-2 h-auto py-4"
                    >
                      <RefreshCw className="h-5 w-5" />
                      <span>Restart</span>
                    </Button>

                    <Button
                      onClick={() => handleBridgeAction('update')}
                      disabled={remoteBridgeActionMutation.isPending}
                      variant="outline"
                      className="flex flex-col items-center gap-2 h-auto py-4"
                    >
                      <Download className="h-5 w-5" />
                      <span>Update</span>
                    </Button>

                    <Button
                      onClick={() => handleBridgeAction('configure')}
                      disabled={remoteBridgeActionMutation.isPending}
                      variant="outline"
                      className="flex flex-col items-center gap-2 h-auto py-4"
                    >
                      <Settings className="h-5 w-5" />
                      <span>Configure</span>
                    </Button>

                    <Button
                      onClick={() => handleBridgeAction('status')}
                      disabled={remoteBridgeActionMutation.isPending}
                      variant="outline"
                      className="flex flex-col items-center gap-2 h-auto py-4"
                    >
                      <Activity className="h-5 w-5" />
                      <span>Status</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* System Information */}
              {bridgeDeployment.deployment.systemInfo && typeof bridgeDeployment.deployment.systemInfo === 'object' && (
                <Card className="bg-gray-900 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">System Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="flex items-center gap-2">
                        <Cpu className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="text-sm text-white">
                            {(bridgeDeployment.deployment.systemInfo as any).cpu || 'N/A'}%
                          </div>
                          <div className="text-xs text-gray-400">CPU Usage</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <HardDrive className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="text-sm text-white">
                            {(bridgeDeployment.deployment.systemInfo as any).memory || 'N/A'}GB
                          </div>
                          <div className="text-xs text-gray-400">Memory</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Monitor className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="text-sm text-white">
                            {(bridgeDeployment.deployment.systemInfo as any).platform || 'N/A'}
                          </div>
                          <div className="text-xs text-gray-400">Platform</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Settings className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="text-sm text-white">{bridgeDeployment.deployment.version}</div>
                          <div className="text-xs text-gray-400">Version</div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Alert className="border-yellow-500/20 bg-yellow-500/10">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Bridge management features are available after deployment.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>
      </Tabs>

      {/* Setup Guide Dialog */}
      <Dialog open={showSetupGuide} onOpenChange={setShowSetupGuide}>
        <DialogContent className="max-w-2xl bg-gray-900 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Bridge Setup Guide</DialogTitle>
            <DialogDescription>
              Step-by-step instructions for setting up your RepSet Bridge
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div className="space-y-2">
              <h4 className="font-medium text-white">Prerequisites</h4>
              <ul className="list-disc list-inside space-y-1 text-gray-300">
                <li>Windows 10/11 computer at your gym location</li>
                <li>Stable internet connection</li>
                <li>Administrator access to the computer</li>
                <li>PowerShell (comes with Windows)</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium text-white">Installation Steps</h4>
              <ol className="list-decimal list-inside space-y-2 text-gray-300">
                <li>Click "Start Bridge Setup" to create a deployment</li>
                <li>Generate the PowerShell installation script</li>
                <li>Copy the generated command</li>
                <li>Open PowerShell as Administrator on your gym computer</li>
                <li>Paste and execute the command</li>
                <li>Wait for the bridge to connect (usually 1-2 minutes)</li>
                <li>Check this dashboard - status should change to "ACTIVE"</li>
              </ol>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium text-white">Need Help?</h4>
              <p className="text-gray-300">
                If you encounter any issues, contact support with your Gym ID and any error messages.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}