"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertCircle, Check, Clock } from 'lucide-react';

export type MessageStatus = 'sending' | 'sent' | 'failed';

interface MessageStatusIndicatorProps {
  status: MessageStatus;
  errorMessage?: string;
  retryCount?: number;
  maxRetries?: number;
  onRetry?: () => void;
}

export const MessageStatusIndicator: React.FC<MessageStatusIndicatorProps> = ({
  status,
  errorMessage,
  retryCount = 0,
  maxRetries = 3,
  onRetry
}) => {
  const getStatusIcon = () => {
    switch (status) {
      case 'sending':
        return <Clock className="w-3 h-3 animate-pulse text-yellow-500" />;
      case 'sent':
        return <Check className="w-3 h-3 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-3 h-3 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'sending':
        return '⏳';
      case 'sent':
        return '✓';
      case 'failed':
        return '❌';
      default:
        return '';
    }
  };

  return (
    <div className="flex items-center space-x-1" data-testid="message-status-indicator">
      {getStatusIcon()}
      <span className="text-xs">{getStatusText()}</span>
      
      {status === 'failed' && onRetry && retryCount < maxRetries && (
        <Button
          size="sm"
          variant="ghost"
          onClick={onRetry}
          className="h-4 w-4 p-0 text-red-500 hover:text-red-700"
          title={`Retry (${retryCount}/${maxRetries})`}
        >
          <RefreshCw className="w-3 h-3" />
        </Button>
      )}
      
      {status === 'failed' && errorMessage && (
        <span className="text-xs text-red-500" title={errorMessage}>
          !
        </span>
      )}
    </div>
  );
};