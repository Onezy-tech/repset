'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  AlertTriangle, 
  CheckCircle, 
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  RefreshCw,
  Search,
  Settings,
  Terminal,
  Wrench,
  XCircle
} from 'lucide-react';
import { api } from '@/trpc';
import { toast } from 'sonner';

interface InstallationTroubleshooterProps {
  gymId: string;
}

interface TroubleshootingStep {
  id: string;
  title: string;
  description: string;
  action?: string;
  command?: string;
  link?: string;
  severity: 'info' | 'warning' | 'error';
}

interface CommonIssue {
  id: string;
  title: string;
  description: string;
  symptoms: string[];
  solutions: TroubleshootingStep[];
  frequency: number;
}

export function InstallationTroubleshooter({ gymId }: InstallationTroubleshooterProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null);

  // Fetch installation analytics for error analysis
  const { 
    data: analytics, 
    isLoading: analyticsLoading 
  } = api.bridgeManagement.getInstallationAnalytics.useQuery({
    gymId,
    timeRange: '30d',
    includeSystemInfo: true
  });

  // Common installation issues and their solutions
  const commonIssues: CommonIssue[] = [
    {
      id: 'powershell-execution-policy',
      title: 'PowerShell Execution Policy Restriction',
      description: 'PowerShell execution policy prevents running the installation script',
      symptoms: [
        'Error: "Execution of scripts is disabled on this system"',
        'Script fails to run with security error',
        'PowerShell blocks script execution'
      ],
      solutions: [
        {
          id: 'check-policy',
          title: 'Check Current Execution Policy',
          description: 'Check the current PowerShell execution policy',
          command: 'Get-ExecutionPolicy',
          severity: 'info'
        },
        {
          id: 'set-policy-bypass',
          title: 'Temporarily Bypass Execution Policy',
          description: 'Run the installation with bypassed execution policy',
          command: 'Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process',
          severity: 'warning'
        },
        {
          id: 'set-policy-remotesigned',
          title: 'Set Policy to RemoteSigned',
          description: 'Allow local scripts and signed remote scripts',
          command: 'Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser',
          severity: 'info'
        }
      ],
      frequency: 45
    },
    {
      id: 'admin-privileges',
      title: 'Insufficient Administrator Privileges',
      description: 'Installation requires administrator privileges to install Windows service',
      symptoms: [
        'Access denied errors during service installation',
        'Permission errors when creating directories',
        'Registry access denied errors'
      ],
      solutions: [
        {
          id: 'run-as-admin',
          title: 'Run PowerShell as Administrator',
          description: 'Right-click PowerShell and select "Run as Administrator"',
          severity: 'error'
        },
        {
          id: 'check-admin',
          title: 'Verify Administrator Status',
          description: 'Check if current session has administrator privileges',
          command: '([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")',
          severity: 'info'
        }
      ],
      frequency: 38
    },
    {
      id: 'network-connectivity',
      title: 'Network Connectivity Issues',
      description: 'Unable to download bridge executable or connect to platform',
      symptoms: [
        'Download timeout errors',
        'DNS resolution failures',
        'Connection refused errors',
        'SSL/TLS certificate errors'
      ],
      solutions: [
        {
          id: 'test-connectivity',
          title: 'Test Internet Connectivity',
          description: 'Test connection to GitHub and platform',
          command: 'Test-NetConnection -ComputerName github.com -Port 443',
          severity: 'info'
        },
        {
          id: 'check-firewall',
          title: 'Check Windows Firewall',
          description: 'Verify firewall is not blocking connections',
          action: 'Check Windows Defender Firewall settings',
          severity: 'warning'
        },
        {
          id: 'proxy-settings',
          title: 'Configure Proxy Settings',
          description: 'Set proxy configuration if behind corporate firewall',
          command: '[System.Net.WebRequest]::DefaultWebProxy.Credentials = [System.Net.CredentialCache]::DefaultCredentials',
          severity: 'info'
        }
      ],
      frequency: 28
    },
    {
      id: 'dotnet-framework',
      title: '.NET Framework Missing or Outdated',
      description: 'Bridge requires .NET Framework 4.7.2 or later',
      symptoms: [
        'Bridge executable fails to start',
        '.NET Framework version errors',
        'Missing runtime dependencies'
      ],
      solutions: [
        {
          id: 'check-dotnet',
          title: 'Check .NET Framework Version',
          description: 'Verify installed .NET Framework version',
          command: 'Get-ChildItem "HKLM:SOFTWARE\\Microsoft\\NET Framework Setup\\NDP\\v4\\Full\\" | Get-ItemPropertyValue -Name Release | Foreach-Object { $_ -ge 461808 }',
          severity: 'info'
        },
        {
          id: 'download-dotnet',
          title: 'Download .NET Framework 4.7.2',
          description: 'Download and install the required .NET Framework version',
          link: 'https://dotnet.microsoft.com/download/dotnet-framework/net472',
          severity: 'error'
        }
      ],
      frequency: 22
    },
    {
      id: 'service-installation',
      title: 'Windows Service Installation Failure',
      description: 'Unable to install or start the bridge Windows service',
      symptoms: [
        'Service installation fails',
        'Service fails to start',
        'Service crashes immediately after start'
      ],
      solutions: [
        {
          id: 'check-service',
          title: 'Check Service Status',
          description: 'Verify if the service is installed and running',
          command: 'Get-Service -Name "RepSetBridge" -ErrorAction SilentlyContinue',
          severity: 'info'
        },
        {
          id: 'manual-service-install',
          title: 'Manual Service Installation',
          description: 'Manually install the service using sc.exe',
          command: 'sc.exe create RepSetBridge binPath= "C:\\Program Files\\RepSet\\Bridge\\gym-door-bridge.exe" start= auto',
          severity: 'warning'
        },
        {
          id: 'check-event-log',
          title: 'Check Windows Event Log',
          description: 'Look for service-related errors in Event Viewer',
          action: 'Open Event Viewer and check Application and System logs',
          severity: 'info'
        }
      ],
      frequency: 18
    },
    {
      id: 'antivirus-interference',
      title: 'Antivirus Software Interference',
      description: 'Antivirus software blocking installation or execution',
      symptoms: [
        'Files deleted immediately after download',
        'Installation process terminated unexpectedly',
        'Bridge executable quarantined'
      ],
      solutions: [
        {
          id: 'disable-realtime',
          title: 'Temporarily Disable Real-time Protection',
          description: 'Disable antivirus real-time protection during installation',
          severity: 'warning'
        },
        {
          id: 'add-exclusion',
          title: 'Add Installation Directory to Exclusions',
          description: 'Add C:\\Program Files\\RepSet to antivirus exclusions',
          severity: 'info'
        },
        {
          id: 'whitelist-executable',
          title: 'Whitelist Bridge Executable',
          description: 'Add gym-door-bridge.exe to antivirus whitelist',
          severity: 'info'
        }
      ],
      frequency: 15
    }
  ];

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const filteredIssues = commonIssues.filter(issue =>
    issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    issue.symptoms.some(symptom => symptom.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'error':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      default:
        return <HelpCircle className="h-4 w-4 text-blue-600" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'error':
        return <Badge className="bg-red-100 text-red-800">Critical</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-100 text-yellow-800">Warning</Badge>;
      default:
        return <Badge className="bg-blue-100 text-blue-800">Info</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">Installation Troubleshooter</h3>
          <p className="text-muted-foreground">
            Diagnose and resolve common bridge installation issues
          </p>
        </div>
      </div>

      <Tabs defaultValue="issues" className="space-y-4">
        <TabsList>
          <TabsTrigger value="issues">Common Issues</TabsTrigger>
          <TabsTrigger value="diagnostics">Diagnostics</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
        </TabsList>

        <TabsContent value="issues" className="space-y-4">
          {/* Search */}
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search issues by symptoms or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Issues List */}
          <div className="space-y-4">
            {filteredIssues.map((issue) => (
              <Card key={issue.id} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardHeader 
                  onClick={() => setSelectedIssue(selectedIssue === issue.id ? null : issue.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Wrench className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <CardTitle className="text-base">{issue.title}</CardTitle>
                        <CardDescription>{issue.description}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">{issue.frequency}% of issues</Badge>
                      <Button variant="ghost" size="sm">
                        {selectedIssue === issue.id ? 'Hide' : 'Show'} Solutions
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {selectedIssue === issue.id && (
                  <CardContent className="pt-0">
                    <div className="space-y-4">
                      {/* Symptoms */}
                      <div>
                        <h4 className="font-medium mb-2">Common Symptoms:</h4>
                        <ul className="space-y-1">
                          {issue.symptoms.map((symptom, index) => (
                            <li key={index} className="flex items-start space-x-2 text-sm">
                              <AlertTriangle className="h-3 w-3 text-yellow-600 mt-0.5 flex-shrink-0" />
                              <span>{symptom}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Solutions */}
                      <div>
                        <h4 className="font-medium mb-2">Solutions:</h4>
                        <div className="space-y-3">
                          {issue.solutions.map((solution, index) => (
                            <Card key={solution.id} className="border-l-4 border-l-blue-500">
                              <CardContent className="pt-4">
                                <div className="flex items-start justify-between">
                                  <div className="flex items-start space-x-3 flex-1">
                                    {getSeverityIcon(solution.severity)}
                                    <div className="flex-1">
                                      <div className="flex items-center space-x-2 mb-1">
                                        <span className="font-medium text-sm">
                                          {index + 1}. {solution.title}
                                        </span>
                                        {getSeverityBadge(solution.severity)}
                                      </div>
                                      <p className="text-sm text-muted-foreground mb-2">
                                        {solution.description}
                                      </p>
                                      
                                      {solution.command && (
                                        <div className="bg-gray-900 text-gray-100 p-3 rounded font-mono text-sm">
                                          <div className="flex items-center justify-between">
                                            <code>{solution.command}</code>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => solution.command && copyToClipboard(solution.command)}
                                              className="text-gray-300 hover:text-white"
                                            >
                                              <Copy className="h-3 w-3" />
                                            </Button>
                                          </div>
                                        </div>
                                      )}
                                      
                                      {solution.action && (
                                        <div className="bg-blue-50 border border-blue-200 p-3 rounded text-sm">
                                          <span className="font-medium text-blue-700">Action Required:</span>
                                          <p className="text-blue-600 mt-1">{solution.action}</p>
                                        </div>
                                      )}
                                      
                                      {solution.link && (
                                        <div className="mt-2">
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => window.open(solution.link, '_blank')}
                                          >
                                            <ExternalLink className="h-3 w-3 mr-2" />
                                            Open Link
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="diagnostics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="h-5 w-5 mr-2" />
                System Diagnostics
              </CardTitle>
              <CardDescription>
                Run diagnostic checks to identify potential issues
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Error Analysis */}
              {analytics?.errorAnalytics && (
                <div className="space-y-3">
                  <h4 className="font-medium">Recent Error Analysis</h4>
                  
                  {analytics.errorAnalytics.commonErrors?.length > 0 ? (
                    <div className="space-y-2">
                      {analytics.errorAnalytics.commonErrors.slice(0, 5).map((error: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded">
                          <div className="flex items-center space-x-2">
                            <XCircle className="h-4 w-4 text-red-600" />
                            <span className="text-sm font-medium">{error.category}</span>
                          </div>
                          <Badge className="bg-red-100 text-red-800">{error.count} occurrences</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">
                      <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-600" />
                      <p>No recent errors detected</p>
                    </div>
                  )}
                </div>
              )}

              {/* System Requirements Check */}
              <div className="space-y-3">
                <h4 className="font-medium">System Requirements</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-green-50 border border-green-200 rounded">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">PowerShell 5.1+</span>
                    </div>
                    <p className="text-xs text-green-600 mt-1">Required for script execution</p>
                  </div>
                  <div className="p-3 bg-green-50 border border-green-200 rounded">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">.NET Framework 4.7.2+</span>
                    </div>
                    <p className="text-xs text-green-600 mt-1">Required for bridge executable</p>
                  </div>
                  <div className="p-3 bg-green-50 border border-green-200 rounded">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">Administrator Rights</span>
                    </div>
                    <p className="text-xs text-green-600 mt-1">Required for service installation</p>
                  </div>
                  <div className="p-3 bg-green-50 border border-green-200 rounded">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">Internet Connection</span>
                    </div>
                    <p className="text-xs text-green-600 mt-1">Required for download and updates</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resources" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Documentation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <HelpCircle className="h-5 w-5 mr-2" />
                  Documentation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open('/docs/bridge-installation', '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Installation Guide
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open('/docs/bridge-troubleshooting', '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Troubleshooting Guide
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => window.open('/docs/system-requirements', '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  System Requirements
                </Button>
              </CardContent>
            </Card>

            {/* Support Tools */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Terminal className="h-5 w-5 mr-2" />
                  Support Tools
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => copyToClipboard('Get-ExecutionPolicy -List')}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Check PowerShell Policies
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => copyToClipboard('Test-NetConnection -ComputerName github.com -Port 443')}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Test Network Connectivity
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => copyToClipboard('Get-Service -Name "RepSetBridge"')}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Check Service Status
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}