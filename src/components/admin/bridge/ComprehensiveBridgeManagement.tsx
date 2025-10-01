"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import {
  Download,
  Monitor,
  RefreshCw,
  AlertCircle,
  Copy,
  Activity,
  Wifi,
  WifiOff,
  Clock,
  Cpu,
  Settings,
  Terminal,
  Zap,
  Shield,
  Users,
  BarChart3,
  History,
  RotateCcw,
  Eye,
  Search,
  Fingerprint,
  QrCode,
  Globe,
  Database,
  Network,
  Trash2,
  X,
} from "lucide-react";

import { toast } from "sonner";
import { api } from "@/trpc";
import { cn } from "@/lib/utils";

interface ComprehensiveBridgeManagementProps {
  gymId: string;
}

// Types for better type safety
interface BridgeDevice {
  id: string;
  deviceType: string;
  ipAddress: string;
  port: number;
  status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
  lastSeen: Date;
  model?: string;
  firmware?: string;
  capabilities?: string[];
}

interface BridgeEvent {
  id: string;
  type: string;
  timestamp: Date;
  userId?: string;
  deviceId?: string;
  status: 'SUCCESS' | 'FAILED';
  details?: any;
}

interface SystemMetrics {
  cpu: number;
  memory: number;
  disk: number;
  network: number;
  uptime: number;
  temperature?: number;
}

export default function ComprehensiveBridgeManagement({ gymId }: ComprehensiveBridgeManagementProps) {
  // State management
  const [activeTab, setActiveTab] = useState("overview");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<BridgeDevice | null>(null);
  const [showDeviceDialog, setShowDeviceDialog] = useState(false);
  const [showInstallDialog, setShowInstallDialog] = useState(false);
  const [showLogsDialog, setShowLogsDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [timeRange, setTimeRange] = useState<"1h" | "24h" | "7d" | "30d">("1h");
  const [eventFilter, setEventFilter] = useState("all");

  // API queries with real-time updates
  const { data: bridgeDeployment, isLoading, refetch } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId },
    {
      refetchInterval: autoRefresh ? 5000 : false,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true
    }
  );

  const { data: bridgeAnalytics } = api.bridgeManagement.getBridgeAnalytics.useQuery(
    { gymId, timeRange },
    {
      enabled: bridgeDeployment?.deployment?.status === 'active',
      refetchInterval: autoRefresh ? 30000 : false
    }
  );

  const { data: installationLogs } = api.bridgeManagement.getInstallationCommandStatus.useQuery(
    { gymId },
    {
      refetchInterval: 10000
    }
  );

  // Mutations
  const createDeploymentMutation = api.bridgeManagement.createBridgeDeployment.useMutation({
    onSuccess: () => {
      toast.success("Bridge deployment created successfully!");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to create bridge deployment: ${error.message}`);
    }
  });

  const generateInstallerMutation = api.bridgeManagement.generateInstaller.useMutation({
    onSuccess: () => {
      toast.success("Installer generated successfully!");
      setShowInstallDialog(true);
    },
    onError: (error) => {
      toast.error(`Failed to generate installer: ${error.message}`);
    }
  });

  const remoteBridgeActionMutation = api.bridgeManagement.remoteBridgeAction.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.action} command sent successfully`);
      refetch();
    },
    onError: (error) => {
      toast.error(`Bridge action failed: ${error.message}`);
    }
  });

  // Helper functions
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
    toast.success(`${label} copied to clipboard`);
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const formatBytes = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  // Auto-refresh effect
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        refetch();
      }, 5000);
      return () => clearInterval(interval);
    }
    return () => {}; // Return empty cleanup function for the else case
  }, [autoRefresh, refetch]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center space-y-4">
          <RefreshCw className="h-12 w-12 animate-spin text-blue-500 mx-auto" />
          <div className="space-y-2">
            <h3 className="text-lg font-medium text-white">Loading Bridge Management</h3>
            <p className="text-gray-400">Fetching bridge status and configuration...</p>
          </div>
        </div>
      </div>
    );
  }

  const deployment = bridgeDeployment?.deployment;
  const isActive = deployment?.status === 'active';
  const isPending = deployment?.status === 'pending';
  const hasIssues = deployment?.status === 'offline' || deployment?.status === 'error';

  return (
    <div className="space-y-6">
      {/* Header with Status and Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            {deployment && getStatusIcon(deployment.status)}
            <h1 className="text-2xl font-bold text-white">
              Bridge Management
            </h1>
            {deployment && (
              <Badge className={cn("font-medium", getStatusColor(deployment.status))}>
                {deployment.status?.toUpperCase()}
              </Badge>
            )}
          </div>
          <p className="text-gray-400">
            {isActive 
              ? "Your gym is connected and operational" 
              : isPending 
              ? "Bridge is being set up" 
              : hasIssues 
              ? "Bridge needs attention" 
              : "Set up your bridge to connect gym devices"
            }
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={cn(
              "transition-colors",
              autoRefresh 
                ? "text-green-400 border-green-400 hover:bg-green-400/10" 
                : "text-gray-400 border-gray-600 hover:bg-gray-600/10"
            )}
          >
            <Activity className="h-4 w-4 mr-2" />
            {autoRefresh ? "Live" : "Paused"}
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={cn("h-4 w-4 mr-2", isLoading && "animate-spin")} />
            Refresh
          </Button>

          {deployment && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              <Settings className="h-4 w-4 mr-2" />
              {showAdvanced ? "Simple" : "Advanced"}
            </Button>
          )}
        </div>
      </div>

      {/* Quick Status Cards */}
      {deployment && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gray-900/50 border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Status</p>
                  <p className="text-lg font-semibold text-white capitalize">
                    {deployment.status}
                  </p>
                </div>
                {getStatusIcon(deployment.status)}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Connected Devices</p>
                  <p className="text-lg font-semibold text-white">
                    {deployment.devices?.length || 0}
                  </p>
                </div>
                <Monitor className="h-5 w-5 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Last Heartbeat</p>
                  <p className="text-lg font-semibold text-white">
                    {deployment.lastHeartbeat 
                      ? new Date(deployment.lastHeartbeat).toLocaleTimeString()
                      : "Never"
                    }
                  </p>
                </div>
                <Activity className="h-5 w-5 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Version</p>
                  <p className="text-lg font-semibold text-white">
                    {deployment.version || "1.0.0"}
                  </p>
                </div>
                <Database className="h-5 w-5 text-purple-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-6 bg-gray-800/50">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Monitor className="h-4 w-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="devices" className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4" />
            <span className="hidden sm:inline">Devices</span>
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Analytics</span>
          </TabsTrigger>
          <TabsTrigger value="events" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">Events</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Settings</span>
          </TabsTrigger>
          <TabsTrigger value="install" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Install</span>
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {!deployment ? (
            <Card className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 border-blue-500/30">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl text-white flex items-center justify-center gap-3">
                  <Zap className="h-8 w-8 text-blue-400" />
                  Set Up Your RepSet Bridge
                </CardTitle>
                <CardDescription className="text-lg text-gray-300">
                  Connect your gym's devices to enable automated member check-ins
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto">
                      <Shield className="h-8 w-8" />
                    </div>
                    <h3 className="font-semibold text-white">Secure Connection</h3>
                    <p className="text-sm text-gray-400">
                      Encrypted communication between your devices and RepSet platform
                    </p>
                  </div>
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto">
                      <Fingerprint className="h-8 w-8" />
                    </div>
                    <h3 className="font-semibold text-white">Device Discovery</h3>
                    <p className="text-sm text-gray-400">
                      Automatically finds and connects biometric devices on your network
                    </p>
                  </div>
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto">
                      <Users className="h-8 w-8" />
                    </div>
                    <h3 className="font-semibold text-white">Member Check-ins</h3>
                    <p className="text-sm text-gray-400">
                      Enable QR codes, biometric, and web portal access for members
                    </p>
                  </div>
                </div>

                <div className="text-center space-y-4">
                  <Button
                    onClick={() => createDeploymentMutation.mutate({ gymId })}
                    disabled={createDeploymentMutation.isPending}
                    size="lg"
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {createDeploymentMutation.isPending ? (
                      <>
                        <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Zap className="h-5 w-5 mr-2" />
                        Start Bridge Setup
                      </>
                    )}
                  </Button>
                  <p className="text-sm text-gray-400">
                    Takes about 5 minutes • Works with or without biometric devices
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6">
              {/* Bridge Status Overview */}
              <Card className="bg-gray-900/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Monitor className="h-5 w-5" />
                    Bridge Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm text-gray-400">Device ID</Label>
                      <div className="flex items-center gap-2">
                        <code className="text-sm bg-gray-800 px-2 py-1 rounded font-mono text-green-400">
                          {deployment.deviceId?.slice(-12)}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(deployment.deviceId || "", "Device ID")}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm text-gray-400">Pair Code</Label>
                      <div className="flex items-center gap-2">
                        <code className="text-sm bg-gray-800 px-2 py-1 rounded font-mono text-blue-400">
                          {deployment.pairCode}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(deployment.pairCode || "", "Pair Code")}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm text-gray-400">Platform</Label>
                      <div className="text-sm text-white capitalize">
                        {deployment.platform || "Windows"}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm text-gray-400">Created</Label>
                      <div className="text-sm text-white">
                        {new Date(deployment.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-700">
                    <Button
                      variant="outline"
                      size="sm"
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
                        onClick={() => remoteBridgeActionMutation.mutate({ gymId, action: 'restart' })}
                        disabled={remoteBridgeActionMutation.isPending}
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Restart
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => generateInstallerMutation.mutate({ gymId, format: 'powershell' })}
                      disabled={generateInstallerMutation.isPending}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      New Installer
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowLogsDialog(true)}
                    >
                      <History className="h-4 w-4 mr-2" />
                      View Logs
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* System Metrics (if available) */}
              {deployment.systemInfo && typeof deployment.systemInfo === 'object' && (
                <Card className="bg-gray-900/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-white">
                      <Cpu className="h-5 w-5" />
                      System Metrics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm text-gray-400">CPU Usage</Label>
                          <span className="text-sm text-white">
                            {(deployment.systemInfo as any).cpu || 0}%
                          </span>
                        </div>
                        <Progress 
                          value={(deployment.systemInfo as any).cpu || 0} 
                          className="h-2"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm text-gray-400">Memory</Label>
                          <span className="text-sm text-white">
                            {(deployment.systemInfo as any).memory || 0}%
                          </span>
                        </div>
                        <Progress 
                          value={(deployment.systemInfo as any).memory || 0} 
                          className="h-2"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm text-gray-400">Disk Usage</Label>
                        <span className="text-sm text-white">
                          {formatBytes((deployment.systemInfo as any).disk || 0)}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm text-gray-400">Uptime</Label>
                        <span className="text-sm text-white">
                          {formatUptime((deployment.systemInfo as any).uptime || 0)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Devices Tab */}
        <TabsContent value="devices" className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Connected Devices</h3>
              <p className="text-sm text-gray-400">
                Biometric and access control devices discovered by your bridge
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search devices..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Button variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Scan
              </Button>
            </div>
          </div>

          {deployment?.devices && deployment.devices.length > 0 ? (
            <div className="grid gap-4">
              {deployment.devices
                .filter((device: any) => 
                  !searchTerm || 
                  device.deviceType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  device.ipAddress?.includes(searchTerm)
                )
                .map((device: any, index: number) => (
                <Card key={index} className="bg-gray-900/50 border-gray-700 hover:border-gray-600 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                          <Fingerprint className="h-6 w-6" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-medium text-white">
                            {device.deviceType || "Unknown Device"}
                          </h4>
                          <div className="flex items-center gap-4 text-sm text-gray-400">
                            <span className="flex items-center gap-1">
                              <Network className="h-3 w-3" />
                              {device.ipAddress}:{device.port}
                            </span>
                            {device.model && (
                              <span>Model: {device.model}</span>
                            )}
                            {device.lastSeen && (
                              <span>
                                Last seen: {new Date(device.lastSeen).toLocaleTimeString()}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge 
                          className={cn(
                            device.status === 'CONNECTED' 
                              ? 'bg-green-500/20 text-green-400 border-green-500/30'
                              : 'bg-red-500/20 text-red-400 border-red-500/30'
                          )}
                        >
                          {device.status}
                        </Badge>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedDevice(device);
                            setShowDeviceDialog(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {device.capabilities && device.capabilities.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-700">
                        <div className="flex flex-wrap gap-2">
                          {device.capabilities.map((capability: string, capIndex: number) => (
                            <Badge key={capIndex} variant="outline" className="text-xs">
                              {capability}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-gray-900/50 border-gray-700 border-dashed">
              <CardContent className="p-12 text-center">
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto">
                    <Fingerprint className="h-8 w-8 text-gray-400" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-medium text-white">No Devices Detected</h3>
                    <p className="text-gray-400 max-w-md mx-auto">
                      Your bridge is active but hasn't discovered any biometric devices yet. 
                      This is completely normal - your gym can operate with QR codes and web check-ins.
                    </p>
                  </div>

                  <div className="bg-blue-900/20 rounded-lg p-4 border border-blue-500/20 max-w-lg mx-auto">
                    <h4 className="font-medium text-blue-300 mb-2">Available Check-in Methods</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      <div className="flex items-center gap-2 text-blue-200">
                        <QrCode className="h-4 w-4" />
                        QR Codes
                      </div>
                      <div className="flex items-center gap-2 text-blue-200">
                        <Globe className="h-4 w-4" />
                        Web Portal
                      </div>
                      <div className="flex items-center gap-2 text-blue-200">
                        <Users className="h-4 w-4" />
                        Staff Check-in
                      </div>
                    </div>
                  </div>

                  <Button variant="outline" onClick={() => refetch()}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Scan for Devices
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Bridge Analytics</h3>
              <p className="text-sm text-gray-400">
                Performance metrics and usage statistics
              </p>
            </div>
            
            <Select value={timeRange} onValueChange={(value) => setTimeRange(value as "1h" | "24h" | "7d" | "30d")}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1h">Last Hour</SelectItem>
                <SelectItem value="24h">Last 24h</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {bridgeAnalytics ? (
            <div className="grid gap-6">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-white mb-1">
                      {bridgeAnalytics.analytics.totalEvents}
                    </div>
                    <div className="text-sm text-gray-400">Total Events</div>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-green-400 mb-1">
                      {bridgeAnalytics.analytics.successfulEvents}
                    </div>
                    <div className="text-sm text-gray-400">Successful</div>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-blue-400 mb-1">
                      {bridgeAnalytics.analytics.uniqueUsers}
                    </div>
                    <div className="text-sm text-gray-400">Unique Users</div>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900/50 border-gray-700">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-purple-400 mb-1">
                      {bridgeAnalytics.analytics.successRate.toFixed(1)}%
                    </div>
                    <div className="text-sm text-gray-400">Success Rate</div>
                  </CardContent>
                </Card>
              </div>

              {/* Recent Events */}
              {bridgeAnalytics.recentEvents.length > 0 && (
                <Card className="bg-gray-900/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-white">
                      <History className="h-5 w-5" />
                      Recent Activity
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {bridgeAnalytics.recentEvents.map((event: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-2 h-2 rounded-full",
                              event.status === 'SUCCESS' ? 'bg-green-400' : 'bg-red-400'
                            )} />
                            <div>
                              <div className="text-sm font-medium text-white">{event.type}</div>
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
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <Card className="bg-gray-900/50 border-gray-700">
              <CardContent className="p-12 text-center">
                <BarChart3 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-white mb-2">No Analytics Data</h3>
                <p className="text-gray-400">
                  Analytics will appear once your bridge is active and processing events.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Events Tab */}
        <TabsContent value="events" className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Event Log</h3>
              <p className="text-sm text-gray-400">
                Real-time log of bridge events and member check-ins
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Select value={eventFilter} onValueChange={setEventFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Events</SelectItem>
                  <SelectItem value="success">Success Only</SelectItem>
                  <SelectItem value="failed">Failed Only</SelectItem>
                  <SelectItem value="checkin">Check-ins</SelectItem>
                </SelectContent>
              </Select>
              
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

          <Card className="bg-gray-900/50 border-gray-700">
            <CardContent className="p-0">
              <div className="max-h-96 overflow-y-auto">
                {bridgeAnalytics?.recentEvents && bridgeAnalytics.recentEvents.length > 0 ? (
                  <div className="divide-y divide-gray-700">
                    {bridgeAnalytics.recentEvents
                      .filter((event: any) => {
                        if (eventFilter === 'all') return true;
                        if (eventFilter === 'success') return event.status === 'SUCCESS';
                        if (eventFilter === 'failed') return event.status === 'FAILED';
                        if (eventFilter === 'checkin') return event.type.includes('checkin');
                        return true;
                      })
                      .map((event: any, index: number) => (
                      <div key={index} className="p-4 hover:bg-gray-800/30 transition-colors">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            <div className={cn(
                              "w-2 h-2 rounded-full mt-2",
                              event.status === 'SUCCESS' ? 'bg-green-400' : 'bg-red-400'
                            )} />
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-white">{event.type}</span>
                                <Badge 
                                  variant="outline" 
                                  className={cn(
                                    "text-xs",
                                    event.status === 'SUCCESS' 
                                      ? 'text-green-400 border-green-400' 
                                      : 'text-red-400 border-red-400'
                                  )}
                                >
                                  {event.status}
                                </Badge>
                              </div>
                              {event.userId && (
                                <div className="text-xs text-gray-400">User: {event.userId}</div>
                              )}
                              {event.deviceId && (
                                <div className="text-xs text-gray-400">Device: {event.deviceId}</div>
                              )}
                              {event.details && (
                                <div className="text-xs text-gray-500 max-w-md">
                                  {JSON.stringify(event.details)}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-xs text-gray-400 whitespace-nowrap">
                            {new Date(event.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-12 text-center">
                    <History className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-medium text-white mb-2">No Events Yet</h3>
                    <p className="text-gray-400">
                      Events will appear here once your bridge starts processing member check-ins.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">Bridge Settings</h3>
            <p className="text-sm text-gray-400">
              Configure your bridge behavior and preferences
            </p>
          </div>

          <div className="grid gap-6">
            <Card className="bg-gray-900/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">General Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-sm font-medium text-white">Auto-refresh Dashboard</Label>
                    <p className="text-xs text-gray-400">
                      Automatically update bridge status and metrics
                    </p>
                  </div>
                  <Switch
                    checked={autoRefresh}
                    onCheckedChange={setAutoRefresh}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label className="text-sm font-medium text-white">Advanced Mode</Label>
                    <p className="text-xs text-gray-400">
                      Show additional technical details and options
                    </p>
                  </div>
                  <Switch
                    checked={showAdvanced}
                    onCheckedChange={setShowAdvanced}
                  />
                </div>
              </CardContent>
            </Card>

            {deployment && (
              <Card className="bg-gray-900/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Bridge Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-white">Device ID</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          value={deployment.deviceId || ""}
                          readOnly
                          className="font-mono text-sm"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(deployment.deviceId || "", "Device ID")}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-white">Pair Code</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          value={deployment.pairCode || ""}
                          readOnly
                          className="font-mono text-sm"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(deployment.pairCode || "", "Pair Code")}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-white">Platform</Label>
                    <Select value={deployment.platform || "windows"} disabled>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="windows">Windows</SelectItem>
                        <SelectItem value="linux">Linux</SelectItem>
                        <SelectItem value="macos">macOS</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {showAdvanced && (
                    <div className="space-y-4 pt-4 border-t border-gray-700">
                      <h4 className="font-medium text-white">Advanced Options</h4>
                      
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-white">Configuration JSON</Label>
                        <Textarea
                          value={JSON.stringify(deployment.options || {}, null, 2)}
                          readOnly
                          className="font-mono text-sm h-32"
                        />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Card className="bg-gray-900/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-red-400">Danger Zone</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert className="border-red-500/20 bg-red-500/10">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    These actions cannot be undone. Please proceed with caution.
                  </AlertDescription>
                </Alert>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button variant="destructive" size="sm">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Reset Bridge
                  </Button>
                  
                  <Button variant="destructive" size="sm">
                    <X className="h-4 w-4 mr-2" />
                    Delete Deployment
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Install Tab */}
        <TabsContent value="install" className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">Bridge Installation</h3>
            <p className="text-sm text-gray-400">
              Generate and manage installation commands for your bridge
            </p>
          </div>

          <Card className="bg-gray-900/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Generate Installer</CardTitle>
              <CardDescription>
                Create a new installation command for your gym's computer
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-white">Platform</Label>
                  <Select defaultValue="windows">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="windows">Windows (PowerShell)</SelectItem>
                      <SelectItem value="linux">Linux (Bash)</SelectItem>
                      <SelectItem value="macos">macOS (Bash)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-white">Format</Label>
                  <Select defaultValue="powershell">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="powershell">PowerShell Script</SelectItem>
                      <SelectItem value="batch">Batch File</SelectItem>
                      <SelectItem value="msi">MSI Installer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={() => generateInstallerMutation.mutate({ gymId, format: 'powershell' })}
                disabled={generateInstallerMutation.isPending}
                className="w-full"
              >
                {generateInstallerMutation.isPending ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Generate Installation Command
                  </>
                )}
              </Button>

              {generateInstallerMutation.data && (
                <div className="space-y-4 pt-4 border-t border-gray-700">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-white">Installation Command</Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(
                        generateInstallerMutation.data.installer.command, 
                        "Installation command"
                      )}
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Copy
                    </Button>
                  </div>
                  
                  <div className="bg-gray-950 border border-gray-700 rounded-lg p-4">
                    <pre className="text-sm text-green-400 overflow-x-auto whitespace-pre-wrap">
                      {generateInstallerMutation.data.installer.command}
                    </pre>
                  </div>

                  <Alert className="border-blue-500/20 bg-blue-500/10">
                    <Terminal className="h-4 w-4" />
                    <AlertDescription>
                      <div className="space-y-2">
                        <p className="font-medium">Installation Instructions:</p>
                        <ol className="list-decimal list-inside space-y-1 text-sm">
                          <li>Copy the command above</li>
                          <li>Open PowerShell as Administrator on the gym computer</li>
                          <li>Paste and execute the command</li>
                          <li>The bridge will automatically install and connect</li>
                        </ol>
                      </div>
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Installation History */}
          {installationLogs && installationLogs.commands.length > 0 && (
            <Card className="bg-gray-900/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Installation History</CardTitle>
                <CardDescription>
                  Recent installation attempts and their status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {installationLogs.commands.map((command: any) => (
                    <div key={command.id} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(command.status)}>
                            {command.status}
                          </Badge>
                          <span className="text-sm text-white">
                            {new Date(command.createdAt).toLocaleString()}
                          </span>
                        </div>
                        {command.ipAddress && (
                          <div className="text-xs text-gray-400">
                            From: {command.ipAddress}
                          </div>
                        )}
                      </div>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          // Show command logs
                          console.log(command.logs);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Device Details Dialog */}
      <Dialog open={showDeviceDialog} onOpenChange={setShowDeviceDialog}>
        <DialogContent className="max-w-2xl bg-gray-900 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Device Details</DialogTitle>
            <DialogDescription>
              Detailed information about the selected device
            </DialogDescription>
          </DialogHeader>
          
          {selectedDevice && (
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm text-gray-400">Device Type</Label>
                  <div className="text-sm text-white">{selectedDevice.deviceType}</div>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-sm text-gray-400">Status</Label>
                  <Badge className={cn(
                    selectedDevice.status === 'CONNECTED' 
                      ? 'bg-green-500/20 text-green-400 border-green-500/30'
                      : 'bg-red-500/20 text-red-400 border-red-500/30'
                  )}>
                    {selectedDevice.status}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm text-gray-400">IP Address</Label>
                  <div className="text-sm text-white font-mono">{selectedDevice.ipAddress}</div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm text-gray-400">Port</Label>
                  <div className="text-sm text-white font-mono">{selectedDevice.port}</div>
                </div>

                {selectedDevice.model && (
                  <div className="space-y-2">
                    <Label className="text-sm text-gray-400">Model</Label>
                    <div className="text-sm text-white">{selectedDevice.model}</div>
                  </div>
                )}

                {selectedDevice.firmware && (
                  <div className="space-y-2">
                    <Label className="text-sm text-gray-400">Firmware</Label>
                    <div className="text-sm text-white">{selectedDevice.firmware}</div>
                  </div>
                )}
              </div>

              {selectedDevice.capabilities && selectedDevice.capabilities.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm text-gray-400">Capabilities</Label>
                  <div className="flex flex-wrap gap-2">
                    {selectedDevice.capabilities.map((capability, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {capability}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-700">
                <Button variant="outline" onClick={() => setShowDeviceDialog(false)}>
                  Close
                </Button>
                <Button>
                  <Settings className="h-4 w-4 mr-2" />
                  Configure
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Logs Dialog */}
      <Dialog open={showLogsDialog} onOpenChange={setShowLogsDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] bg-gray-900 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Bridge Logs</DialogTitle>
            <DialogDescription>
              Recent bridge activity and system logs
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>

            <div className="bg-gray-950 border border-gray-700 rounded-lg p-4 max-h-96 overflow-y-auto">
              <div className="space-y-2 font-mono text-sm">
                {installationLogs?.commands.map((command: any) => 
                  command.logs.map((log: any, index: number) => (
                    <div key={`${command.id}-${index}`} className="flex items-start gap-3">
                      <span className="text-gray-500 text-xs whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <span className={cn(
                        "text-xs px-2 py-1 rounded",
                        log.status === 'COMPLETED' ? 'bg-green-500/20 text-green-400' :
                        log.status === 'FAILED' ? 'bg-red-500/20 text-red-400' :
                        'bg-blue-500/20 text-blue-400'
                      )}>
                        {log.step}
                      </span>
                      <span className="text-gray-300 flex-1">{log.message}</span>
                    </div>
                  ))
                )}
                
                {(!installationLogs || installationLogs.commands.length === 0) && (
                  <div className="text-center text-gray-400 py-8">
                    No logs available yet
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}