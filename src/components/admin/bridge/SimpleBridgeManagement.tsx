"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
  Server,
  Download,
  Monitor,
  RefreshCw,
  Play
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/trpc";

interface SimpleBridgeManagementProps {
  gymId: string;
}

export default function SimpleBridgeManagement({ gymId }: SimpleBridgeManagementProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  // Queries
  const { data: bridgeDeployment, isLoading } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId }
  );

  // Mutations
  const createDeploymentMutation = api.bridgeManagement.createBridgeDeployment.useMutation({
    onSuccess: () => {
      toast.success("Bridge deployment created successfully!");
    },
    onError: (error: any) => {
      toast.error(`Failed to create bridge deployment: ${error.message}`);
    }
  });

  const generateInstallerMutation = api.bridgeManagement.generateInstaller.useMutation({
    onSuccess: (data: any) => {
      toast.success("Installer generated successfully!");
      console.log('Generated installer:', data.installer);
    },
    onError: (error: any) => {
      toast.error(`Failed to generate installer: ${error.message}`);
    }
  });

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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Bridge Management</h2>
          <p className="text-gray-400">Manage IoT bridge deployment and connected devices</p>
        </div>
        {bridgeDeployment?.deployment && (
          <Badge variant="outline" className="text-blue-400 border-blue-400">
            {bridgeDeployment.deployment.status?.toUpperCase()}
          </Badge>
        )}
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-gray-800">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="installation">Installation</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {!bridgeDeployment?.deployment ? (
            // No deployment exists - show setup card
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Server className="h-5 w-5" />
                  No Bridge Deployed
                </CardTitle>
                <CardDescription>
                  Deploy a bridge to connect your biometric devices to the cloud platform
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button 
                  onClick={handleCreateDeployment}
                  disabled={createDeploymentMutation.isPending}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {createDeploymentMutation.isPending ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Creating Deployment...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Create Bridge Deployment
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ) : (
            // Bridge deployment exists - show status
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Bridge Status</CardTitle>
                <CardDescription>
                  Current status of your bridge deployment
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Status:</span>
                    <Badge variant="outline" className="text-blue-400">
                      {bridgeDeployment.deployment.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Device ID:</span>
                    <code className="text-sm text-gray-300">{bridgeDeployment.deployment.deviceId}</code>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Pair Code:</span>
                    <code className="text-sm text-blue-400">{bridgeDeployment.deployment.pairCode}</code>
                  </div>
                </div>
              </CardContent>
            </Card>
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
                    <Card className="bg-gray-950 border-gray-700">
                      <CardContent className="p-4">
                        <pre className="text-sm text-green-400 overflow-x-auto whitespace-pre-wrap">
                          {generateInstallerMutation.data.installer.command}
                        </pre>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-8">
                  Create a bridge deployment first to generate installation commands.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}