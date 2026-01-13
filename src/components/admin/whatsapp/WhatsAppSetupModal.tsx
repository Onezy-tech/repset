"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/trpc";
import { CheckCircle, Loader2, MessageCircle, QrCode, RefreshCw, Smartphone, Wifi } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

interface WhatsAppSetupModalProps {
    isOpen: boolean;
    onClose: () => void;
    gymId: string;
}

type SetupStep = 'credentials' | 'connection' | 'connected';

interface SetupState {
    step: SetupStep;
    isLoading: boolean;
    isInitializing: boolean;
    error?: string;
    qrCode?: string;
    clientName?: string;
}

export default function WhatsAppSetupModal({
    isOpen,
    onClose,
    gymId,
}: WhatsAppSetupModalProps) {
    const router = useRouter();
    const [setupState, setSetupState] = useState<SetupState>({
        step: 'credentials',
        isLoading: false,
        isInitializing: true,
    });

    // Refs to prevent multiple simultaneous queries
    const isInitializingRef = useRef(false);
    const lastQrCodeRef = useRef<string | undefined>();
    const connectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

    // API mutations
    const setupCredentialsMutation = api.admin.whatsapp.setupCredentials.useMutation();
    const disconnectMutation = api.admin.whatsapp.disconnect.useMutation();

    // API queries
    const {
        data: credentialsData,
        refetch: refetchCredentials
    } = api.admin.whatsapp.getCredentials.useQuery(
        { gymId },
        { enabled: isOpen }
    );

    const {
        data: connectionData,
        refetch: refetchConnection
    } = api.admin.whatsapp.getConnectionStatus.useQuery(
        { gymId },
        {
            enabled: false, // We'll manually control when this runs
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
        }
    );

    // Initialize setup state when modal opens
    useEffect(() => {
        if (isOpen && !isInitializingRef.current) {
            initializeSetupState();
        }

        // Cleanup on modal close
        if (!isOpen) {
            clearConnectionPolling();
            isInitializingRef.current = false;
            lastQrCodeRef.current = undefined;
        }
    }, [isOpen, credentialsData]);

    // Only start polling when explicitly requested during setup
    useEffect(() => {
        if (setupState.step === 'connection' && isOpen && setupState.isLoading) {
            startConnectionPolling();
        } else {
            clearConnectionPolling();
        }

        return () => clearConnectionPolling();
    }, [setupState.step, setupState.isLoading, isOpen]);

    const clearConnectionPolling = () => {
        if (connectionIntervalRef.current) {
            clearInterval(connectionIntervalRef.current);
            connectionIntervalRef.current = null;
        }
    };

    const startConnectionPolling = () => {
        clearConnectionPolling();

        const pollConnection = async () => {
            try {
                const result = await refetchConnection();
                if (result.data?.success) {
                    const { ready, qr, name } = result.data.data;

                    if (ready && name) {
                        clearConnectionPolling();
                        setSetupState(prev => ({
                            ...prev,
                            step: 'connected',
                            clientName: name,
                            qrCode: undefined,
                            isLoading: false,
                        }));
                        toast.success(`WhatsApp connected as ${name}!`);
                    } else if (qr) {
                        // Update QR code if it's different OR if we don't have one yet
                        if (qr !== lastQrCodeRef.current) {
                            lastQrCodeRef.current = qr;
                            setSetupState(prev => ({
                                ...prev,
                                qrCode: qr,
                            }));
                        }
                    }
                }
            } catch (error) {
                process.env.NODE_ENV === "development" && console.error('Error polling connection status:', error);
            }
        };

        // Initial poll
        pollConnection();

        // Set up interval for subsequent polls (every 5 seconds for better responsiveness)
        connectionIntervalRef.current = setInterval(pollConnection, 5000);
    };

    const initializeSetupState = async () => {
        if (isInitializingRef.current) return; // Prevent multiple simultaneous initializations

        try {
            isInitializingRef.current = true;
            setSetupState(prev => ({ ...prev, isInitializing: true }));

            // Check if credentials exist
            const hasCredentials = credentialsData?.success && credentialsData.data.hasCredentials;

            if (!hasCredentials) {
                setSetupState({
                    step: 'credentials',
                    isLoading: false,
                    isInitializing: false,
                });
                return;
            }

            // Check connection status once
            const connectionResult = await refetchConnection();
            if (connectionResult.data?.success) {
                const { ready, name, qr } = connectionResult.data.data;

                if (ready && name) {
                    setSetupState({
                        step: 'connected',
                        isLoading: false,
                        isInitializing: false,
                        clientName: name,
                    });
                } else {
                    // Store initial QR code if available
                    if (qr) {
                        lastQrCodeRef.current = qr;
                    }
                    setSetupState({
                        step: 'connection',
                        isLoading: false,
                        isInitializing: false,
                        qrCode: qr,
                    });
                }
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && console.error('Error initializing setup state:', error);
            setSetupState({
                step: 'credentials',
                isLoading: false,
                isInitializing: false,
                error: 'Failed to check WhatsApp status',
            });
        } finally {
            isInitializingRef.current = false;
        }
    };

    const handleGenerateCredentials = async () => {
        setSetupState(prev => ({ ...prev, isLoading: true, error: undefined }));

        try {
            const result = await setupCredentialsMutation.mutateAsync({ gymId });

            if (result.success) {
                toast.success("WhatsApp credentials generated successfully!");
                await refetchCredentials();

                // Wait a moment for the WhatsApp service to initialize the client
                await new Promise(resolve => setTimeout(resolve, 2000));

                // Fetch connection status to get QR code with retry logic
                let qr: string | undefined;
                let attempts = 0;
                const maxAttempts = 5;

                while (!qr && attempts < maxAttempts) {
                    const connectionResult = await refetchConnection();
                    qr = connectionResult.data?.success ? connectionResult.data.data.qr : undefined;

                    if (!qr && attempts < maxAttempts - 1) {
                        // Wait 2 seconds before retrying
                        await new Promise(resolve => setTimeout(resolve, 2000));
                    }
                    attempts++;
                }

                if (qr) {
                    lastQrCodeRef.current = qr;
                }

                setSetupState({
                    step: 'connection',
                    isLoading: true, // Start polling
                    isInitializing: false,
                    qrCode: qr,
                });

                if (!qr) {
                    toast.info('QR code is being generated, please wait...');
                }
            } else {
                throw new Error("Failed to generate credentials");
            }
        } catch (error: any) {
            process.env.NODE_ENV === "development" && console.error('Error generating credentials:', error);
            const errorMessage = error.message || "Failed to generate WhatsApp credentials";
            setSetupState(prev => ({
                ...prev,
                isLoading: false,
                error: errorMessage,
            }));
            toast.error(errorMessage);
        }
    };

    const handleDisconnect = async () => {
        setSetupState(prev => ({ ...prev, isLoading: true }));

        try {
            await disconnectMutation.mutateAsync({ gymId });
            toast.success("WhatsApp disconnected successfully");

            // Clear refs
            lastQrCodeRef.current = undefined;
            clearConnectionPolling();

            // Fetch fresh connection status to get new QR code
            const result = await refetchConnection();
            const qr = result.data?.success ? result.data.data.qr : undefined;

            if (qr) {
                lastQrCodeRef.current = qr;
            }

            // Stay in connection step with new QR code for reconnection
            setSetupState({
                step: 'connection',
                isLoading: true, // Start polling for new connection
                isInitializing: false,
                qrCode: qr,
            });
        } catch (error: any) {
            process.env.NODE_ENV === "development" && console.error('Error disconnecting WhatsApp:', error);
            toast.error(error.message || "Failed to disconnect WhatsApp");
            setSetupState(prev => ({ ...prev, isLoading: false }));
        }
    };

    const handleRefreshQR = async () => {
        setSetupState(prev => ({ ...prev, isLoading: true, qrCode: undefined }));
        lastQrCodeRef.current = undefined;

        try {
            const result = await refetchConnection();
            if (result.data?.success) {
                const { ready, name, qr } = result.data.data;

                // Check if connected
                if (ready && name) {
                    clearConnectionPolling();
                    setSetupState(prev => ({
                        ...prev,
                        step: 'connected',
                        clientName: name,
                        qrCode: undefined,
                        isLoading: false,
                    }));
                    toast.success(`WhatsApp connected as ${name}!`);
                } else if (qr) {
                    // Update with new QR code and restart polling
                    lastQrCodeRef.current = qr;
                    setSetupState(prev => ({
                        ...prev,
                        qrCode: qr,
                        isLoading: true, // Keep loading to trigger polling
                    }));
                    toast.success('QR code refreshed');
                } else {
                    setSetupState(prev => ({ ...prev, isLoading: false }));
                    toast.info('No QR code available, please try again');
                }
            } else {
                setSetupState(prev => ({ ...prev, isLoading: false }));
                toast.error('Failed to refresh QR code');
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && console.error('Error refreshing QR code:', error);
            toast.error('Failed to refresh QR code');
            setSetupState(prev => ({ ...prev, isLoading: false }));
        }
    };

    const handleCheckConnection = async () => {
        setSetupState(prev => ({ ...prev, isLoading: true }));

        try {
            const result = await refetchConnection();
            if (result.data?.success) {
                const { ready, name, qr } = result.data.data;

                if (ready && name) {
                    clearConnectionPolling();
                    setSetupState(prev => ({
                        ...prev,
                        step: 'connected',
                        clientName: name,
                        qrCode: undefined,
                        isLoading: false,
                    }));
                    toast.success(`WhatsApp connected as ${name}!`);
                } else {
                    // Update QR code if available and restart polling
                    if (qr && qr !== lastQrCodeRef.current) {
                        lastQrCodeRef.current = qr;
                        setSetupState(prev => ({
                            ...prev,
                            qrCode: qr,
                            isLoading: true, // Keep loading to trigger polling
                        }));
                        toast.info('Still waiting for WhatsApp connection...');
                    } else {
                        setSetupState(prev => ({
                            ...prev,
                            isLoading: true, // Keep loading to continue polling
                        }));
                        toast.info('Still waiting for WhatsApp connection...');
                    }
                }
            } else {
                setSetupState(prev => ({ ...prev, isLoading: false }));
                toast.error('Failed to check connection status');
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && console.error('Error checking connection:', error);
            toast.error('Failed to check connection status');
            setSetupState(prev => ({ ...prev, isLoading: false }));
        }
    };

    const handleComplete = () => {
        toast.success("WhatsApp setup completed! You can now send messages to members.");
        onClose();
        // Navigate to members page
        router.push(`/${gymId}/admin/management/members`);
    };

    const renderCredentialsStep = () => (
        <div className="space-y-6">
            <div className="text-center">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <MessageCircle className="w-8 h-8 text-blue-500" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">
                    Set up WhatsApp Integration
                </h3>
                <p className="text-gray-400 text-sm">
                    Generate your WhatsApp API credentials to start sending messages to members.
                </p>
            </div>

            {setupState.error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                    <p className="text-red-400 text-sm">{setupState.error}</p>
                </div>
            )}

            <Button
                onClick={handleGenerateCredentials}
                disabled={setupState.isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
                {setupState.isLoading ? (
                    <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating Credentials...
                    </>
                ) : (
                    <>
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Generate WhatsApp Credentials
                    </>
                )}
            </Button>
        </div>
    );

    const renderConnectionStep = () => (
        <div className="space-y-6">
            <div className="text-center">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center">
                    <QrCode className="w-8 h-8 text-green-500" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">
                    Connect Your WhatsApp
                </h3>
                <p className="text-gray-400 text-sm">
                    Scan the QR code below with your WhatsApp mobile app to connect your account.
                </p>
            </div>

            {setupState.qrCode ? (
                <div className="space-y-4">
                    <div className="flex justify-center">
                        <div className="p-4 bg-white rounded-lg">
                            <Image
                                src={setupState.qrCode}
                                alt="WhatsApp QR Code"
                                width={200}
                                height={200}
                                className="w-48 h-48"
                            />
                        </div>
                    </div>

                    <div className="text-center space-y-3">
                        <div className="flex items-center justify-center gap-2 text-blue-400">
                            <Smartphone className="w-4 h-4" />
                            <span className="text-sm">Waiting for WhatsApp connection...</span>
                        </div>
                        <p className="text-xs text-gray-500">
                            Open WhatsApp on your phone → Settings → Linked Devices → Link a Device
                        </p>
                        <div className="flex gap-2 justify-center">
                            <Button
                                onClick={handleRefreshQR}
                                disabled={setupState.isLoading}
                                variant="outline"
                                size="sm"
                                className="border-gray-600 text-gray-400 hover:bg-gray-800"
                            >
                                {setupState.isLoading ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                )}
                                Refresh QR
                            </Button>
                            <Button
                                onClick={handleCheckConnection}
                                disabled={setupState.isLoading}
                                variant="outline"
                                size="sm"
                                className="border-blue-600 text-blue-400 hover:bg-blue-600/10"
                            >
                                <Wifi className="w-4 h-4 mr-2" />
                                Check Status
                            </Button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin text-blue-500" />
                    <p className="text-gray-400">Loading QR code...</p>
                </div>
            )}
        </div>
    );

    const renderConnectedStep = () => (
        <div className="space-y-6">
            <div className="text-center">
                <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center">
                    <CheckCircle className="w-8 h-8 text-green-500" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">
                    WhatsApp Connected Successfully!
                </h3>
                <p className="text-gray-400 text-sm">
                    {setupState.clientName
                        ? `Connected as: ${setupState.clientName}`
                        : "Your WhatsApp account is now connected and ready to send messages."
                    }
                </p>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                <Wifi className="w-5 h-5 text-green-400" />
                <span className="text-green-400 text-sm font-medium">Connected</span>
            </div>

            <div className="flex gap-3">
                <Button
                    onClick={handleComplete}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                >
                    Go to Members
                </Button>
            </div>
        </div>
    );

    const renderInitializingStep = () => (
        <div className="space-y-6">
            <div className="text-center py-8">
                <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin text-blue-500" />
                <h3 className="text-lg font-semibold text-white mb-2">
                    Checking WhatsApp Status
                </h3>
                <p className="text-gray-400 text-sm">
                    Please wait while we check your WhatsApp integration status...
                </p>
            </div>
        </div>
    );

    const renderCurrentStep = () => {
        if (setupState.isInitializing) {
            return renderInitializingStep();
        }

        switch (setupState.step) {
            case 'credentials':
                return renderCredentialsStep();
            case 'connection':
                return renderConnectionStep();
            case 'connected':
                return renderConnectedStep();
            default:
                return renderCredentialsStep();
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-gray-900 border-gray-700">
                <DialogHeader>
                    <DialogTitle className="text-white">WhatsApp Integration</DialogTitle>
                    <DialogDescription className="text-gray-400">
                        Set up WhatsApp messaging for your gym members
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4">
                    {renderCurrentStep()}
                </div>
            </DialogContent>
        </Dialog>
    );
}