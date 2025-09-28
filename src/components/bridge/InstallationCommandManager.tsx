'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Activity, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Copy,
  Eye,
  RefreshCw,
  Shield,
  Trash2,
  XCircle,
  Terminal,
  Download,
  Settings
} from 'lucide-react';
import { api } from '@/trpc';
import { toast } from 'sonner';
import { InstallationCommandDetails } from './InstallationCommandDetails';
import { InstallationTroubleshooter } from './InstallationTroubleshooter';
import { InstallationAnalyticsDashboard } from './InstallationAnalyticsDashboard';

interface InstallationCommandManagerProps {
  gymId: string;
}

export function InstallationCommandManager({ gymId }: InstallationCommandManagerProps) {
  const [selectedCommandId, setSelectedCommandId] = useState<string | null>(null);
  const [showTroubleshooter, setShowTroubleshooter] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch installation commands for this gym
  const { 
    data: commandsData, 
    isLoading: commandsLoading, 
    refetch: refetchCommands 
  } = api.bridgeManagement.getInstallationCommandStatus.useQuery({
    gymId
  });

  // Revoke command mutation
  const revokeCommandMutation = api.bridgeManagement.revokeInstallationCommand.useMutation({
    onSuccess: () => {
      toast.success('Installation command revoked successfully');
      refetchCommands();
    },
    onError: (error) => {
      toast.error(`Failed to revoke command: ${error.message}`);
    }
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetchCommands();
    } finally {
      setRefreshing(false);
    }
  };

  const handleRevokeCommand = async (commandId: string) => {
    if (confirm('Are you sure you want to revoke this installation command? This will prevent it from being used.')) {
      await revokeCommandMutation.mutateAsync({ commandId });
    }
  };

  const handleViewDetails = (commandId: string) => {
    setSelectedCommandId(commandId);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-100 text-green-800">Active</Badge>;
      case 'USED':
        return <Badge className="bg-blue-100 text-blue-800">Used</Badge>;
      case 'EXPIRED':
        return <Badge className="bg-gray-100 text-gray-800">Expired</Badge>;
      case 'REVOKED':
        return <Badge className="bg-red-100 text-red-800">Revoked</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'USED':
        return <Activity className="h-4 w-4 text-blue-600" />;
      case 'EXPIRED':
        return <Clock className="h-4 w-4 text-gray-600" />;
      case 'REVOKED':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
    }
  };

  if (commandsLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Installation Command Management</h2>
          <div className="flex items-center space-x-2">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span className="text-sm text-muted-foreground">Loading commands...</span>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-3 bg-muted rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-20 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const commands = commandsData?.commands || [];
  const activeCommands = commands.filter(cmd => cmd.status === 'ACTIVE');
  const usedCommands = commands.filter(cmd => cmd.status === 'USED');
  const expiredCommands = commands.filter(cmd => cmd.status === 'EXPIRED');
  const revokedCommands = commands.filter(cmd => cmd.status === 'REVOKED');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Installation Command Management</h2>
          <p className="text-muted-foreground">
            Monitor and manage bridge installation commands for this gym
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowTroubleshooter(!showTroubleshooter)}
          >
            <Terminal className="h-4 w-4 mr-2" />
            Troubleshooter
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Commands</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{activeCommands.length}</div>
            <p className="text-xs text-muted-foreground">
              Ready for installation
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Used Commands</CardTitle>
            <Activity className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{usedCommands.length}</div>
            <p className="text-xs text-muted-foreground">
              Successfully executed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expired Commands</CardTitle>
            <Clock className="h-4 w-4 text-gray-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">{expiredCommands.length}</div>
            <p className="text-xs text-muted-foreground">
              Past expiration time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revoked Commands</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{revokedCommands.length}</div>
            <p className="text-xs text-muted-foreground">
              Manually revoked
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="commands" className="space-y-4">
        <TabsList>
          <TabsTrigger value="commands">Commands</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="troubleshoot">Troubleshoot</TabsTrigger>
        </TabsList>

        <TabsContent value="commands" className="space-y-4">
          {/* Commands List */}
          <div className="space-y-4">
            {commands.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-8">
                  <Shield className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Installation Commands</h3>
                  <p className="text-muted-foreground text-center">
                    No installation commands have been generated for this gym yet.
                    Generate a new command to get started.
                  </p>
                </CardContent>
              </Card>
            ) : (
              commands.map((command) => (
                <Card key={command.id} className="relative">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(command.status)}
                        <div>
                          <CardTitle className="text-base">
                            Command {command.id.slice(0, 8)}
                          </CardTitle>
                          <CardDescription>
                            Created {new Date(command.createdAt).toLocaleString()}
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {getStatusBadge(command.status)}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewDetails(command.id)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Details
                        </Button>
                        {command.status === 'ACTIVE' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRevokeCommand(command.id)}
                            disabled={revokeCommandMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Revoke
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Status:</span>
                        <div className="mt-1">{getStatusBadge(command.status)}</div>
                      </div>
                      <div>
                        <span className="font-medium">Expires:</span>
                        <div className="mt-1 text-muted-foreground">
                          {new Date(command.expiresAt).toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <span className="font-medium">Used:</span>
                        <div className="mt-1 text-muted-foreground">
                          {command.usedAt ? new Date(command.usedAt).toLocaleString() : 'Never'}
                        </div>
                      </div>
                      <div>
                        <span className="font-medium">IP Address:</span>
                        <div className="mt-1 text-muted-foreground">
                          {command.ipAddress || 'Not recorded'}
                        </div>
                      </div>
                    </div>

                    {/* Installation Logs Summary */}
                    {command.logs && command.logs.length > 0 && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">Installation Progress</span>
                          <Badge variant="outline">
                            {command.logs.length} log entries
                          </Badge>
                        </div>
                        <div className="space-y-1">
                          {command.logs.slice(0, 3).map((log) => (
                            <div key={log.id} className="flex items-center justify-between text-xs">
                              <span className="truncate">{log.step}: {log.message}</span>
                              <Badge 
                                variant={log.status === 'COMPLETED' ? 'default' : 
                                        log.status === 'FAILED' ? 'destructive' : 'secondary'}
                                className="ml-2"
                              >
                                {log.status}
                              </Badge>
                            </div>
                          ))}
                          {command.logs.length > 3 && (
                            <div className="text-xs text-muted-foreground">
                              +{command.logs.length - 3} more entries
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="analytics">
          <InstallationAnalyticsDashboard gymId={gymId} />
        </TabsContent>

        <TabsContent value="troubleshoot">
          <InstallationTroubleshooter gymId={gymId} />
        </TabsContent>
      </Tabs>

      {/* Command Details Modal */}
      {selectedCommandId && (
        <InstallationCommandDetails
          commandId={selectedCommandId}
          gymId={gymId}
          onClose={() => setSelectedCommandId(null)}
        />
      )}

      {/* Alerts */}
      {activeCommands.length === 0 && commands.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No active installation commands available. Generate a new command to enable bridge installation.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}