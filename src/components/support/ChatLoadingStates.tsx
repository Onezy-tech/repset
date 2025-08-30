"use client";

import React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  MessageCircle, 
  RefreshCw, 
  AlertCircle,
  Wifi,
  Loader2
} from "lucide-react";

export const ChatLoadingSkeleton: React.FC = () => {
  return (
    <Card className="h-[600px] flex flex-col">
      {/* Header Skeleton */}
      <CardHeader className="flex-shrink-0 border-b">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex items-center space-x-2">
            <Skeleton className="h-6 w-20" />
          </div>
        </div>
      </CardHeader>

      {/* Messages Skeleton */}
      <CardContent className="flex-1 flex flex-col p-6 space-y-4">
        {/* Message skeletons */}
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex max-w-[70%] ${i % 2 === 0 ? 'flex-row-reverse' : 'flex-row'}`}>
              <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
              <div className={`mx-3 space-y-2 ${i % 2 === 0 ? 'text-right' : 'text-left'}`}>
                <div className={`flex items-center space-x-2 ${i % 2 === 0 ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-4 w-10" />
                </div>
                <Skeleton className={`h-16 ${i % 2 === 0 ? 'w-32' : 'w-40'} rounded-lg`} />
              </div>
            </div>
          </div>
        ))}
      </CardContent>

      {/* Input Skeleton */}
      <div className="flex-shrink-0 p-4 border-t">
        <div className="flex items-end space-x-2">
          <Skeleton className="flex-1 h-10 rounded-lg" />
          <Skeleton className="h-10 w-10 rounded-lg" />
          <Skeleton className="h-10 w-16 rounded-lg" />
        </div>
      </div>
    </Card>
  );
};

interface ChatErrorStateProps {
  error?: any;
  onRetry?: () => void;
  title?: string;
  description?: string;
}

export const ChatErrorState: React.FC<ChatErrorStateProps> = ({
  error,
  onRetry,
  title = "Unable to load chat",
  description
}) => {
  const getErrorMessage = () => {
    if (description) return description;
    if (error?.message) return error.message;
    return "There was a problem loading the chat. Please try again.";
  };

  return (
    <Card className="h-[600px] flex flex-col">
      <CardContent className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-red-600" />
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {title}
        </h3>
        
        <p className="text-sm text-gray-600 mb-6 max-w-md">
          {getErrorMessage()}
        </p>
        
        {onRetry && (
          <Button onClick={onRetry} className="flex items-center space-x-2">
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export const EmptyMessagesState: React.FC = () => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
      <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
        <MessageCircle className="w-8 h-8 text-blue-600" />
      </div>
      
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        No messages yet
      </h3>
      
      <p className="text-sm text-gray-600 max-w-md">
        Start the conversation by sending a message below. Your support team will be notified and respond as soon as possible.
      </p>
    </div>
  );
};

interface ConnectionErrorStateProps {
  onReconnect?: () => void;
}

export const ConnectionErrorState: React.FC<ConnectionErrorStateProps> = ({
  onReconnect
}) => {
  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
            <Wifi className="w-4 h-4 text-yellow-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-yellow-800">
              Connection lost
            </p>
            <p className="text-xs text-yellow-700">
              Messages may not update in real-time
            </p>
          </div>
        </div>
        
        {onReconnect && (
          <Button
            size="sm"
            variant="outline"
            onClick={onReconnect}
            className="border-yellow-300 text-yellow-700 hover:bg-yellow-100"
          >
            <RefreshCw className="w-3 h-3 mr-1" />
            Reconnect
          </Button>
        )}
      </div>
    </div>
  );
};

// Loading state for ticket list
export const TicketListLoadingSkeleton: React.FC = () => {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <Card key={i} className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-2">
              <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <Skeleton className="h-8 w-24" />
          </div>
        </Card>
      ))}
    </div>
  );
};

// Loading state for message sending
export const MessageSendingIndicator: React.FC = () => {
  return (
    <div className="flex justify-end mb-4">
      <div className="flex max-w-[70%] flex-row-reverse">
        <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
        <div className="mx-3 text-right space-y-2">
          <div className="flex items-center space-x-2 flex-row-reverse space-x-reverse">
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-4 w-10" />
          </div>
          <div className="bg-blue-600 text-white rounded-lg px-4 py-2 flex items-center space-x-2">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span className="text-sm">Sending...</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Loading state for file upload
export const FileUploadLoadingState: React.FC<{ fileName: string }> = ({ fileName }) => {
  return (
    <div className="border rounded-lg p-3 bg-blue-50 border-blue-200">
      <div className="flex items-center space-x-3">
        <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-blue-900 truncate">
            Uploading {fileName}...
          </p>
          <div className="w-full bg-blue-200 rounded-full h-2 mt-1">
            <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }} />
          </div>
        </div>
      </div>
    </div>
  );
};

// Generic loading overlay
export const LoadingOverlay: React.FC<{ message?: string }> = ({ 
  message = "Loading..." 
}) => {
  return (
    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="flex flex-col items-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-sm text-gray-600">{message}</p>
      </div>
    </div>
  );
};

export default {
  ChatLoadingSkeleton,
  ChatErrorState,
  EmptyMessagesState,
  ConnectionErrorState,
  TicketListLoadingSkeleton,
  MessageSendingIndicator,
  FileUploadLoadingState,
  LoadingOverlay
};