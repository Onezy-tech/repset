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
import { CheckCircle, Loader2, MessageCircle, QrCode, Smartphone, Wifi, WifiOff } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
    });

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
            enabled: isOpen && setupState.step === 'connection',
            refetchInterval: setupState.step === 'connection' ? 3000 : false,
        }
    );

    // Initialize setup state when modal opens
    useEffect(() => {
        if (isOpen) {
            initializeSetupState();
        }
    }, [isOpen, credentialsData, connectionData]);

    // Update setup state based on connection status
    useEffect(() => {
        if (connectionData?.success && setupState.step === 'connection') {
            const { ready, qr, name } = connectionData.data;

            if (ready && name) {
                setSetupState(prev => ({
                    ...prev,
                    step: 'connected',
                    clientName: name,
                    qrCode: undefined,
                }));
            } else if (qr) {
                setSetupState(prev => ({
                    ...prev,
                    qrCode: qr,
                }));
            }
        }
    }, [connectionData, setupState.step]);

    const initializeSetupState = async () => {
        try {
            // Check if credentials exist
            const hasCredentials = credentialsData?.success && credentialsData.data.hasCredentials;

            if (!hasCredentials) {
                setSetupState({
                    step: 'credentials',
                    isLoading: false,
                });
                return;
            }

            // Check connection status
            const connectionResult = await refetchConnection();
            if (connectionResult.data?.success) {
                const { ready, name } = connectionResult.data.data;

                if (ready && name) {
                    setSetupState({
                        step: 'connected',
                        isLoading: false,
                        clientName: name,
                    });
                } else {
                    setSetupState({
                        step: 'connection',
                        isLoading: false,
                    });
                }
            }
        } catch (error) {
            console.error('Error initializing setup state:', error);
            setSetupState({
                step: 'credentials',
                isLoading: false,
                error: 'Failed to check WhatsApp status',
            });
        }
    };

    const handleGenerateCredentials = async () => {
        setSetupState(prev => ({ ...prev, isLoading: true, error: undefined }));

        try {
            const result = await setupCredentialsMutation.mutateAsync({ gymId });

            if (result.success) {
                toast.success("WhatsApp credentials generated successfully!");
                await refetchCredentials();
                setSetupState({
                    step: 'connection',
                    isLoading: false,
                });
            } else {
                throw new Error("Failed to generate credentials");
            }
        } catch (error: any) {
            console.error('Error generating credentials:', error);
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
            setSetupState({
                step: 'connection',
                isLoading: false,
            });
        } catch (error: any) {
            console.error('Error disconnecting WhatsApp:', error);
            toast.error(error.message || "Failed to disconnect WhatsApp");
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
                                src={`data:image/png;base64,${setupState.qrCode}`}
                                alt="WhatsApp QR Code"
                                width={200}
                                height={200}
                                className="w-48 h-48"
                            />
                        </div>
                    </div>

                    <div className="text-center space-y-2">
                        <div className="flex items-center justify-center gap-2 text-blue-400">
                            <Smartphone className="w-4 h-4" />
                            <span className="text-sm">Waiting for WhatsApp connection...</span>
                        </div>
                        <p className="text-xs text-gray-500">
                            Open WhatsApp on your phone → Settings → Linked Devices → Link a Device
                        </p>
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
                <Button
                    onClick={handleDisconnect}
                    variant="outline"
                    disabled={setupState.isLoading}
                    className="border-red-500/20 text-red-400 hover:bg-red-500/10"
                >
                    {setupState.isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <WifiOff className="w-4 h-4" />
                    )}
                </Button>
            </div>
        </div>
    );

    const renderCurrentStep = () => {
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