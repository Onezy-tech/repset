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
import { useCallback, useEffect, useState } from "react";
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
  const [devices, setDevices] = useState<BridgeDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [pairDialogOpen, setPairDialogOpen] = useState(false);
  const [showFingerprintManagement, setShowFingerprintManagement] = useState(false);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [statusChecking, setStatusChecking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // tRPC hooks for pair code management
  const { data: pairCodeData, isLoading: pairCodeLoading, refetch: refetchPairCode } = api.gym.pairCode.getPairCode.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      retry: false,
      refetchOnWindowFocus: false,
      onSuccess: (data) => {
        console.log("Pair code query success:", data);
      },
      onError: (error) => {
        console.error("Failed to fetch pair code:", error);
      }
    }
  );

  const generatePairCodeMutation = api.gym.pairCode.generatePairCode.useMutation({
    onMutate: (variables) => {
      console.log("generatePairCode onMutate called with:", variables);
    },
    onSuccess: (data) => {
      console.log("generatePairCode success:", data);
      toast.success("Pair code generated successfully");
      void refetchPairCode();
    },
    onError: (error) => {
      console.error("generatePairCode error:", error);
      toast.error(error.message || "Failed to generate pair code");
    },
    onSettled: (data, error, variables) => {
      console.log("generatePairCode onSettled:", { data, error, variables });
    },
  });

  const regeneratePairCodeMutation = api.gym.pairCode.regeneratePairCode.useMutation({
    onSuccess: (data) => {
      console.log("regeneratePairCode success:", data);
      toast.success("Pair code regenerated successfully");
      void refetchPairCode();
    },
    onError: (error) => {
      console.error("regeneratePairCode error:", error);
      toast.error(error.message || "Failed to regenerate pair code");
    },
  });

  const clearPairCodeMutation = api.gym.pairCode.clearPairCode.useMutation({
    onSuccess: () => {
      toast.success("Pair code cleared successfully");
      void refetchPairCode();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to clear pair code");
    },
  });

  const loadDevices = useCallback(async () => {
    try {
      const response = await fetch(`/api/v1/devices?gymId=${gymId}`);
      if (response.ok) {
        const data = await response.json();
        setDevices(data.devices || []);
      } else {
        toast.error("Failed to load bridge devices");
      }
    } catch (error) {
      toast.error("Error loading bridge devices");
    } finally {
      setLoading(false);
    }
  }, [gymId]);

  useEffect(() => {
    loadDevices();
    loadRecentEvents();
  }, [loadDevices]);

  const loadRecentEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      // This would be a new endpoint to get recent bridge events
      // For now, we'll simulate some events
      const mockEvents = [
        {
          id: '1',
          eventType: 'check_in',
          timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          status: 'success',
          externalUserId: 'FP001',
          deviceType: 'simulator'
        },
        {
          id: '2',
          eventType: 'check_out',
          timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          status: 'success',
          externalUserId: 'FP002',
          deviceType: 'zkteco'
        },
        {
          id: '3',
          eventType: 'access_denied',
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          status: 'failed',
          externalUserId: 'UNKNOWN',
          deviceType: 'simulator'
        }
      ];
      setRecentEvents(mockEvents);
    } catch (error) {
      console.error("Error loading recent events:", error);
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const handleGeneratePairCode = () => {
    generatePairCodeMutation.mutate({ gymId });
  };

  const handleRegeneratePairCode = () => {
    regeneratePairCodeMutation.mutate({ gymId });
  };

  const handleClearPairCode = () => {
    clearPairCodeMutation.mutate({ gymId });
  };

  const handleManualRefetch = async () => {
    console.log("Manual refetch triggered");
    const result = await refetchPairCode();
    console.log("Manual refetch result:", result);
  };

  const handleCopyPairCode = (pairCode: string) => {
    navigator.clipboard.writeText(pairCode);
    toast.success("Pair code copied to clipboard");
  };

  const currentPairCode = pairCodeData?.data?.pairCode || null;
  const pairCodeExpiresAt = pairCodeData?.data?.expiresAt || null;

  // Debug logging
  console.log("BridgeManagement - gymId:", gymId);
  console.log("BridgeManagement - pairCodeLoading:", pairCodeLoading);
  console.log("BridgeManagement - pairCodeData:", pairCodeData);
  console.log("BridgeManagement - currentPairCode:", currentPairCode);
  console.log("BridgeManagement - pairCodeExpiresAt:", pairCodeExpiresAt);

  // Check if query is enabled
  console.log("BridgeManagement - query enabled:", !!gymId);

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
      const device = devices.find(d => d.deviceId === deviceId);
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
        const data = await response.json();
        toast.success(`Simulated ${eventType} event successfully`);
        loadDevices(); // Refresh device status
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
        await loadDevices(); // Refresh device list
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

  const refreshDevices = async () => {
    setRefreshing(true);
    try {
      await loadDevices();
      toast.success("Device list refreshed");
    } catch (error) {
      toast.error("Failed to refresh devices");
    } finally {
      setRefreshing(false);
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
        const data = await response.json();
        toast.success("Heartbeat triggered successfully");
        await loadDevices(); // Refresh device list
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

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bridge Devices</CardTitle>
          <CardDescription>Hardware access control bridges</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <SmallLoader size="md" customText="Loading bridge devices..." duration={0} />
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
              <CardTitle>Bridge Devices</CardTitle>
              <CardDescription>
                Hardware access control bridges for door systems, fingerprint readers, and RFID
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              {devices.length > 0 && (
                <>
                  <Button
                    variant="outline"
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
                    onClick={triggerHeartbeat}
                    disabled={statusChecking}
                  >
                    {statusChecking ? (
                      <SmallLoader size="xs" duration={0} className="mr-2" />
                    ) : (
                      <Activity className="h-4 w-4 mr-2" />
                    )}
                    Trigger Heartbeat
                  </Button>
                  <Button
                    variant="outline"
                    onClick={refreshDevices}
                    disabled={refreshing}
                  >
                    {refreshing ? (
                      <SmallLoader size="xs" duration={0} className="mr-2" />
                    ) : (
                      <RefreshCw className="h-4 w-4 mr-2" />
                    )}
                    Refresh
                  </Button>
                </>
              )}
              <Dialog open={pairDialogOpen} onOpenChange={setPairDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Bridge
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
                    {pairCodeLoading ? (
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
                            <div className="flex space-x-2">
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
                              <Button
                                variant="outline"
                                onClick={handleManualRefetch}
                                size="sm"
                              >
                                🔄 Debug Refetch
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    {currentPairCode && (
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h4 className="font-medium text-blue-900 mb-2">Setup Instructions:</h4>
                        <ol className="text-sm text-blue-800 space-y-1">
                          <li>1. Download and install the Repset Bridge on the local computer</li>
                          <li>2. Run the bridge with: <code className="bg-blue-100 px-1 rounded">./gym-door-bridge pair --code {currentPairCode}</code></li>
                          <li>3. The bridge will connect and appear in the list below</li>
                        </ol>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {devices.length === 0 ? (
            <div className="text-center py-8">
              <Server className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Bridge Devices</h3>
              <p className="text-gray-500 mb-4">
                Connect hardware access control systems to enable automated member check-ins.
              </p>
              <Button onClick={() => setPairDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Bridge
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {devices.map((device) => (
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
        </CardContent>
      </Card>

      {/* Recent Events */}
      {devices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Recent Activity
            </CardTitle>
            <CardDescription>
              Latest events from your bridge devices
            </CardDescription>
          </CardHeader>
          <CardContent>
            {eventsLoading ? (
              <div className="flex items-center justify-center py-4">
                <SmallLoader size="sm" customText="Loading events..." duration={0} />
              </div>
            ) : recentEvents.length === 0 ? (
              <div className="text-center py-4 text-gray-500">
                No recent events found
              </div>
            ) : (
              <div className="space-y-2">
                {recentEvents.map((event) => (
                  <div key={event.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${event.status === 'success' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                        }`}>
                        {event.eventType === 'check_in' && <CheckCircle className="h-4 w-4" />}
                        {event.eventType === 'check_out' && <CheckCircle className="h-4 w-4" />}
                        {event.eventType === 'access_denied' && <AlertTriangle className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="font-medium">
                          {event.eventType.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                        </p>
                        <p className="text-sm text-gray-500">
                          User: {event.externalUserId} • Device: {event.deviceType}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </p>
                      <Badge variant={event.status === 'success' ? 'secondary' : 'destructive'} className="text-xs">
                        {event.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Fingerprint Management Section */}
      {showFingerprintManagement && devices.length > 0 && (
        <FingerprintManagement
          gymId={gymId}
          bridgeDevices={devices.map(device => ({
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
