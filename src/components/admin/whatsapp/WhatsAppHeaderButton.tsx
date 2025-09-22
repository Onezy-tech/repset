"use client";

import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { api } from "@/trpc";
import { MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";

interface WhatsAppHeaderButtonProps {
    gymId: string;
    onSetupClick: () => void;
}

interface WhatsAppStatus {
    isConnected: boolean;
    hasCredentials: boolean;
    clientName?: string;
}

export default function WhatsAppHeaderButton({
    gymId,
    onSetupClick
}: WhatsAppHeaderButtonProps) {
    const [status, setStatus] = useState<WhatsAppStatus>({
        isConnected: false,
        hasCredentials: false,
    });

    // Query WhatsApp connection status
    const {
        data: connectionData,
        isLoading: connectionLoading,
        refetch: refetchConnection
    } = api.admin.whatsapp.getConnectionStatus.useQuery(
        { gymId },
        {
            refetchInterval: 5000, // Poll every 5 seconds
            refetchIntervalInBackground: false,
            retry: false,
        }
    );

    // Query credentials status
    const {
        data: credentialsData,
        isLoading: credentialsLoading
    } = api.admin.whatsapp.getCredentials.useQuery(
        { gymId },
        {
            retry: false,
        }
    );

    // Update status when data changes
    useEffect(() => {
        if (connectionData?.success && credentialsData?.success) {
            setStatus({
                isConnected: connectionData.data.ready || false,
                hasCredentials: credentialsData.data.hasCredentials || false,
                clientName: connectionData.data.name,
            });
        } else if (credentialsData?.success) {
            setStatus(prev => ({
                ...prev,
                hasCredentials: credentialsData.data.hasCredentials || false,
            }));
        }
    }, [connectionData, credentialsData]);

    // Determine button state and styling
    const getButtonState = () => {
        if (connectionLoading || credentialsLoading) {
            return {
                color: "text-gray-400",
                bgColor: "hover:bg-gray-800",
                tooltip: "Loading WhatsApp status...",
                indicator: "bg-gray-500",
            };
        }

        if (!status.hasCredentials) {
            return {
                color: "text-gray-400",
                bgColor: "hover:bg-gray-800",
                tooltip: "WhatsApp not configured",
                indicator: "bg-gray-500",
            };
        }

        if (status.isConnected) {
            return {
                color: "text-green-400 hover:text-green-300",
                bgColor: "hover:bg-gray-800",
                tooltip: status.clientName
                    ? `WhatsApp Connected (${status.clientName})`
                    : "WhatsApp Connected",
                indicator: "bg-green-500",
            };
        }

        return {
            color: "text-red-400 hover:text-red-300",
            bgColor: "hover:bg-gray-800",
            tooltip: "WhatsApp Disconnected - Click to connect",
            indicator: "bg-red-500",
        };
    };

    const buttonState = getButtonState();

    const handleClick = () => {
        // Refetch status before opening modal to ensure latest state
        refetchConnection();
        onSetupClick();
    };

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleClick}
                    aria-label="WhatsApp Status"
                    className={cn(
                        "relative",
                        buttonState.bgColor
                    )}
                    disabled={connectionLoading || credentialsLoading}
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
                {buttonState.tooltip}
            </TooltipContent>
        </Tooltip>
    );
}