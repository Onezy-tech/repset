"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { api } from "@/trpc";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Circle,
  Clock,
  Copy,
  Download,
  Monitor,
  Play,
  Settings,
  Terminal,
  Wifi
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface BridgeSetupWizardProps {
  gymId: string;
  onComplete?: () => void;
}

type SetupStep =
  | 'welcome'
  | 'prerequisites'
  | 'deployment'
  | 'installation'
  | 'connection'
  | 'complete';

export default function BridgeSetupWizard({ gymId, onComplete }: BridgeSetupWizardProps) {
  const [currentStep, setCurrentStep] = useState<SetupStep>('welcome');
  const [progress, setProgress] = useState(0);
  const [deploymentId, setDeploymentId] = useState<string>("");
  const [pairCode, setPairCode] = useState<string>("");
  const [installCommand, setInstallCommand] = useState<string>("");
  const [isWaiting, setIsWaiting] = useState(false);
  const [connectionAttempts, setConnectionAttempts] = useState(0);

  // Queries
  const { data: bridgeDeployment, refetch } = api.bridgeManagement.getBridgeDeployment.useQuery(
    { gymId },
    { enabled: currentStep === 'connection' }
  );

  // Mutations
  const createDeploymentMutation = api.bridgeManagement.createBridgeDeployment.useMutation({
    onSuccess: (data) => {
      setDeploymentId(data.deployment.id);
      // Pair codes are now managed through the new PairCode system
      // setPairCode will be handled by the new pair code generation API
      setCurrentStep('installation');
      setProgress(60);
      toast.success("Bridge deployment created successfully!");
    },
    onError: (error) => {
      toast.error(`Failed to create deployment: ${error.message}`);
    }
  });

  const generateInstallerMutation = api.bridgeManagement.generateInstaller.useMutation({
    onSuccess: (data) => {
      setInstallCommand(data.installer.command);
      toast.success("Installation command generated!");
    },
    onError: (error) => {
      toast.error(`Failed to generate installer: ${error.message}`);
    }
  });

  // Auto-check connection when waiting
  useEffect(() => {
    if (currentStep === 'connection' && isWaiting) {
      const interval = setInterval(() => {
        refetch();
        setConnectionAttempts(prev => prev + 1);
      }, 5000); // Check every 5 seconds

      return () => clearInterval(interval);
    }
    return () => { }; // Return empty cleanup function for other code paths
  }, [currentStep, isWaiting, refetch]);

  // Check if bridge connected
  useEffect(() => {
    if (bridgeDeployment?.deployment?.status === 'active' && isWaiting) {
      setCurrentStep('complete');
      setProgress(100);
      setIsWaiting(false);
      toast.success("🎉 Bridge connected successfully!");
      onComplete?.();
    }
  }, [bridgeDeployment, isWaiting, onComplete]);

  const steps = [
    { key: 'welcome', title: 'Step 1: Overview', description: 'What we\'ll set up together', number: 1 },
    { key: 'prerequisites', title: 'Step 2: Requirements', description: 'Check you have everything needed', number: 2 },
    { key: 'deployment', title: 'Step 3: Create Connection', description: 'Generate secure bridge credentials', number: 3 },
    { key: 'installation', title: 'Step 4: Install Software', description: 'Get command to run on your computer', number: 4 },
    { key: 'connection', title: 'Step 5: Connect Bridge', description: 'Wait for bridge to come online', number: 5 },
    { key: 'complete', title: '✅ Setup Complete!', description: 'Your gym is now connected', number: 6 }
  ];

  const getStepProgress = (step: SetupStep) => {
    const stepIndex = steps.findIndex(s => s.key === step);
    return Math.round((stepIndex / (steps.length - 1)) * 100);
  };

  const handleNext = () => {
    switch (currentStep) {
      case 'welcome':
        setCurrentStep('prerequisites');
        setProgress(20);
        break;
      case 'prerequisites':
        setCurrentStep('deployment');
        setProgress(40);
        break;
      case 'deployment':
        createDeploymentMutation.mutate({ gymId, platform: 'windows' });
        break;
      case 'installation':
        if (!installCommand) {
          generateInstallerMutation.mutate({
            gymId,
            format: 'powershell',
            platform: 'windows'
          });
        } else {
          setCurrentStep('connection');
          setProgress(80);
          setIsWaiting(true);
          setConnectionAttempts(0);
        }
        break;
      case 'connection':
        if (bridgeDeployment?.deployment?.status === 'active') {
          setCurrentStep('complete');
          setProgress(100);
        }
        break;
      default:
        break;
    }
  };

  const handlePrevious = () => {
    switch (currentStep) {
      case 'prerequisites':
        setCurrentStep('welcome');
        setProgress(0);
        break;
      case 'deployment':
        setCurrentStep('prerequisites');
        setProgress(20);
        break;
      case 'installation':
        setCurrentStep('deployment');
        setProgress(40);
        break;
      case 'connection':
        setCurrentStep('installation');
        setProgress(60);
        setIsWaiting(false);
        break;
      default:
        break;
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 'welcome':
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <Monitor className="h-16 w-16 text-blue-400 mx-auto" />
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Welcome to Bridge Setup
                </h3>
                <p className="text-gray-400">
                  This wizard will guide you through setting up the RepSet Bridge
                  to connect your gym's biometric devices to the cloud platform.
                </p>
              </div>
            </div>

            <div className="bg-gray-800 p-4 rounded-lg space-y-3">
              <h4 className="font-medium text-white">What you'll need:</h4>
              <ul className="space-y-2 text-sm text-gray-300">
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  A Windows computer at your gym location
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  Stable internet connection
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  Administrator access to the computer
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  About 5-10 minutes of your time
                </li>
              </ul>
            </div>

            <Alert className="border-blue-500/20 bg-blue-500/10">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Don't have biometric devices yet?</strong> No problem!
                The bridge also enables QR code check-ins, web portal access,
                and manual staff check-ins.
              </AlertDescription>
            </Alert>
          </div>
        );

      case 'prerequisites':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <Settings className="h-16 w-16 text-blue-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                System Prerequisites
              </h3>
              <p className="text-gray-400">
                Let's make sure your system is ready for the bridge installation.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-800 p-4 rounded-lg">
                <h4 className="font-medium text-white mb-3">System Requirements</h4>
                <div className="grid gap-3">
                  <div className="flex items-center justify-between p-2 bg-gray-700 rounded">
                    <span className="text-sm text-gray-300">Operating System</span>
                    <Badge variant="outline" className="text-green-400 border-green-400">
                      Windows 10/11
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-gray-700 rounded">
                    <span className="text-sm text-gray-300">Memory (RAM)</span>
                    <Badge variant="outline" className="text-green-400 border-green-400">
                      1GB+ Available
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-gray-700 rounded">
                    <span className="text-sm text-gray-300">Disk Space</span>
                    <Badge variant="outline" className="text-green-400 border-green-400">
                      50MB
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-gray-700 rounded">
                    <span className="text-sm text-gray-300">Internet Connection</span>
                    <Badge variant="outline" className="text-green-400 border-green-400">
                      Broadband
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="bg-gray-800 p-4 rounded-lg">
                <h4 className="font-medium text-white mb-3">Network Requirements</h4>
                <div className="space-y-2 text-sm text-gray-300">
                  <div className="flex items-center gap-2">
                    <Wifi className="h-4 w-4 text-blue-400" />
                    <span>Outbound HTTPS (port 443) access to repset.onezy.in</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wifi className="h-4 w-4 text-blue-400" />
                    <span>Local network access for device discovery (optional)</span>
                  </div>
                </div>
              </div>

              <Alert className="border-green-500/20 bg-green-500/10">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>All set!</strong> Your system meets the requirements.
                  Make sure you have administrator privileges to install the bridge software.
                </AlertDescription>
              </Alert>
            </div>
          </div>
        );

      case 'deployment':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <Play className="h-16 w-16 text-blue-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                Create Bridge Deployment
              </h3>
              <p className="text-gray-400">
                We'll create a secure deployment configuration for your gym.
              </p>
            </div>

            <div className="bg-gray-800 p-4 rounded-lg">
              <h4 className="font-medium text-white mb-3">What happens next:</h4>
              <div className="space-y-2 text-sm text-gray-300">
                <div className="flex items-center gap-2">
                  <Circle className="h-4 w-4 text-blue-400" />
                  <span>Generate unique device credentials for your gym</span>
                </div>
                <div className="flex items-center gap-2">
                  <Circle className="h-4 w-4 text-blue-400" />
                  <span>Create secure pair code for bridge installation</span>
                </div>
                <div className="flex items-center gap-2">
                  <Circle className="h-4 w-4 text-blue-400" />
                  <span>Configure cloud platform connection</span>
                </div>
              </div>
            </div>

            {deploymentId && (
              <Alert className="border-green-500/20 bg-green-500/10">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="font-medium">Deployment created successfully!</p>
                    <div className="grid gap-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span>Deployment ID:</span>
                        <code className="bg-gray-700 px-2 py-1 rounded text-xs">
                          {deploymentId.slice(-8)}
                        </code>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Pair Code:</span>
                        <div className="flex items-center gap-2">
                          <code className="bg-gray-700 px-2 py-1 rounded text-xs text-blue-400">
                            {pairCode}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(pairCode, "Pair Code")}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            )}
          </div>
        );

      case 'installation':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <Terminal className="h-16 w-16 text-blue-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                Install Bridge Software
              </h3>
              <p className="text-gray-400">
                Copy and run the installation command on your gym's computer.
              </p>
            </div>

            {!installCommand && (
              <div className="text-center">
                <Button
                  onClick={() => generateInstallerMutation.mutate({
                    gymId,
                    format: 'powershell',
                    platform: 'windows'
                  })}
                  disabled={generateInstallerMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {generateInstallerMutation.isPending ? (
                    <>
                      <Circle className="h-4 w-4 mr-2 animate-spin" />
                      Generating Installation Command...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Generate Installation Command
                    </>
                  )}
                </Button>
              </div>
            )}

            {installCommand && (
              <div className="space-y-4">
                <Card className="bg-gray-950 border-gray-700">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">Installation Command</CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(installCommand, "Installation command")}
                      >
                        <Copy className="h-4 w-4 mr-1" />
                        Copy
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <pre className="text-sm text-green-400 overflow-x-auto whitespace-pre-wrap bg-gray-900 p-3 rounded">
                      {installCommand}
                    </pre>
                  </CardContent>
                </Card>

                <Alert className="border-blue-500/20 bg-blue-500/10">
                  <Terminal className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-3">
                      <p className="font-medium">Installation Steps:</p>
                      <ol className="list-decimal list-inside space-y-2 text-sm">
                        <li>Copy the command above</li>
                        <li>Go to your gym's Windows computer</li>
                        <li>Right-click the Start button and select "Windows PowerShell (Admin)" or "Terminal (Admin)"</li>
                        <li>Paste the command and press Enter</li>
                        <li>Wait for the installation to complete (1-2 minutes)</li>
                        <li>Come back here and click "Bridge is Installed" below</li>
                      </ol>
                    </div>
                  </AlertDescription>
                </Alert>

                <div className="bg-gray-800 p-4 rounded-lg">
                  <h4 className="font-medium text-white mb-2">Troubleshooting</h4>
                  <div className="space-y-2 text-sm text-gray-300">
                    <p><strong>If you get an execution policy error:</strong></p>
                    <p>Run this command first: <code className="bg-gray-700 px-1 rounded">Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser</code></p>
                    <p><strong>If you don't have admin access:</strong></p>
                    <p>Ask your IT administrator to run the command, or run PowerShell as Administrator.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'connection':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <Wifi className="h-16 w-16 text-blue-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                Waiting for Bridge Connection
              </h3>
              <p className="text-gray-400">
                The bridge should connect automatically within 1-2 minutes.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-800 p-4 rounded-lg text-center">
                <Clock className="h-8 w-8 text-blue-400 mx-auto mb-2" />
                <p className="text-white font-medium">
                  Connection attempt {connectionAttempts + 1}
                </p>
                <p className="text-sm text-gray-400">
                  Checking every 5 seconds...
                </p>
              </div>

              <div className="bg-gray-800 p-4 rounded-lg">
                <h4 className="font-medium text-white mb-3">Current Status:</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">Bridge Status</span>
                    <Badge variant="outline" className={
                      bridgeDeployment?.deployment?.status === 'active'
                        ? 'text-green-400 border-green-400'
                        : 'text-yellow-400 border-yellow-400'
                    }>
                      {bridgeDeployment?.deployment?.status?.toUpperCase() || 'PENDING'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">Last Heartbeat</span>
                    <span className="text-sm text-white">
                      {bridgeDeployment?.deployment?.lastHeartbeat
                        ? new Date(bridgeDeployment.deployment.lastHeartbeat).toLocaleTimeString()
                        : 'Never'
                      }
                    </span>
                  </div>
                </div>
              </div>

              {connectionAttempts > 10 && (
                <Alert className="border-yellow-500/20 bg-yellow-500/10">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <p className="font-medium">Taking longer than expected?</p>
                      <p className="text-sm">
                        This might mean:
                      </p>
                      <ul className="text-sm list-disc list-inside space-y-1">
                        <li>The installation is still in progress</li>
                        <li>There's a firewall blocking the connection</li>
                        <li>The computer doesn't have internet access</li>
                      </ul>
                      <p className="text-sm">
                        You can continue waiting or check the computer where you ran the installation.
                      </p>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </div>
        );

      case 'complete':
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <CheckCircle className="h-16 w-16 text-green-400 mx-auto" />
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  🎉 Setup Complete!
                </h3>
                <p className="text-gray-400">
                  Your RepSet Bridge is now connected and operational.
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              <div className="bg-gray-800 p-4 rounded-lg">
                <h4 className="font-medium text-white mb-3">What's Working Now:</h4>
                <div className="space-y-2 text-sm text-gray-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-400" />
                    <span>Bridge connected to RepSet platform</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-400" />
                    <span>Real-time status monitoring</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-400" />
                    <span>Automatic device discovery running</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-400" />
                    <span>Member check-in systems active</span>
                  </div>
                </div>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-lg">
                <h4 className="font-medium text-white mb-2">Next Steps:</h4>
                <ul className="space-y-1 text-sm text-blue-200">
                  <li>• Connect biometric devices to your network (optional)</li>
                  <li>• Configure member access permissions</li>
                  <li>• Test QR code check-ins with the mobile app</li>
                  <li>• Monitor bridge analytics and performance</li>
                </ul>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Card className="bg-gray-900 border-gray-700 w-full max-w-5xl mx-auto">
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg sm:text-xl text-white">Bridge Setup Wizard</CardTitle>
            <CardDescription className="text-gray-300">
              Step {steps.findIndex(s => s.key === currentStep) + 1} of {steps.length}
            </CardDescription>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-sm text-gray-400 mb-1">
              {Math.round(progress)}% Complete
            </div>
            <Progress value={progress} className="w-32" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Step Indicators */}
        <div className="hidden sm:flex items-center justify-between mb-4">
          {steps.map((step, index) => {
            const isCompleted = steps.findIndex(s => s.key === currentStep) > index;
            const isCurrent = step.key === currentStep;

            return (
              <div key={step.key} className="flex items-center">
                <div className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                  ${isCompleted ? 'bg-green-600 text-white' : ''}
                  ${isCurrent ? 'bg-blue-600 text-white' : ''}
                  ${!isCompleted && !isCurrent ? 'bg-gray-600 text-gray-300' : ''}
                `}>
                  {isCompleted ? <CheckCircle className="h-4 w-4" /> : index + 1}
                </div>
                {index < steps.length - 1 && (
                  <div className={`
                    w-8 sm:w-12 h-0.5 ml-2
                    ${isCompleted ? 'bg-green-600' : 'bg-gray-600'}
                  `} />
                )}
              </div>
            );
          })}
        </div>

        {/* Mobile Step Indicator */}
        <div className="sm:hidden mb-4">
          <div className="flex items-center justify-between text-sm text-gray-400 mb-2">
            <span>Current Step</span>
            <span>{steps.findIndex(s => s.key === currentStep) + 1} of {steps.length}</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${((steps.findIndex(s => s.key === currentStep) + 1) / steps.length) * 100}%` }}
            />
          </div>
          <div className="text-center mt-2">
            <span className="text-sm font-medium text-blue-400">
              {steps.find(s => s.key === currentStep)?.title}
            </span>
          </div>
        </div>

        {/* Step Content */}
        <div className="min-h-96">
          {renderStepContent()}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between pt-6 border-t border-gray-700">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 'welcome' || currentStep === 'complete'}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          <div className="flex items-center gap-2">
            {currentStep === 'complete' ? (
              <Button
                onClick={onComplete}
                className="bg-green-600 hover:bg-green-700 flex items-center gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                Finish Setup
              </Button>
            ) : currentStep === 'installation' && installCommand ? (
              <Button
                onClick={handleNext}
                className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
              >
                <Wifi className="h-4 w-4" />
                Bridge is Installed
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                disabled={
                  createDeploymentMutation.isPending ||
                  generateInstallerMutation.isPending ||
                  (currentStep === 'connection' && bridgeDeployment?.deployment?.status !== 'active')
                }
                className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
              >
                {createDeploymentMutation.isPending && 'Creating Deployment...'}
                {generateInstallerMutation.isPending && 'Generating Command...'}
                {!createDeploymentMutation.isPending && !generateInstallerMutation.isPending && (
                  <>
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}