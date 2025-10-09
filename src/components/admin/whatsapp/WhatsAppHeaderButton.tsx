"use client";

import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { api } from "@/trpc";
import { MessageCircle, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

interface WhatsAppHeaderButtonProps {
    gymId: string;
    onSetupClick: () => void;
}

interface WhatsAppStatus {
    isConnected: boolean;
    hasCredentials: boolean;
    clientName?: string;
    lastChecked?: Date;
}

export default function WhatsAppHeaderButton({
    gymId,
    onSetupClick
}: WhatsAppHeaderButtonProps) {
    const [status, setStatus] = useState<WhatsAppStatus>({
        isConnected: false,
        hasCredentials: false,
    });
    const [isManuallyChecking, setIsManuallyChecking] = useState(false);

    // Query WhatsApp connection status - NO automatic polling
    const {
        data: connectionData,
        isLoading: connectionLoading,
        refetch: refetchConnection
    } = api.admin.whatsapp.getConnectionStatus.useQuery(
        { gymId },
        {
            enabled: false, // Disable automatic fetching
            retry: false,
        }
    );

    // Query credentials status - only fetch once on mount
    const {
        data: credentialsData,
        isLoading: credentialsLoading
    } = api.admin.whatsapp.getCredentials.useQuery(
        { gymId },
        {
            retry: false,
            staleTime: 5 * 60 * 1000, // Consider fresh for 5 minutes
        }
    );

    // Initial status check on component mount
    useEffect(() => {
        if (credentialsData?.success) {
            checkConnectionStatus();
        }
    }, [credentialsData]);

    // Manual status check function
    const checkConnectionStatus = async () => {
        if (!credentialsData?.success || !credentialsData.data.hasCredentials) {
            setStatus(prev => ({
                ...prev,
                hasCredentials: false,
                isConnected: false,
                lastChecked: new Date(),
            }));
            return;
        }

        setIsManuallyChecking(true);
        try {
            const result = await refetchConnection();
            if (result.data?.success) {
                setStatus({
                    isConnected: result.data.data.ready || false,
                    hasCredentials: credentialsData.data.hasCredentials || false,
                    clientName: result.data.data.name,
                    lastChecked: new Date(),
                });
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error checking WhatsApp status:', error);
        } finally {
            setIsManuallyChecking(false);
        }
    };

    // Update status when data changes
    useEffect(() => {
        if (connectionData?.success && credentialsData?.success) {
            setStatus(prev => ({
                ...prev,
                isConnected: connectionData.data.ready || false,
                hasCredentials: credentialsData.data.hasCredentials || false,
                clientName: connectionData.data.name,
                lastChecked: new Date(),
            }));
        } else if (credentialsData?.success) {
            setStatus(prev => ({
                ...prev,
                hasCredentials: credentialsData.data.hasCredentials || false,
                lastChecked: new Date(),
            }));
        }
    }, [connectionData, credentialsData]);

    // Determine button state and styling
    const getButtonState = () => {
        const isLoading = connectionLoading || credentialsLoading || isManuallyChecking;

        if (isLoading) {
            return {
                color: "text-gray-400",
                bgColor: "hover:bg-gray-800",
                tooltip: "Checking WhatsApp status...",
                indicator: "bg-gray-500",
            };
        }

        if (!status.hasCredentials) {
            return {
                color: "text-gray-400",
                bgColor: "hover:bg-gray-800",
                tooltip: "WhatsApp not configured - Click to setup",
                indicator: "bg-gray-500",
            };
        }

        if (status.isConnected) {
            const lastCheckedText = status.lastChecked
                ? ` (Last checked: ${status.lastChecked.toLocaleTimeString()})`
                : '';
            return {
                color: "text-green-400 hover:text-green-300",
                bgColor: "hover:bg-gray-800",
                tooltip: status.clientName
                    ? `WhatsApp Connected (${status.clientName})${lastCheckedText}`
                    : `WhatsApp Connected${lastCheckedText}`,
                indicator: "bg-green-500",
            };
        }

        const lastCheckedText = status.lastChecked
            ? ` (Last checked: ${status.lastChecked.toLocaleTimeString()})`
            : '';
        return {
            color: "text-red-400 hover:text-red-300",
            bgColor: "hover:bg-gray-800",
            tooltip: `WhatsApp Disconnected - Click to connect${lastCheckedText}`,
            indicator: "bg-red-500",
        };
    };

    const buttonState = getButtonState();

    const handleClick = () => {
        // Check status before opening modal to ensure latest state
        checkConnectionStatus().then(() => {
            onSetupClick();
        });
    };

    const handleRightClick = (e: React.MouseEvent) => {
        e.preventDefault();
        checkConnectionStatus();
    };

    return (
        <div className="flex items-center gap-2">
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleClick}
                        onContextMenu={handleRightClick}
                        aria-label="WhatsApp Status"
                        className={cn(
                            "relative",
                            buttonState.bgColor
                        )}
                        disabled={connectionLoading || credentialsLoading || isManuallyChecking}
                    >
                        <MessageCircle
                            className={cn(
                                "h-5 w-5 transition-colors",
                                buttonState.color
                            )}
                        />

                        {/* Status indicator dot */}
                        <span
                            className={cn(
                                "absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-gray-900",
                                buttonState.indicator
                            )}
                            aria-hidden="true"
                        />
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <div className="text-center">
                        <div>{buttonState.tooltip}</div>
                        <div className="text-xs text-gray-400 mt-1">
                            Right-click to refresh status
                        </div>
                    </div>
                </TooltipContent>
            </Tooltip>

            {/* Manual refresh button */}
            {status.hasCredentials && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={checkConnectionStatus}
                            disabled={isManuallyChecking || connectionLoading}
                            className="h-8 w-8 text-gray-400 hover:text-gray-300 hover:bg-gray-800"
                        >
                            <RefreshCw
                                className={cn(
                                    "h-4 w-4 transition-all",
                                    isManuallyChecking && "animate-spin"
                                )}
                            />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        Check WhatsApp Status
                    </TooltipContent>
                </Tooltip>
            )}
        </div>
    );
}