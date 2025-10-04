"use client";

import { SmallLoader } from "@/components/ui/UnifiedLoader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/trpc/provider";
import { Activity, AlertTriangle, CheckCircle, Copy, Fingerprint, Monitor, Play, Plus, RefreshCw, Server, Trash2, WifiOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import FingerprintManagement from "./FingerprintManagement";

interface BridgeDevice {
  id: string;
  deviceId: string;
  deviceType: string;
  deviceModel?: string;
  ipAddress?: string;
  port?: number;
  status: string;
  lastSeen?: string;
  firmwareVersion?: string;
  capabilities?: any;
}

interface BridgeManagementProps {
  gymId: string;
}

export default function BridgeManagement({ gymId }: BridgeManagementProps) {
  const [pairDialogOpen, setPairDialogOpen] = useState(false);
  const [showFingerprintManagement, setShowFingerprintManagement] = useState(false);
  const [statusChecking, setStatusChecking] = useState(false);

  // tRPC hooks for bridge deployment management
  const {
    data: bridgeDeploymentData,
    isLoading: deploymentLoading,
    refetch: refetchDeployment
  } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      refetchInterval: 30000, // Refetch every 30 seconds
    }
  );

  // tRPC hooks for pair code management
  const {
    data: pairCodeData,
    isLoading: pairCodeLoading,
    refetch: refetchPairCode,
    isRefetching: pairCodeRefetching
  } = api.gym.pairCode.getPairCode.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      retry: 3,
      refetchOnWindowFocus: false,
      staleTime: 0, // Always refetch
      cacheTime: 0, // Don't cache
    }
  );

  const generatePairCodeMutation = api.gym.pairCode.generatePairCode.useMutation({
    onSuccess: async (data) => {
      toast.success("Pair code generated successfully");
      // Force refetch with a small delay to ensure database consistency
      setTimeout(async () => {
        await refetchPairCode();
      }, 500);
    },
    onError: (error) => {
      console.error("Generate pair code error:", error);
      toast.error(error.message || "Failed to generate pair code");
    },
  });

  const regeneratePairCodeMutation = api.gym.pairCode.regeneratePairCode.useMutation({
    onSuccess: async (data) => {
      toast.success("Pair code regenerated successfully");
      // Force refetch with a small delay to ensure database consistency
      setTimeout(async () => {
        await refetchPairCode();
      }, 500);
    },
    onError: (error) => {
      console.error("Regenerate pair code error:", error);
      toast.error(error.message || "Failed to regenerate pair code");
    },
  });

  const clearPairCodeMutation = api.gym.pairCode.clearPairCode.useMutation({
    onSuccess: async () => {
      toast.success("Pair code cleared successfully");
      // Force refetch with a small delay to ensure database consistency
      setTimeout(async () => {
        await refetchPairCode();
      }, 500);
    },
    onError: (error) => {
      console.error("Clear pair code error:", error);
      toast.error(error.message || "Failed to clear pair code");
    },
  });



  // Bridge management mutations
  const bridgeActionMutation = api.bridgeManagement.remoteBridgeAction.useMutation({
    onSuccess: (data: any) => {
      toast.success(data.message || "Bridge action completed");
      void refetchDeployment();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to perform bridge action");
    },
  });

  // Extract bridge deployment info
  const deployment = bridgeDeploymentData?.deployment;
  const isDeploymentActive = deployment?.status === 'active';
  const devices = deployment?.devices || [];

  const handleCopyPairCode = (pairCode: string) => {
    navigator.clipboard.writeText(pairCode);
    toast.success("Pair code copied to clipboard");
  };

  const handleBridgeAction = (action: 'restart' | 'update' | 'unpair') => {
    bridgeActionMutation.mutate({ gymId, action });
  };

  const handleGeneratePairCode = () => {
    generatePairCodeMutation.mutate({ gymId });
  };

  const handleRegeneratePairCode = () => {
    regeneratePairCodeMutation.mutate({ gymId });
  };

  const handleClearPairCode = () => {
    clearPairCodeMutation.mutate({ gymId });
  };



  const currentPairCode = pairCodeData?.data?.pairCode || null;
  const pairCodeExpiresAt = pairCodeData?.data?.expiresAt || null;

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType.toLowerCase()) {
      case 'simulator':
        return <Activity className="h-4 w-4 text-blue-500" />;
      case 'zkteco':
        return <Fingerprint className="h-4 w-4 text-green-500" />;
      case 'essl':
        return <Monitor className="h-4 w-4 text-purple-500" />;
      case 'realtime':
        return <Server className="h-4 w-4 text-orange-500" />;
      default:
        return <Server className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'ONLINE':
        return <Badge variant="secondary" className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Online</Badge>;
      case 'OFFLINE':
        return <Badge variant="destructive"><WifiOff className="h-3 w-3 mr-1" />Offline</Badge>;
      case 'ERROR':
        return <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" />Error</Badge>;
      case 'MAINTENANCE':
        return <Badge variant="outline"><AlertTriangle className="h-3 w-3 mr-1" />Maintenance</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const simulateEvent = async (deviceId: string, eventType: string) => {
    try {
      const device = devices.find((d: any) => d.deviceId === deviceId);
      if (!device) {
        toast.error("Device not found");
        return;
      }

      // Get simulator info to get device key
      const simulatorResponse = await fetch(`/api/v1/devices/simulator/${deviceId}`);
      if (!simulatorResponse.ok) {
        toast.error("Failed to get simulator info");
        return;
      }

      const simulatorData = await simulatorResponse.json();
      const sampleEvent = simulatorData.device.sample_events.find((e: any) => e.event_type === eventType);

      if (!sampleEvent) {
        toast.error("Sample event not found");
        return;
      }

      const response = await fetch('/api/v1/devices/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sampleEvent.sample_payload),
      });

      if (response.ok) {
        toast.success(`Simulated ${eventType} event successfully`);
        void refetchDeployment(); // Refresh deployment data
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to simulate event");
      }
    } catch (error) {
      console.error("Error simulating event:", error);
      toast.error("Failed to simulate event");
    }
  };

  const checkDeviceStatus = async (deviceId?: string) => {
    setStatusChecking(true);
    try {
      const response = await fetch('/api/v1/devices/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          gymId,
          deviceId
        }),
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(data.message || "Status check completed");
        void refetchDeployment(); // Refresh deployment data
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to check device status");
      }
    } catch (error) {
      console.error("Error checking device status:", error);
      toast.error("Failed to check device status");
    } finally {
      setStatusChecking(false);
    }
  };

  const triggerHeartbeat = async () => {
    setStatusChecking(true);
    try {
      const response = await fetch('/api/v1/devices/heartbeat/trigger', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ gymId }),
      });

      if (response.ok) {
        toast.success("Heartbeat triggered successfully");
        void refetchDeployment(); // Refresh deployment data
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to trigger heartbeat");
      }
    } catch (error) {
      console.error("Error triggering heartbeat:", error);
      toast.error("Failed to trigger heartbeat");
    } finally {
      setStatusChecking(false);
    }
  };

  if (deploymentLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bridge Management</CardTitle>
          <CardDescription>Hardware access control bridges</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <SmallLoader size="md" customText="Loading bridge deployment..." duration={0} />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5" />
                Bridge Management
                {deployment && (
                  <Badge variant={isDeploymentActive ? "secondary" : "outline"} className="ml-2">
                    {deployment.status}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Hardware access control bridges for door systems, fingerprint readers, and RFID
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              {deployment && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(`/admin/gyms/${gymId}/bridge/help`, '_blank')}
                  >
                    <Monitor className="h-4 w-4 mr-2" />
                    Installation Help
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBridgeAction('restart')}
                    disabled={bridgeActionMutation.isPending}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Restart Bridge
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => checkDeviceStatus()}
                    disabled={statusChecking}
                  >
                    {statusChecking ? (
                      <SmallLoader size="xs" duration={0} className="mr-2" />
                    ) : (
                      <Activity className="h-4 w-4 mr-2" />
                    )}
                    Check Status
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={triggerHeartbeat}
                    disabled={statusChecking}
                  >
                    {statusChecking ? (
                      <SmallLoader size="xs" duration={0} className="mr-2" />
                    ) : (
                      <Activity className="h-4 w-4 mr-2" />
                    )}
                    Heartbeat
                  </Button>
                </>
              )}
              <Dialog open={pairDialogOpen} onOpenChange={setPairDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    {deployment ? 'Re-pair Bridge' : 'Add Bridge'}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Pair New Bridge Device</DialogTitle>
                    <DialogDescription>
                      Generate and use a secure pair code to connect a new bridge device to this gym.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    {(pairCodeLoading || pairCodeRefetching) ? (
                      <div className="flex items-center justify-center py-4">
                        <SmallLoader size="sm" customText="Loading pair code..." duration={0} />
                      </div>
                    ) : (
                      <div>
                        <Label htmlFor="pairCode">Pair Code</Label>
                        {currentPairCode ? (
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Input
                                id="pairCode"
                                value={currentPairCode}
                                readOnly
                                className="font-mono border-white text-lg tracking-wider"
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleCopyPairCode(currentPairCode)}
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            </div>
                            {pairCodeExpiresAt && (
                              <div className="text-xs text-gray-500">
                                Expires: {new Date(pairCodeExpiresAt).toLocaleString()}
                              </div>
                            )}
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRegeneratePairCode}
                                disabled={regeneratePairCodeMutation.isPending}
                              >
                                {regeneratePairCodeMutation.isPending ? (
                                  <SmallLoader size="xs" duration={0} className="mr-2" />
                                ) : (
                                  <RefreshCw className="h-4 w-4 mr-2" />
                                )}
                                Regenerate
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleClearPairCode}
                                disabled={clearPairCodeMutation.isPending}
                              >
                                {clearPairCodeMutation.isPending ? (
                                  <SmallLoader size="xs" duration={0} className="mr-2" />
                                ) : (
                                  <Trash2 className="h-4 w-4 mr-2" />
                                )}
                                Clear
                              </Button>

                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="text-sm text-gray-500 mb-2">
                              No pair code generated. Click the button below to generate one.
                            </div>
                            <Button
                              onClick={handleGeneratePairCode}
                              disabled={generatePairCodeMutation.isPending}
                            >
                              {generatePairCodeMutation.isPending ? (
                                <SmallLoader size="xs" duration={0} className="mr-2" />
                              ) : (
                                <Plus className="h-4 w-4 mr-2" />
                              )}
                              Generate Pair Code
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                    {currentPairCode && (
                      <div className="space-y-4">
                        <div className="bg-blue-50 p-4 rounded-lg">
                          <h4 className="font-medium text-blue-900 mb-2">Quick Setup Instructions:</h4>
                          <ol className="text-sm text-blue-800 space-y-1">
                            <li>1. Download and install the Repset Bridge on the local computer</li>
                            <li>2. Run the bridge with: <code className="bg-blue-100 px-1 rounded">./gym-door-bridge pair {currentPairCode}</code></li>
                            <li>3. The bridge will connect and appear in the deployment info below</li>
                          </ol>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(`/admin/gyms/${gymId}/bridge/help`, '_blank')}
                          >
                            <Monitor className="h-4 w-4 mr-2" />
                            Detailed Installation Guide
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(`/admin/gyms/${gymId}/bridge/installation-commands`, '_blank')}
                          >
                            <Server className="h-4 w-4 mr-2" />
                            Installation Commands
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!deployment ? (
            <div className="text-center py-8">
              <Server className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Bridge Deployment</h3>
              <p className="text-gray-500 mb-4">
                Connect hardware access control systems to enable automated member check-ins.
              </p>
              <Button onClick={() => setPairDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Setup Bridge
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Bridge Deployment Info */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">Bridge Deployment</h4>
                  <div className="flex items-center gap-2">
                    <Badge variant={isDeploymentActive ? "secondary" : "outline"}>
                      {deployment.status}
                    </Badge>
                    {deployment.lastHeartbeat && (
                      <span className="text-xs text-gray-500">
                        Last seen: {new Date(deployment.lastHeartbeat).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Device ID:</span>
                    <p className="font-mono text-xs">{deployment.deviceId}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Platform:</span>
                    <p>{deployment.platform}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Version:</span>
                    <p>{deployment.version}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Installed:</span>
                    <p>{deployment.installedAt ? new Date(deployment.installedAt).toLocaleDateString() : 'N/A'}</p>
                  </div>
                </div>
                {deployment.systemInfo && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <span className="text-gray-500 text-sm">System Info:</span>
                    <pre className="text-xs text-gray-600 mt-1 bg-white p-2 rounded border">
                      {typeof deployment.systemInfo === 'string'
                        ? JSON.stringify(JSON.parse(deployment.systemInfo), null, 2)
                        : JSON.stringify(deployment.systemInfo, null, 2)
                      }
                    </pre>
                  </div>
                )}
              </div>

              {/* Connected Devices */}
              {devices.length > 0 && (
                <div className="space-y-4">
                  <h5 className="font-medium text-gray-900">Connected Devices</h5>
                  {devices.map((device: any) => (
                    <Card key={device.id} className="border border-gray-200">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {getDeviceIcon(device.deviceType)}
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium">
                                  {device.deviceModel || device.deviceType.charAt(0).toUpperCase() + device.deviceType.slice(1)}
                                </h4>
                                {device.deviceType === 'simulator' && (
                                  <Badge variant="outline" className="text-xs">Virtual</Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-500">
                                {device.ipAddress && `${device.ipAddress}${device.port ? `:${device.port}` : ''} • `}
                                {device.firmwareVersion && `v${device.firmwareVersion} • `}
                                {device.deviceType.toUpperCase()}
                              </p>
                              {device.lastSeen && (
                                <p className="text-xs text-gray-400">
                                  Last seen: {new Date(device.lastSeen).toLocaleString()}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getStatusBadge(device.status)}

                            {/* Simulator Controls */}
                            {device.deviceType === 'simulator' && device.status === 'ONLINE' && (
                              <div className="flex items-center space-x-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => simulateEvent(device.deviceId, 'check_in')}
                                  title="Simulate Check-in"
                                >
                                  <Play className="h-3 w-3 mr-1" />
                                  Check-in
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => simulateEvent(device.deviceId, 'check_out')}
                                  title="Simulate Check-out"
                                >
                                  <Play className="h-3 w-3 mr-1" />
                                  Check-out
                                </Button>
                              </div>
                            )}

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => checkDeviceStatus(device.deviceId)}
                              disabled={statusChecking}
                              title="Check device status"
                            >
                              {statusChecking ? (
                                <SmallLoader size="xs" duration={0} />
                              ) : (
                                <Activity className="h-3 w-3 mr-1" />
                              )}
                              Status
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setShowFingerprintManagement(true)}
                              disabled={device.status !== 'ONLINE'}
                            >
                              <Fingerprint className="h-3 w-3 mr-1" />
                              Fingerprints
                            </Button>
                          </div>
                        </div>

                        {/* Device Capabilities */}
                        {device.capabilities && (
                          <div className="mt-3 pt-3 border-t border-gray-100">
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(device.capabilities)
                                .filter(([_, enabled]) => enabled)
                                .map(([capability]) => (
                                  <Badge key={capability} variant="secondary" className="text-xs">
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
              )}

              {/* Bridge Actions */}
              <div className="flex items-center gap-2 pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBridgeAction('update')}
                  disabled={bridgeActionMutation.isPending}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Update Bridge
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBridgeAction('unpair')}
                  disabled={bridgeActionMutation.isPending}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Unpair Bridge
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fingerprint Management Section */}
      {showFingerprintManagement && devices.length > 0 && (
        <FingerprintManagement
          gymId={gymId}
          bridgeDevices={devices.map((device: any) => ({
            id: device.deviceId,
            deviceId: device.deviceId,
            hostname: device.deviceModel || device.deviceType,
            status: device.status
          }))}
        />
      )}
    </div>
  );
}