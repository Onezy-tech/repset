"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { 
  Monitor, 
  Wifi, 
  WifiOff, 
  Clock, 
  Activity, 
  Settings, 
  Menu,
  RefreshCw,
  Zap,
  Download,
  BarChart3,
  History,
  Fingerprint,
  AlertCircle,
  CheckCircle,
  Copy,
  Eye,
  ChevronRight,
  Smartphone,
  Users,
  QrCode,
  Globe
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/trpc";
import { cn } from "@/lib/utils";

interface MobileBridgeManagementProps {
  gymId: string;
}

export default function MobileBridgeManagement({ gymId }: MobileBridgeManagementProps) {
  const [activeSection, setActiveSection] = useState("overview");
  const [autoRefresh, setAutoRefresh] = useState(true);

  // API queries
  const { data: bridgeDeployment, isLoading, refetch } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId },
    {
      refetchInterval: autoRefresh ? 5000 : false,
      refetchOnWindowFocus: true
    }
  );

  const { data: bridgeAnalytics } = api.bridgeManagement.getBridgeAnalytics.useQuery(
    { gymId, timeRange: '1h' },
    {
      enabled: bridgeDeployment?.deployment?.status === 'active',
      refetchInterval: 30000
    }
  );

  // Mutations
  const createDeploymentMutation = api.bridgeManagement.createBridgeDeployment.useMutation({
    onSuccess: () => {
      toast.success("Bridge deployment created!");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed: ${error.message}`);
    }
  });

  const generateInstallerMutation = api.bridgeManagement.generateInstaller.useMutation({
    onSuccess: () => {
      toast.success("Installer generated!");
    },
    onError: (error) => {
      toast.error(`Failed: ${error.message}`);
    }
  });

  const remoteBridgeActionMutation = api.bridgeManagement.remoteBridgeAction.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.action} command sent`);
      refetch();
    },
    onError: (error) => {
      toast.error(`Action failed: ${error.message}`);
    }
  });

  const deployment = bridgeDeployment?.deployment;
  const isActive = deployment?.status === 'active';
  const isPending = deployment?.status === 'pending';
  const hasIssues = deployment?.status === 'offline' || deployment?.status === 'error';

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'offline': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'error': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return <Wifi className="h-4 w-4" />;
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'offline': return <WifiOff className="h-4 w-4" />;
      case 'error': return <AlertCircle className="h-4 w-4" />;
      default: return <Monitor className="h-4 w-4" />;
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-500 mx-auto" />
          <p className="text-gray-400">Loading bridge...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mobile Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {deployment && getStatusIcon(deployment.status)}
          <div>
            <h1 className="text-xl font-bold text-white">Bridge</h1>
            {deployment && (
              <Badge className={cn("text-xs", getStatusColor(deployment.status))}>
                {deployment.status?.toUpperCase()}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          </Button>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm">
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent className="bg-gray-900 border-gray-700">
              <SheetHeader>
                <SheetTitle className="text-white">Bridge Menu</SheetTitle>
              </SheetHeader>
              <div className="space-y-3 mt-6">
                <Button
                  variant={activeSection === "overview" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveSection("overview")}
                >
                  <Monitor className="h-4 w-4 mr-2" />
                  Overview
                </Button>
                <Button
                  variant={activeSection === "devices" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveSection("devices")}
                >
                  <Fingerprint className="h-4 w-4 mr-2" />
                  Devices
                </Button>
                <Button
                  variant={activeSection === "analytics" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveSection("analytics")}
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Analytics
                </Button>
                <Button
                  variant={activeSection === "settings" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveSection("settings")}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Quick Status Cards */}
      {deployment && (
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-gray-900/50 border-gray-700">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400">Status</p>
                  <p className="text-sm font-semibold text-white capitalize">
                    {deployment.status}
                  </p>
                </div>
                {getStatusIcon(deployment.status)}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-gray-700">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400">Devices</p>
                  <p className="text-sm font-semibold text-white">
                    {deployment.devices?.length || 0}
                  </p>
                </div>
                <Monitor className="h-4 w-4 text-blue-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content Based on Active Section */}
      {activeSection === "overview" && (
        <div className="space-y-4">
          {!deployment ? (
            <Card className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 border-blue-500/30">
              <CardHeader className="text-center pb-3">
                <CardTitle className="text-lg text-white flex items-center justify-center gap-2">
                  <Zap className="h-5 w-5 text-blue-400" />
                  Set Up Bridge
                </CardTitle>
                <CardDescription className="text-sm text-gray-300">
                  Connect your gym devices to RepSet
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="space-y-2">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center mx-auto">
                      <Wifi className="h-5 w-5" />
                    </div>
                    <p className="text-xs text-gray-400">Secure</p>
                  </div>
                  <div className="space-y-2">
                    <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center mx-auto">
                      <Fingerprint className="h-5 w-5" />
                    </div>
                    <p className="text-xs text-gray-400">Auto-detect</p>
                  </div>
                  <div className="space-y-2">
                    <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center mx-auto">
                      <Users className="h-5 w-5" />
                    </div>
                    <p className="text-xs text-gray-400">Check-ins</p>
                  </div>
                </div>

                <Button
                  onClick={() => createDeploymentMutation.mutate({ gymId })}
                  disabled={createDeploymentMutation.isPending}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {createDeploymentMutation.isPending ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4 mr-2" />
                      Start Setup
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Bridge Info */}
              <Card className="bg-gray-900/50 border-gray-700">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-sm">Bridge Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-gray-400">Device ID</p>
                      <div className="flex items-center gap-1">
                        <code className="text-green-400 bg-gray-800 px-1 rounded text-xs">
                          {deployment.deviceId?.slice(-8)}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => copyToClipboard(deployment.deviceId || "", "Device ID")}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-400">Pair Code</p>
                      <div className="flex items-center gap-1">
                        <code className="text-blue-400 bg-gray-800 px-1 rounded text-xs">
                          {deployment.pairCode}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => copyToClipboard(deployment.pairCode || "", "Pair Code")}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs">
                    <p className="text-gray-400">Last Heartbeat</p>
                    <p className="text-white">
                      {deployment.lastHeartbeat 
                        ? new Date(deployment.lastHeartbeat).toLocaleTimeString()
                        : "Never"
                      }
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card className="bg-gray-900/50 border-gray-700">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-sm">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => remoteBridgeActionMutation.mutate({ gymId, action: 'status' })}
                    disabled={remoteBridgeActionMutation.isPending}
                  >
                    <Activity className="h-4 w-4 mr-2" />
                    Check Status
                  </Button>

                  {isActive && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => remoteBridgeActionMutation.mutate({ gymId, action: 'restart' })}
                      disabled={remoteBridgeActionMutation.isPending}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Restart Bridge
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => generateInstallerMutation.mutate({ gymId, format: 'powershell' })}
                    disabled={generateInstallerMutation.isPending}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    New Installer
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {activeSection === "devices" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Devices</h3>
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-1" />
              Scan
            </Button>
          </div>

          {deployment?.devices && deployment.devices.length > 0 ? (
            <div className="space-y-3">
              {deployment.devices.map((device: any, index: number) => (
                <Card key={index} className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                          <Fingerprint className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-white">
                            {device.deviceType || "Unknown"}
                          </h4>
                          <p className="text-xs text-gray-400">
                            {device.ipAddress}:{device.port}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge 
                          className={cn(
                            "text-xs",
                            device.status === 'CONNECTED' 
                              ? 'bg-green-500/20 text-green-400 border-green-500/30'
                              : 'bg-red-500/20 text-red-400 border-red-500/30'
                          )}
                        >
                          {device.status}
                        </Badge>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                          <Eye className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-gray-900/50 border-gray-700 border-dashed">
              <CardContent className="p-6 text-center">
                <div className="space-y-3">
                  <div className="w-12 h-12 bg-gray-700 rounded-full flex items-center justify-center mx-auto">
                    <Fingerprint className="h-6 w-6 text-gray-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium text-white">No Devices</h3>
                    <p className="text-xs text-gray-400">
                      Your gym works with QR codes and web check-ins
                    </p>
                  </div>

                  <div className="bg-blue-900/20 rounded-lg p-3 border border-blue-500/20">
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="flex flex-col items-center gap-1 text-blue-200">
                        <QrCode className="h-4 w-4" />
                        <span>QR Codes</span>
                      </div>
                      <div className="flex flex-col items-center gap-1 text-blue-200">
                        <Globe className="h-4 w-4" />
                        <span>Web Portal</span>
                      </div>
                      <div className="flex flex-col items-center gap-1 text-blue-200">
                        <Users className="h-4 w-4" />
                        <span>Staff</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeSection === "analytics" && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Analytics</h3>

          {bridgeAnalytics ? (
            <div className="space-y-4">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <Card className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-3 text-center">
                    <div className="text-lg font-bold text-white">
                      {bridgeAnalytics.analytics.totalEvents}
                    </div>
                    <div className="text-xs text-gray-400">Total Events</div>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-3 text-center">
                    <div className="text-lg font-bold text-green-400">
                      {bridgeAnalytics.analytics.successfulEvents}
                    </div>
                    <div className="text-xs text-gray-400">Successful</div>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-3 text-center">
                    <div className="text-lg font-bold text-blue-400">
                      {bridgeAnalytics.analytics.uniqueUsers}
                    </div>
                    <div className="text-xs text-gray-400">Unique Users</div>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-3 text-center">
                    <div className="text-lg font-bold text-purple-400">
                      {bridgeAnalytics.analytics.successRate.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-400">Success Rate</div>
                  </CardContent>
                </Card>
              </div>

              {/* Recent Events */}
              {bridgeAnalytics.recentEvents.length > 0 && (
                <Card className="bg-gray-900/50 border-gray-700">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-sm">Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {bridgeAnalytics.recentEvents.slice(0, 5).map((event: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-800/50 rounded">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-2 h-2 rounded-full",
                            event.status === 'SUCCESS' ? 'bg-green-400' : 'bg-red-400'
                          )} />
                          <div>
                            <div className="text-xs font-medium text-white">{event.type}</div>
                            {event.userId && (
                              <div className="text-xs text-gray-400">User: {event.userId}</div>
                            )}
                          </div>
                        </div>
                        <div className="text-xs text-gray-400">
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card className="bg-gray-900/50 border-gray-700">
              <CardContent className="p-6 text-center">
                <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-sm font-medium text-white mb-1">No Analytics</h3>
                <p className="text-xs text-gray-400">
                  Data will appear once your bridge is active
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeSection === "settings" && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Settings</h3>

          <Card className="bg-gray-900/50 border-gray-700">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-sm">Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white">Auto-refresh</p>
                  <p className="text-xs text-gray-400">Update status automatically</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={autoRefresh ? "text-green-400 border-green-400" : ""}
                >
                  {autoRefresh ? "On" : "Off"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {deployment && (
            <Card className="bg-gray-900/50 border-gray-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm">Bridge Config</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-gray-400 mb-1">Platform</p>
                  <p className="text-sm text-white capitalize">{deployment.platform || "Windows"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-1">Version</p>
                  <p className="text-sm text-white">{deployment.version || "1.0.0"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-1">Created</p>
                  <p className="text-sm text-white">
                    {new Date(deployment.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="bg-red-900/20 border-red-500/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-red-400 text-sm">Danger Zone</CardTitle>
            </CardHeader>
            <CardContent>
              <Alert className="border-red-500/20 bg-red-500/10 mb-3">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  These actions cannot be undone
                </AlertDescription>
              </Alert>
              <div className="space-y-2">
                <Button variant="destructive" size="sm" className="w-full">
                  Reset Bridge
                </Button>
                <Button variant="destructive" size="sm" className="w-full">
                  Delete Deployment
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}