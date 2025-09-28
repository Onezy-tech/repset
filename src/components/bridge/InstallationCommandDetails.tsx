'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Activity, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Copy,
  Download,
  Eye,
  Monitor,
  RefreshCw,
  Shield,
  Terminal,
  XCircle
} from 'lucide-react';
import { api } from '@/trpc';
import { toast } from 'sonner';

interface InstallationCommandDetailsProps {
  commandId: string;
  gymId: string;
  onClose: () => void;
}

export function InstallationCommandDetails({ 
  commandId, 
  gymId, 
  onClose 
}: InstallationCommandDetailsProps) {
  const [refreshing, setRefreshing] = useState(false);

  // Fetch detailed command information
  const { 
    data: commandData, 
    isLoading, 
    refetch 
  } = api.bridgeManagement.getInstallationCommandStatus.useQuery({
    gymId,
    commandId
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  if (isLoading) {
    return (
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Loading Command Details...</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const command = commandData?.commands?.[0];
  if (!command) {
    return (
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Command Not Found</DialogTitle>
            <DialogDescription>
              The requested installation command could not be found.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end">
            <Button onClick={onClose}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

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

  const getStepIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'FAILED':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'STARTED':
        return <Activity className="h-4 w-4 text-blue-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const formatDuration = (start: string, end?: string) => {
    const startTime = new Date(start).getTime();
    const endTime = end ? new Date(end).getTime() : Date.now();
    const duration = Math.round((endTime - startTime) / 1000);
    
    if (duration < 60) return `${duration}s`;
    if (duration < 3600) return `${Math.round(duration / 60)}m`;
    return `${Math.round(duration / 3600)}h`;
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5" />
                <span>Installation Command Details</span>
              </DialogTitle>
              <DialogDescription>
                Command ID: {command.id}
              </DialogDescription>
            </div>
            <div className="flex items-center space-x-2">
              {getStatusBadge(command.status)}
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
        </DialogHeader>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="logs">Installation Logs</TabsTrigger>
            <TabsTrigger value="system">System Info</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Command Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Terminal className="h-5 w-5 mr-2" />
                    Command Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Status:</span>
                      <div className="mt-1">{getStatusBadge(command.status)}</div>
                    </div>
                    <div>
                      <span className="font-medium">Created:</span>
                      <div className="mt-1 text-muted-foreground">
                        {new Date(command.createdAt).toLocaleString()}
                      </div>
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
                  </div>
                  
                  {command.ipAddress && (
                    <div className="pt-2 border-t">
                      <span className="font-medium text-sm">Execution Details:</span>
                      <div className="mt-1 space-y-1 text-sm text-muted-foreground">
                        <div>IP Address: {command.ipAddress}</div>
                        {command.userAgent && (
                          <div>User Agent: {command.userAgent}</div>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Installation Progress Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Activity className="h-5 w-5 mr-2" />
                    Installation Progress
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {command.logs && command.logs.length > 0 ? (
                    <div className="space-y-2">
                      {/* Progress Overview */}
                      <div className="grid grid-cols-3 gap-2 text-center text-sm">
                        <div className="p-2 bg-green-50 rounded">
                          <div className="font-semibold text-green-700">
                            {command.logs.filter(log => log.status === 'COMPLETED').length}
                          </div>
                          <div className="text-green-600">Completed</div>
                        </div>
                        <div className="p-2 bg-red-50 rounded">
                          <div className="font-semibold text-red-700">
                            {command.logs.filter(log => log.status === 'FAILED').length}
                          </div>
                          <div className="text-red-600">Failed</div>
                        </div>
                        <div className="p-2 bg-blue-50 rounded">
                          <div className="font-semibold text-blue-700">
                            {command.logs.filter(log => log.status === 'STARTED').length}
                          </div>
                          <div className="text-blue-600">In Progress</div>
                        </div>
                      </div>

                      {/* Recent Steps */}
                      <div className="space-y-1">
                        <span className="font-medium text-sm">Recent Steps:</span>
                        {command.logs.slice(-3).map((log) => (
                          <div key={log.id} className="flex items-center space-x-2 text-sm">
                            {getStepIcon(log.status)}
                            <span className="truncate">{log.step}</span>
                            <Badge variant="outline" className="ml-auto">
                              {log.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      No installation logs available
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="logs" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Terminal className="h-5 w-5 mr-2" />
                    Installation Logs
                  </div>
                  <Badge variant="outline">
                    {command.logs?.length || 0} entries
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Detailed log entries from the installation process
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  {command.logs && command.logs.length > 0 ? (
                    <div className="space-y-3">
                      {command.logs.map((log) => (
                        <Card key={log.id} className="border-l-4 border-l-blue-500">
                          <CardContent className="pt-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start space-x-3">
                                {getStepIcon(log.status)}
                                <div className="flex-1">
                                  <div className="flex items-center space-x-2 mb-1">
                                    <span className="font-medium">{log.step}</span>
                                    <Badge 
                                      variant={log.status === 'COMPLETED' ? 'default' : 
                                              log.status === 'FAILED' ? 'destructive' : 'secondary'}
                                    >
                                      {log.status}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground mb-2">
                                    {log.message}
                                  </p>
                                  {log.errorDetails && (
                                    <div className="bg-red-50 border border-red-200 rounded p-2 mt-2">
                                      <span className="text-xs font-medium text-red-700">Error Details:</span>
                                      <pre className="text-xs text-red-600 mt-1 whitespace-pre-wrap">
                                        {log.errorDetails}
                                      </pre>
                                    </div>
                                  )}
                                  {log.systemInfo && typeof log.systemInfo === 'object' && (
                                    <div className="bg-gray-50 border border-gray-200 rounded p-2 mt-2">
                                      <span className="text-xs font-medium text-gray-700">System Info:</span>
                                      <div className="text-xs text-gray-600 mt-1 space-y-1">
                                        <div>OS: {(log.systemInfo as any).os}</div>
                                        <div>PowerShell: {(log.systemInfo as any).powershellVersion}</div>
                                        <div>Architecture: {(log.systemInfo as any).architecture}</div>
                                        {(log.systemInfo as any).dotnetVersion && (
                                          <div>.NET: {(log.systemInfo as any).dotnetVersion}</div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(log.timestamp).toLocaleString()}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Terminal className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <h3 className="font-semibold mb-2">No Installation Logs</h3>
                      <p>No installation logs have been recorded for this command yet.</p>
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* System Requirements */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Monitor className="h-5 w-5 mr-2" />
                    System Requirements
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span>PowerShell 5.1+</span>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Administrator Rights</span>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>.NET Framework 4.7.2+</span>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Internet Connection</span>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Detected System Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Eye className="h-5 w-5 mr-2" />
                    Detected System Info
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {command.logs?.find(log => log.systemInfo) ? (
                    <div className="space-y-2 text-sm">
                      {(() => {
                        const systemInfo = command.logs.find(log => log.systemInfo)?.systemInfo;
                        return systemInfo && typeof systemInfo === 'object' ? (
                          <>
                            <div className="flex justify-between">
                              <span>Operating System:</span>
                              <span className="font-mono">{(systemInfo as any).os}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>PowerShell Version:</span>
                              <span className="font-mono">{(systemInfo as any).powershellVersion}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Architecture:</span>
                              <span className="font-mono">{(systemInfo as any).architecture}</span>
                            </div>
                            {(systemInfo as any).dotnetVersion && (
                              <div className="flex justify-between">
                                <span>.NET Version:</span>
                                <span className="font-mono">{(systemInfo as any).dotnetVersion}</span>
                              </div>
                            )}
                          </>
                        ) : null;
                      })()}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      No system information detected yet
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end space-x-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}