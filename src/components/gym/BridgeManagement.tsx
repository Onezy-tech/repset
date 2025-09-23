"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/trpc/provider";
import { Copy, Fingerprint, Monitor, Plus, RefreshCw, Server, Smartphone, Trash2, Wifi, WifiOff } from "lucide-react";
import { SmallLoader } from "@/components/ui/UnifiedLoader";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import FingerprintManagement from "./FingerprintManagement";

interface BridgeDevice {
  id: string;
  deviceId: string;
  hostname: string;
  platform: string;
  version: string;
  tier: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface BridgeManagementProps {
  gymId: string;
}

export default function BridgeManagement({ gymId }: BridgeManagementProps) {
  const [devices, setDevices] = useState<BridgeDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [pairDialogOpen, setPairDialogOpen] = useState(false);
  const [showFingerprintManagement, setShowFingerprintManagement] = useState(false);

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
    onSuccess: () => {
      toast.success("Pair code generated successfully");
      void refetchPairCode();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to generate pair code");
    },
  });

  const regeneratePairCodeMutation = api.gym.pairCode.regeneratePairCode.useMutation({
    onSuccess: () => {
      toast.success("Pair code regenerated successfully");
      void refetchPairCode();
    },
    onError: (error) => {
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
        setDevices(data.devices);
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
  }, [loadDevices]);

  const handleGeneratePairCode = () => {
    generatePairCodeMutation.mutate({ gymId });
  };

  const handleRegeneratePairCode = () => {
    regeneratePairCodeMutation.mutate({ gymId });
  };

  const handleClearPairCode = () => {
    clearPairCodeMutation.mutate({ gymId });
  };

  const handleCopyPairCode = (pairCode: string) => {
    navigator.clipboard.writeText(pairCode);
    toast.success("Pair code copied to clipboard");
  };

  const currentPairCode = pairCodeData?.data?.pairCode || null;

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'windows':
        return <Monitor className="h-4 w-4" />;
      case 'darwin':
        return <Smartphone className="h-4 w-4" />;
      default:
        return <Server className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PAIRED':
        return <Badge variant="secondary" className="bg-green-100 text-green-800"><Wifi className="h-3 w-3 mr-1" />Online</Badge>;
      case 'OFFLINE':
        return <Badge variant="destructive"><WifiOff className="h-3 w-3 mr-1" />Offline</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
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
                            className="font-mono bg-gray-50 text-lg tracking-wider"
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCopyPairCode(currentPairCode)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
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
                      {getPlatformIcon(device.platform)}
                      <div>
                        <h4 className="font-medium">{device.hostname}</h4>
                        <p className="text-sm text-gray-500">
                          {device.platform} • v{device.version} • {device.tier} tier
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusBadge(device.status)}
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setShowFingerprintManagement(true)}
                        disabled={device.status !== 'PAIRED'}
                      >
                        <Fingerprint className="h-3 w-3 mr-1" />
                        Fingerprints
                      </Button>
                      <Button variant="outline" size="sm">
                        Manage
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>

    {/* Fingerprint Management Section */}
    {showFingerprintManagement && devices.length > 0 && (
      <FingerprintManagement 
        gymId={gymId} 
        bridgeDevices={devices.map(device => ({
          id: device.deviceId,
          deviceId: device.deviceId,
          hostname: device.hostname,
          status: device.status
        }))} 
      />
    )}
  </div>
  );
}
