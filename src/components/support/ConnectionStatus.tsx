"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Wifi, 
  WifiOff, 
  Loader2, 
  AlertCircle,
  RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ConnectionStatus as ConnectionStatusType } from "@/hooks/useRealTimeMessages";

interface ConnectionStatusProps {
  status: ConnectionStatusType;
  onReconnect?: () => void;
  className?: string;
  showLabel?: boolean;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  status,
  onReconnect,
  className = "",
  showLabel = true
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'connected':
        return {
          icon: <Wifi className="w-3 h-3" />,
          label: 'Connected',
          variant: 'default' as const,
          className: 'bg-green-600 text-white border-green-600'
        };
      case 'connecting':
        return {
          icon: <Loader2 className="w-3 h-3 animate-spin" />,
          label: 'Connecting...',
          variant: 'secondary' as const,
          className: 'bg-yellow-100 text-yellow-800 border-yellow-300'
        };
      case 'disconnected':
        return {
          icon: <WifiOff className="w-3 h-3" />,
          label: 'Disconnected',
          variant: 'destructive' as const,
          className: 'bg-red-100 text-red-800 border-red-300'
        };
      case 'error':
        return {
          icon: <AlertCircle className="w-3 h-3" />,
          label: 'Connection Error',
          variant: 'destructive' as const,
          className: 'bg-red-100 text-red-800 border-red-300'
        };
      default:
        return {
          icon: <WifiOff className="w-3 h-3" />,
          label: 'Unknown',
          variant: 'secondary' as const,
          className: 'bg-gray-100 text-gray-800 border-gray-300'
        };
    }
  };

  const config = getStatusConfig();
  const canReconnect = status === 'disconnected' || status === 'error';

  if (status === 'connected' && !showLabel) {
    // When connected and label is hidden, show minimal indicator
    return (
      <div className={cn("flex items-center", className)}>
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
      </div>
    );
  }

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <Badge 
        variant={config.variant}
        className={cn("flex items-center space-x-1", config.className)}
      >
        {config.icon}
        {showLabel && <span className="text-xs">{config.label}</span>}
      </Badge>
      
      {canReconnect && onReconnect && (
        <Button
          size="sm"
          variant="outline"
          onClick={onReconnect}
          className="h-6 px-2 text-xs"
        >
          <RefreshCw className="w-3 h-3 mr-1" />
          Retry
        </Button>
      )}
    </div>
  );
};

export default ConnectionStatus;