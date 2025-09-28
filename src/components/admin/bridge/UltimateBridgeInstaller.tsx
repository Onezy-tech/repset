"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { api } from "@/trpc/provider";
import { 
  Copy, 
  Check, 
  Terminal, 
  CheckCircle,
  Zap,
  Shield,
  Rocket,
  RefreshCw,
  AlertCircle,
  Clock,
  Download,
  Settings,
  Play,
  Wifi,
  XCircle,
  Loader2,
  HelpCircle,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";

interface UltimateBridgeInstallerProps {
  gymId: string;
  pairCode?: string;
  onClose?: () => void;
  onInstallationComplete?: () => void;
}

interface InstallationProgress {
  step: string;
  status: 'STARTED' | 'COMPLETED' | 'FAILED';
  message: string;
  timestamp: Date;
}

interface InstallationCommand {
  id: string;
  powershellCommand: string;
  expiresAt: Date;
  gymId: string;
  pairCode: string;
}

export default function UltimateBridgeInstaller({ 
  gymId, 
  pairCode,
  onClose,
  onInstallationComplete
}: UltimateBridgeInstallerProps) {
  const [copied, setCopied] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [installationProgress, setInstallationProgress] = useState<InstallationProgress[]>([]);
  const [isMonitoringInstallation, setIsMonitoringInstallation] = useState(false);
  const [installationCommand, setInstallationCommand] = useState<InstallationCommand | null>(null);
  const [bridgeStatus, setBridgeStatus] = useState<'checking' | 'connected' | 'disconnected' | 'error'>('disconnected');

  // Generate installation command
  const generateCommandMutation = api.bridgeManagement.generateInstallationCommand.useMutation({
    onSuccess: (data) => {
      setInstallationCommand(data.command);
      toast.success("Installation command generated successfully");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to generate installation command");
    },
  });

  // Get bridge deployment status
  const { data: bridgeDeployment, refetch: refetchBridgeStatus } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId },
    {
      enabled: !!gymId,
      refetchInterval: isMonitoringInstallation ? 5000 : false, // Poll every 5 seconds during installation
      onSuccess: (data) => {
        if (data.deployment) {
          const status = data.deployment.status;
          if (status === 'active') {
            setBridgeStatus('connected');
            if (isMonitoringInstallation) {
              setIsMonitoringInstallation(false);
              toast.success("Bridge connected successfully!");
              onInstallationComplete?.();
            }
          } else if (status === 'error') {
            setBridgeStatus('error');
          } else {
            setBridgeStatus('disconnected');
          }
        }
      }
    }
  );

  // Get installation command status and logs
  const { data: commandStatus } = api.bridgeManagement.getInstallationCommandStatus.useQuery(
    { gymId },
    {
      enabled: !!gymId && isMonitoringInstallation,
      refetchInterval: isMonitoringInstallation ? 3000 : false, // Poll every 3 seconds for logs
      onSuccess: (data) => {
        if (data.commands && data.commands.length > 0) {
          const latestCommand = data.commands[0];
          if (latestCommand && latestCommand.logs && latestCommand.logs.length > 0) {
            const progressData = latestCommand.logs.map(log => ({
              step: log.step,
              status: log.status as 'STARTED' | 'COMPLETED' | 'FAILED',
              message: log.message,
              timestamp: new Date(log.timestamp)
            }));
            setInstallationProgress(progressData);
          }
        }
      }
    }
  );

  // Generate command on component mount
  useEffect(() => {
    if (gymId && !installationCommand) {
      generateCommandMutation.mutate({ gymId });
    }
  }, [gymId]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
      
      // Start monitoring installation after copying
      setIsMonitoringInstallation(true);
      setBridgeStatus('checking');
      
      // Show instructions after copying
      showPostCopyInstructions();
    } catch (err) {
      console.error('Failed to copy text: ', err);
      toast.error("Failed to copy command to clipboard");
    }
  };

  const showPostCopyInstructions = () => {
    setShowInstructions(true);
    // Auto-hide after 60 seconds (increased for installation time)
    setTimeout(() => setShowInstructions(false), 60000);
  };

  const regenerateCommand = () => {
    generateCommandMutation.mutate({ gymId });
  };

  const getProgressPercentage = () => {
    if (installationProgress.length === 0) return 0;
    
    const steps = ['VALIDATION', 'PREREQUISITES', 'DOWNLOAD', 'INSTALLATION', 'CONFIGURATION', 'SERVICE_SETUP', 'CONNECTION_TEST'];
    const completedSteps = installationProgress.filter(p => p.status === 'COMPLETED').length;
    return Math.round((completedSteps / steps.length) * 100);
  };

  const getStepIcon = (step: string, status: 'STARTED' | 'COMPLETED' | 'FAILED') => {
    if (status === 'FAILED') return <XCircle className="h-4 w-4 text-red-500" />;
    if (status === 'COMPLETED') return <CheckCircle className="h-4 w-4 text-green-500" />;
    
    switch (step) {
      case 'VALIDATION': return <Shield className="h-4 w-4 text-blue-500" />;
      case 'PREREQUISITES': return <Settings className="h-4 w-4 text-orange-500" />;
      case 'DOWNLOAD': return <Download className="h-4 w-4 text-purple-500" />;
      case 'INSTALLATION': return <Rocket className="h-4 w-4 text-green-500" />;
      case 'CONFIGURATION': return <Settings className="h-4 w-4 text-blue-500" />;
      case 'SERVICE_SETUP': return <Play className="h-4 w-4 text-indigo-500" />;
      case 'CONNECTION_TEST': return <Wifi className="h-4 w-4 text-green-500" />;
      default: return <Loader2 className="h-4 w-4 text-gray-500 animate-spin" />;
    }
  };

  const getBridgeStatusBadge = () => {
    switch (bridgeStatus) {
      case 'connected':
        return <Badge variant="success" className="bg-green-100 text-green-800"><Wifi className="h-3 w-3 mr-1" />Connected</Badge>;
      case 'checking':
        return <Badge variant="secondary"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Checking...</Badge>;
      case 'error':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Error</Badge>;
      default:
        return <Badge variant="outline"><AlertCircle className="h-3 w-3 mr-1" />Not Connected</Badge>;
    }
  };

  // Show post-copy instructions and real-time progress when command is copied
  if (showInstructions) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white">Command Copied!</h2>
          <p className="text-green-300">Now run the command in Administrator PowerShell</p>
          <div className="flex items-center justify-center gap-2">
            <span className="text-sm text-gray-300">Bridge Status:</span>
            {getBridgeStatusBadge()}
          </div>
        </div>

        {/* Real-time Installation Progress */}
        {isMonitoringInstallation && installationProgress.length > 0 && (
          <Card className="bg-gray-900/50 border-gray-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                Installation Progress
              </CardTitle>
              <CardDescription>
                Real-time progress from your PowerShell installation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-300">Overall Progress</span>
                  <span className="text-white">{getProgressPercentage()}%</span>
                </div>
                <Progress value={getProgressPercentage()} className="h-2" />
              </div>
              
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {installationProgress.map((progress, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-gray-800/50 rounded-lg">
                    {getStepIcon(progress.step, progress.status)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-white capitalize">
                          {progress.step.toLowerCase().replace('_', ' ')}
                        </p>
                        <Badge 
                          variant={progress.status === 'COMPLETED' ? 'success' : progress.status === 'FAILED' ? 'destructive' : 'secondary'}
                          className="text-xs"
                        >
                          {progress.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-300 mt-1">{progress.message}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {progress.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="bg-blue-900/20 border-blue-500/30">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Terminal className="h-5 w-5" />
              Installation Steps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">1</div>
                  <div>
                    <p className="text-white font-medium">Open Administrator PowerShell</p>
                    <p className="text-sm text-gray-300">Right-click Start → "Terminal (Admin)"</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">2</div>
                  <div>
                    <p className="text-white font-medium">Paste and run command</p>
                    <p className="text-sm text-gray-300">Press Ctrl+V and then Enter</p>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">3</div>
                  <div>
                    <p className="text-white font-medium">Monitor progress</p>
                    <p className="text-sm text-gray-300">Watch real-time updates above</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">✓</div>
                  <div>
                    <p className="text-white font-medium">Bridge connects automatically</p>
                    <p className="text-sm text-gray-300">Status updates in real-time</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {bridgeStatus === 'connected' && (
          <Alert className="border-green-500 bg-green-900/20">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Installation Complete!</strong>
              <br />
              Your bridge is now connected and ready to use. You can close this installer.
            </AlertDescription>
          </Alert>
        )}

        {bridgeStatus === 'error' && (
          <Alert className="border-red-500 bg-red-900/20">
            <XCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Installation Error</strong>
              <br />
              There was an issue with the installation. Please check the PowerShell output for details.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex justify-center gap-3">
          <Button 
            onClick={() => setShowInstructions(false)}
            variant="outline"
          >
            Back to Installer
          </Button>
          {bridgeStatus === 'connected' && onClose && (
            <Button onClick={onClose} className="bg-green-600 hover:bg-green-700">
              Close Installer
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-4">
          <h2 className="text-xl md:text-2xl font-bold text-white">Enhanced Bridge Installer</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(`/admin/gyms/${gymId}/bridge/help`, '_blank')}
            className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
          >
            <HelpCircle className="h-4 w-4 mr-2" />
            Help & Documentation
            <ExternalLink className="h-3 w-3 ml-2" />
          </Button>
        </div>
        <p className="text-sm md:text-base text-gray-300">
          Secure, automated installation with real-time progress tracking
        </p>
        <div className="flex items-center justify-center gap-2">
          <span className="text-sm text-gray-300">Current Status:</span>
          {getBridgeStatusBadge()}
        </div>
      </div>

      {/* Command Generation Status */}
      {generateCommandMutation.isPending && (
        <Card className="bg-blue-900/20 border-blue-500/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
              <span className="text-white">Generating secure installation command...</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Installation Card */}
      {installationCommand && (
        <Card className="bg-gradient-to-r from-green-900/20 to-blue-900/20 border-green-500/30">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-3 text-lg md:text-xl">
              <Zap className="h-5 w-5 md:h-6 md:w-6 text-green-400" />
              Secure Installation Command
              <Badge className="bg-green-600 text-white text-xs">Enhanced</Badge>
            </CardTitle>
            <CardDescription className="text-sm md:text-base">
              Cryptographically signed command with automatic configuration and monitoring
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Features Grid - Responsive */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-800/50 rounded-lg p-3 md:p-4 text-center">
                <Shield className="h-6 w-6 md:h-8 md:w-8 mx-auto text-green-400 mb-2" />
                <h3 className="font-semibold text-white mb-1 text-sm md:text-base">Secure & Signed</h3>
                <p className="text-xs md:text-sm text-gray-300">Cryptographic validation</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-3 md:p-4 text-center">
                <CheckCircle className="h-6 w-6 md:h-8 md:w-8 mx-auto text-blue-400 mb-2" />
                <h3 className="font-semibold text-white mb-1 text-sm md:text-base">Real-time Tracking</h3>
                <p className="text-xs md:text-sm text-gray-300">Live installation progress</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-3 md:p-4 text-center">
                <Rocket className="h-6 w-6 md:h-8 md:w-8 mx-auto text-purple-400 mb-2" />
                <h3 className="font-semibold text-white mb-1 text-sm md:text-base">Auto-Connect</h3>
                <p className="text-xs md:text-sm text-gray-300">Instant platform connection</p>
              </div>
            </div>

            {/* Command Expiration Warning */}
            {installationCommand.expiresAt && (
              <Alert className="border-orange-500/20 bg-orange-500/10">
                <Clock className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  <strong>Command expires:</strong> {new Date(installationCommand.expiresAt).toLocaleString()}
                  <br />
                  <span className="text-xs text-gray-400">Generate a new command if this one has expired</span>
                </AlertDescription>
              </Alert>
            )}

            {/* Installation Command */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base md:text-lg font-semibold text-white">Installation Command:</h3>
                <Button
                  onClick={regenerateCommand}
                  variant="outline"
                  size="sm"
                  disabled={generateCommandMutation.isPending}
                  className="text-xs md:text-sm"
                >
                  {generateCommandMutation.isPending ? (
                    <Loader2 className="h-3 w-3 md:h-4 md:w-4 animate-spin mr-1" />
                  ) : (
                    <RefreshCw className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                  )}
                  Regenerate
                </Button>
              </div>
              <div className="relative">
                <div className="bg-black rounded-lg p-3 md:p-4 font-mono text-xs md:text-sm text-green-300 border border-gray-600 overflow-x-auto">
                  <pre className="whitespace-pre-wrap break-all">
                    {installationCommand.powershellCommand}
                  </pre>
                </div>
                <Button
                  onClick={() => copyToClipboard(installationCommand.powershellCommand)}
                  className="absolute top-2 right-2 bg-green-600 hover:bg-green-700"
                  size="sm"
                  disabled={!installationCommand.powershellCommand}
                >
                  {copied ? <Check className="h-3 w-3 md:h-4 md:w-4" /> : <Copy className="h-3 w-3 md:h-4 md:w-4" />}
                  <span className="hidden md:inline ml-1">
                    {copied ? 'Copied! Run in PowerShell' : 'Copy Command'}
                  </span>
                </Button>
              </div>
            </div>

            {/* Installation Steps */}
            <Alert className="border-blue-500/20 bg-blue-500/10">
              <Terminal className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-3">
                  <p className="font-medium text-sm md:text-base">Quick Installation (2-3 minutes):</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs md:text-sm">
                    <li>Copy the command above</li>
                    <li>Open PowerShell as Administrator</li>
                    <li>Paste and run the command</li>
                    <li>Monitor real-time progress in this interface</li>
                    <li>Bridge connects automatically when complete</li>
                  </ol>
                </div>
              </AlertDescription>
            </Alert>

            {/* What It Does - Responsive Grid */}
            <div className="bg-gray-800/30 rounded-lg p-3 md:p-4">
              <h3 className="font-semibold text-white mb-3 text-sm md:text-base">Automated Installation Process:</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs md:text-sm text-gray-300">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                  <span>Validates system requirements</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                  <span>Downloads latest bridge software</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                  <span>Configures secure connection</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                  <span>Installs Windows service</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                  <span>Starts bridge automatically</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                  <span>Reports status to platform</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Requirements - Responsive */}
      <Card className="bg-gray-800 border-gray-600">
        <CardHeader>
          <CardTitle className="text-white text-base md:text-lg">System Requirements & Features</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div>
              <h4 className="font-semibold text-white mb-2 text-sm md:text-base">Requirements:</h4>
              <ul className="space-y-1 text-xs md:text-sm text-gray-300">
                <li>• Windows 10/11 (64-bit)</li>
                <li>• Administrator privileges</li>
                <li>• Internet connection</li>
                <li>• 100MB free disk space</li>
                <li>• PowerShell 5.1 or later</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2 text-sm md:text-base">Features:</h4>
              <ul className="space-y-1 text-xs md:text-sm text-gray-300">
                <li>• Real-time member check-ins</li>
                <li>• Device discovery & management</li>
                <li>• QR code & web portal support</li>
                <li>• Analytics & reporting</li>
                <li>• Automatic updates</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-center gap-3">
        {onClose && (
          <Button onClick={onClose} variant="outline" className="w-full sm:w-auto">
            Close Installer
          </Button>
        )}
        <Button 
          onClick={() => refetchBridgeStatus()} 
          variant="outline"
          className="w-full sm:w-auto"
          disabled={bridgeStatus === 'checking'}
        >
          {bridgeStatus === 'checking' ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Check Status
        </Button>
      </div>
    </div>
  );
}