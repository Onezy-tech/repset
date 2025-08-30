"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  MessageCircle,
  RefreshCw,
  AlertCircle,
  Clock,
  WifiOff,
  Activity,
} from "lucide-react";

import { api } from "@/lib/api";
import { useOptimizedRealTime } from "@/hooks/useOptimizedRealTime";
import { useOptimisticMessages } from "@/hooks/useOptimisticMessages";
import { useMemoryManagement } from "@/hooks/useMemoryManagement";
import { useMessageCache } from "@/hooks/useMessageCache";
import {
  VirtualizedMessageList,
  useVirtualizedMessages,
} from "./VirtualizedMessageList";
import { LazyFileAttachmentDisplay } from "./LazyFileAttachment";
import { PerformanceMonitor, useRenderPerformance } from "./PerformanceMonitor";
import { MessageInput } from "./MessageInput";
import { ConnectionStatus } from "./ConnectionStatus";
import { TypingIndicator } from "./TypingIndicator";
import {
  ChatLoadingSkeleton,
  ChatErrorState,
  EmptyMessagesState,
  ConnectionErrorState,
} from "./ChatLoadingStates";
import {
  SupportNotifications,
  showErrorToast,
  showSuccessToast,
  useNotifications,
} from "./NotificationSystem";
import { SupportErrorBoundary, useErrorHandler } from "./ErrorHandling";
import { BatchMessageStatus } from "./BatchMessageStatus";
import { type MessageAttachment, MessageType } from "@/types/support";
import { EnhancedMessageItem } from "./EnhancedMessageItem";

interface UnifiedChatInterfaceProps {
  ticketId: string;
  currentUser: {
    id: string;
    name: string;
    email: string;
    imageUrl?: string;
    role: "SUPERADMIN" | "ADMIN" | "STAFF" | "MEMBER";
  };
  dashboardContext: string;
  gymId?: string;
  className?: string;
}

const UnifiedChatInterfaceInner: React.FC<UnifiedChatInterfaceProps> = ({
  ticketId,
  currentUser,
  dashboardContext,
  gymId,
  className = "",
}) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [showPerformanceMonitor, setShowPerformanceMonitor] = useState(false);
  const [enableVirtualization, setEnableVirtualization] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Performance monitoring
  const { startMeasurement, endMeasurement } = useRenderPerformance();

  // Fetch initial ticket data
  const {
    data: ticketData,
    isLoading,
    error,
    refetch,
  } = api.support.tickets.getById.useQuery({ ticketId });

  // Message caching for performance with error handling
  const messageCache = useMessageCache(ticketId, {
    maxSize: 2000,
    ttl: 3600000, // 1 hour
    enablePersistence: true,
    syncInterval: 30000,
  });

  // Transform messages to match expected Message type
  const transformedMessages = React.useMemo(() => {
    if (!ticketData?.data?.messages) return [];

    try {
      return ticketData.data.messages.map((message) => ({
        ...message,
        createdAt: message.createdAt instanceof Date 
          ? message.createdAt.toISOString() 
          : typeof message.createdAt === 'string' 
            ? message.createdAt 
            : new Date().toISOString(),
        editedAt: message.editedAt 
          ? (message.editedAt instanceof Date 
              ? message.editedAt.toISOString() 
              : message.editedAt)
          : undefined,
        editedBy: message.editedBy || undefined,
        senderName: message.sender?.name || "Unknown User",
        senderImageUrl: message.sender?.imageUrl || undefined,
        messageType: message.messageType as import("@/types/support").MessageType,
        replyToId: message.replyToId || undefined, // Convert null to undefined
        attachments:
          message.attachments?.map((attachment: any) => ({
            id: attachment.id,
            fileName: attachment.fileName,
            fileUrl: attachment.fileUrl,
            fileSize: attachment.fileSize,
            mimeType: attachment.mimeType,
            createdAt: attachment.createdAt 
              ? (attachment.createdAt instanceof Date 
                  ? attachment.createdAt.toISOString() 
                  : attachment.createdAt)
              : undefined,
          })) || [],
      }));
    } catch (error) {
      console.error("Error transforming messages:", error);
      return [];
    }
  }, [ticketData?.data?.messages]);

  // Memory management for long-running sessions with error handling
  const memoryManagement = useMemoryManagement(transformedMessages || [], {
    maxMessages: 1000,
    maxMemoryMB: 100,
    enableAutoCleanup: true,
    cleanupInterval: 300000, // 5 minutes
  });

  // Initialize optimistic messages with server data
  const optimisticMessagesResult = useOptimisticMessages(transformedMessages, {
    maxRetries: 3,
    retryDelay: 1000,
    autoRetry: false, // Manual retry only
  });

  // Safely destructure with error handling
  const {
    allMessages = [],
    addOptimisticMessage,
    confirmMessage,
    failMessage,
    retryMessage,
    addRealTimeMessage,
    updateMessage,
    removeMessage,
    failedMessages = [],
    sendingMessages = [],
    getMessageStatus,
    getRetryInfo,
    clearFailedMessages,
    cleanup,
  } = optimisticMessagesResult || {};

  // Optimized real-time messaging setup with error handling
  const realTimeResult = useOptimizedRealTime({
    ticketId,
    currentUserId: currentUser.id,
    onNewMessage: (message) => {
      try {
        if (addRealTimeMessage) {
          addRealTimeMessage(message);
          messageCache.setMessage(message);
          scrollToBottom();
        }
      } catch (error) {
        console.error("Error handling new message:", error);
      }
    },
    onMessageUpdated: (message) => {
      try {
        if (updateMessage) {
          updateMessage(message);
          messageCache.setMessage(message);
        }
      } catch (error) {
        console.error("Error handling message update:", error);
      }
    },
    onMessageDeleted: (messageId) => {
      try {
        if (removeMessage) {
          removeMessage(messageId);
          messageCache.removeMessage(messageId);
        }
      } catch (error) {
        console.error("Error handling message deletion:", error);
      }
    },
    enableHeartbeat: true,
    enableBatching: true,
    batchDelay: 100,
    maxReconnectAttempts: 5,
  });

  const { 
    connectionStatus = 'disconnected', 
    typingUsers = [], 
    sendTypingIndicator = () => {}, 
    reconnect = () => {} 
  } = realTimeResult || {};

  // Virtualized message list for performance with error handling
  const virtualizedMessages = useVirtualizedMessages(
    allMessages || [],
    600 // Container height
  );

  // Error handling hook
  const { handleError } = useErrorHandler();

  // Notification system
  const notifications = useNotifications();



  // Send message mutation with enhanced error handling
  const sendMessageMutation = api.support.messages.send.useMutation({
    onSuccess: (data) => {
      SupportNotifications.messageSent();
      console.log("Message sent successfully:", data);
    },
    onError: (error) => {
      handleError(error, "message sending");
      SupportNotifications.messageFailed();
    },
  });

  // Note: File upload is handled by the file upload service (e.g., UploadThing)
  // and the URLs are passed to the message send mutation

  // Handle scroll position and show/hide scroll button with proper throttling
  const scrollHandlerRef = useRef<NodeJS.Timeout | null>(null);
  
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    // Clear previous timeout
    if (scrollHandlerRef.current) {
      clearTimeout(scrollHandlerRef.current);
    }
    
    // Throttle scroll updates
    scrollHandlerRef.current = setTimeout(() => {
      const scrollArea = e.currentTarget;
      if (scrollArea) {
        const { scrollTop, scrollHeight, clientHeight } = scrollArea;
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
        setShowScrollButton(!isNearBottom && allMessages.length > 0);
      }
    }, 150); // Increased throttle to 150ms for better stability
  }, [allMessages.length]);
  
  // Cleanup scroll handler timeout on unmount
  useEffect(() => {
    return () => {
      if (scrollHandlerRef.current) {
        clearTimeout(scrollHandlerRef.current);
      }
    };
  }, []);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(
    (force = false) => {
      if (enableVirtualization) {
        // Handle virtualized scrolling
        return;
      }

      if (messagesEndRef.current) {
        // Only auto-scroll if user is near the bottom or force is true
        const scrollArea = scrollAreaRef.current;
        if (scrollArea && !force) {
          const { scrollTop, scrollHeight, clientHeight } = scrollArea;
          const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
          if (!isNearBottom) return; // Don't auto-scroll if user is reading older messages
        }

        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        setShowScrollButton(false);
      }
    },
    [enableVirtualization]
  );

  // Auto-scroll on new messages, but respect user's scroll position
  useEffect(() => {
    try {
      const messageCount = allMessages?.length || 0;
      if (messageCount > 0 && allMessages) {
        // Force scroll on first load or when user sends a message
        const lastMessage = allMessages[messageCount - 1];
        const isOwnMessage = lastMessage?.senderId === currentUser.id;
        
        // Use a timeout to prevent immediate re-renders
        const timeoutId = setTimeout(() => {
          scrollToBottom(isOwnMessage);
        }, 0);

        // Enable virtualization for large message counts
        if (messageCount > 100 && !enableVirtualization) {
          setEnableVirtualization(true);
        }

        return () => clearTimeout(timeoutId);
      }
    } catch (error) {
      console.error("Error in auto-scroll effect:", error);
    }
  }, [allMessages?.length, currentUser.id, enableVirtualization, scrollToBottom]);

  // Monitor connection status and show notifications
  useEffect(() => {
    let previousStatus = connectionStatus;

    if (previousStatus === "connected" && connectionStatus === "disconnected") {
      SupportNotifications.connectionLost();
    } else if (
      previousStatus !== "connected" &&
      connectionStatus === "connected"
    ) {
      SupportNotifications.connectionRestored();
    }

    previousStatus = connectionStatus;
  }, [connectionStatus]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Cleanup memory management
      memoryManagement.clearCache();

      // Cleanup message cache
      messageCache.clearCache();

      // Cleanup optimistic messages
      cleanup();
    };
  }, [memoryManagement, messageCache, cleanup]);

  // Handle retry for failed messages
  const handleRetryMessage = useCallback(
    async (tempId: string) => {
      if (!getRetryInfo || !retryMessage || !confirmMessage) {
        console.error("Retry functions not available");
        return;
      }

      const retryInfo = getRetryInfo(tempId);
      if (!retryInfo) return;

      // Find the failed message to get its content and attachments
      const failedMessage = failedMessages?.find((msg) => msg.tempId === tempId);
      if (!failedMessage) {
        console.warn(`Failed message with tempId ${tempId} not found`);
        return;
      }

      try {
        await retryMessage(tempId, async () => {
          const result = await sendMessageMutation.mutateAsync({
            ticketId,
            content: failedMessage.content || "",
            attachments: failedMessage.attachments,
          });

          if (!result.success || !result.data) {
            throw new Error("Failed to send message");
          }

          // Transform and confirm the message on successful retry
          const transformedMessage = {
            ...result.data,
            createdAt: result.data.createdAt instanceof Date 
              ? result.data.createdAt.toISOString() 
              : result.data.createdAt,
            editedAt: result.data.editedAt 
              ? (result.data.editedAt instanceof Date 
                  ? result.data.editedAt.toISOString() 
                  : result.data.editedAt)
              : undefined,
            editedBy: result.data.editedBy || undefined,
            senderName: result.data.sender?.name || "Unknown User",
            senderImageUrl: result.data.sender?.imageUrl || undefined,
            messageType: result.data
              .messageType as import("@/types/support").MessageType,
            replyToId: result.data.replyToId || undefined, // Convert null to undefined
            attachments:
              result.data.attachments?.map((attachment: any) => ({
                id: attachment.id,
                fileName: attachment.fileName,
                fileUrl: attachment.fileUrl,
                fileSize: attachment.fileSize,
                mimeType: attachment.mimeType,
                createdAt: attachment.createdAt 
                  ? (attachment.createdAt instanceof Date 
                      ? attachment.createdAt.toISOString() 
                      : attachment.createdAt)
                  : undefined,
              })) || [],
          };
          confirmMessage(tempId, transformedMessage);
        });
      } catch (error) {
        handleError(error, "message retry");
      }
    },
    [
      retryMessage,
      sendMessageMutation,
      ticketId,
      getRetryInfo,
      handleError,
      confirmMessage,
      failedMessages,
    ]
  );

  // Handle message sending with comprehensive error handling
  const handleSendMessage = useCallback(
    async (messageData: {
      content: string;
      attachments?: MessageAttachment[];
    }) => {
      if (!messageData.content.trim() && !messageData.attachments?.length) {
        showErrorToast(new Error("Please enter a message or attach a file"));
        return;
      }

      if (sendMessageMutation.isPending) {
        SupportNotifications.featureNotAvailable();
        return;
      }

      // Check connection status
      if (connectionStatus === "disconnected" || connectionStatus === "error") {
        SupportNotifications.connectionFailed(() => reconnect());
        return;
      }

      // Add optimistic message
      const tempId = addOptimisticMessage(
        {
          content: messageData.content,
          attachments: messageData.attachments,
          messageType: messageData.attachments?.length
            ? MessageType.ATTACHMENT
            : MessageType.TEXT,
        },
        currentUser.id,
        currentUser.name,
        currentUser.role
      );

      try {
        const result = await sendMessageMutation.mutateAsync({
          ticketId,
          content: messageData.content,
          attachments: messageData.attachments,
        });

        // Confirm the optimistic message
        if (result?.success && result.data) {
          // Transform the API response to match the expected Message type
          const transformedMessage = {
            ...result.data,
            createdAt: result.data.createdAt.toISOString(),
            editedAt: result.data.editedAt?.toISOString(),
            editedBy: result.data.editedBy || undefined,
            senderName: result.data.sender.name || "Unknown User",
            senderImageUrl: result.data.sender.imageUrl || undefined,
            messageType: result.data
              .messageType as import("@/types/support").MessageType,
            replyToId: result.data.replyToId || undefined, // Convert null to undefined
            attachments:
              result.data.attachments?.map((attachment: any) => ({
                id: attachment.id,
                fileName: attachment.fileName,
                fileUrl: attachment.fileUrl,
                fileSize: attachment.fileSize,
                mimeType: attachment.mimeType,
                createdAt: attachment.createdAt?.toISOString(),
              })) || [],
          };
          confirmMessage(tempId, transformedMessage);
        } else {
          throw new Error("Failed to send message");
        }
      } catch (error: any) {
        // Handle specific error types
        const errorMessage = error?.message || "Failed to send message";

        // Mark message as failed with error message
        failMessage(tempId, errorMessage);

        // Show appropriate error notification
        if (
          errorMessage.includes("network") ||
          errorMessage.includes("fetch")
        ) {
          SupportNotifications.connectionFailed(() =>
            handleRetryMessage(tempId)
          );
        } else if (
          errorMessage.includes("permission") ||
          errorMessage.includes("unauthorized")
        ) {
          SupportNotifications.accessDenied();
        } else if (
          errorMessage.includes("ticket") &&
          errorMessage.includes("closed")
        ) {
          showErrorToast(
            new Error("This ticket is closed and cannot receive new messages")
          );
        } else {
          SupportNotifications.messageFailed(() => handleRetryMessage(tempId));
        }

        handleError(error, "message sending");
        throw error;
      }
    },
    [
      sendMessageMutation,
      ticketId,
      addOptimisticMessage,
      confirmMessage,
      failMessage,
      currentUser,
      connectionStatus,
      handleRetryMessage,
    ]
  );

  // Handle file upload with comprehensive error handling
  const handleFileUpload = useCallback(
    async (files: File[]): Promise<MessageAttachment[]> => {
      if (files.length === 0) {
        return [];
      }

      // Validate files before upload
      const maxFileSize = 10 * 1024 * 1024; // 10MB
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "application/pdf",
        "text/plain",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];

      for (const file of files) {
        if (file.size > maxFileSize) {
          SupportNotifications.fileUploadTooLarge(file.name, "10MB");
          throw new Error(`File too large: ${file.name}`);
        }

        if (!allowedTypes.includes(file.type)) {
          SupportNotifications.fileTypeNotAllowed(file.name);
          throw new Error(`Invalid file type: ${file.type}`);
        }
      }

      setIsUploading(true);

      // Show upload started notification for each file
      files.forEach((file) => {
        SupportNotifications.fileUploadStarted(file.name);
      });

      try {
        // TODO: Implement actual file upload using your file upload service (e.g., UploadThing)
        // This is a placeholder implementation
        const uploadPromises = files.map(async (file) => {
          // Simulate file upload - replace with actual upload logic
          await new Promise((resolve) => setTimeout(resolve, 1000));

          // Return mock file data - replace with actual upload result
          return {
            fileName: file.name,
            fileUrl: `https://example.com/uploads/${file.name}`, // Replace with actual URL
            fileSize: file.size,
            mimeType: file.type,
          };
        });

        const uploadResults = await Promise.all(uploadPromises);

        // Show success notification for each file
        files.forEach((file) => {
          SupportNotifications.fileUploadSuccess(file.name);
        });

        return uploadResults.map((result, index) => ({
          id: `temp-${Date.now()}-${index}`,
          fileName: result.fileName,
          fileUrl: result.fileUrl,
          fileSize: result.fileSize,
          mimeType: result.mimeType,
        }));
      } catch (error: any) {
        handleError(error, "file upload");

        // Show specific error notifications
        files.forEach((file) => {
          SupportNotifications.fileUploadFailed(file.name, () => {
            // Retry logic could be implemented here
            console.log(`Retrying upload for ${file.name}`);
          });
        });

        throw error;
      } finally {
        setIsUploading(false);
      }
    },
    [ticketId]
  );

  // Handle connection retry
  const handleConnectionRetry = useCallback(() => {
    reconnect();
    toast.info("Attempting to reconnect...");
  }, [reconnect]);

  // Loading state
  if (isLoading) {
    return <ChatLoadingSkeleton />;
  }

  // Error state with specific error handling
  if (error || !ticketData?.data) {
    let errorTitle = "Unable to load ticket";
    let errorDescription =
      "There was a problem loading the ticket details. Please try again.";

    if (error) {
      if (
        error.message?.includes("not found") ||
        error.message?.includes("404")
      ) {
        errorTitle = "Ticket not found";
        errorDescription =
          "The ticket you're looking for doesn't exist or you don't have permission to view it.";
      } else if (
        error.message?.includes("permission") ||
        error.message?.includes("unauthorized")
      ) {
        errorTitle = "Access denied";
        errorDescription = "You don't have permission to view this ticket.";
      } else if (
        error.message?.includes("network") ||
        error.message?.includes("fetch")
      ) {
        errorTitle = "Connection error";
        errorDescription =
          "Unable to connect to the server. Please check your internet connection and try again.";
      }
    }

    return (
      <ChatErrorState
        error={error}
        onRetry={() => {
          refetch();
          toast.info("Retrying to load ticket...");
        }}
        title={errorTitle}
        description={errorDescription}
      />
    );
  }

  const ticket = ticketData.data;
  const isTicketClosed = ticket.status === "CLOSED";
  const showConnectionError =
    connectionStatus === "disconnected" || connectionStatus === "error";

  // Determine user role display and permissions
  const getUserRoleDisplay = () => {
    switch (currentUser.role) {
      case "SUPERADMIN":
        return { label: "Support", color: "bg-red-600 text-white" };
      case "ADMIN":
        return { label: "Admin", color: "bg-blue-600 text-white" };
      case "STAFF":
        return { label: "Staff", color: "bg-green-600 text-white" };
      case "MEMBER":
        return { label: "Member", color: "bg-purple-600 text-white" };
      default:
        return { label: "User", color: "bg-gray-600 text-white" };
    }
  };

  const userRoleDisplay = getUserRoleDisplay();
  const canSendMessages = !isTicketClosed || currentUser.role === "SUPERADMIN";

  return (
    <Card
      className={`h-[600px] flex flex-col shadow-sm border-gray-200 ${className}`}
    >
      {/* Chat Header */}
      <CardHeader className="flex-shrink-0 border-b bg-gray-50/50">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg flex items-center space-x-2 mb-1">
              <span className="truncate">{ticket.subject}</span>
              <Badge
                variant={ticket.status === "OPEN" ? "default" : "secondary"}
                className={`text-xs flex-shrink-0 ${
                  ticket.status === "OPEN"
                    ? "bg-green-600 text-white"
                    : ticket.status === "PENDING"
                    ? "bg-yellow-600 text-white"
                    : ticket.status === "RESOLVED"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-600 text-white"
                }`}
              >
                {ticket.status}
              </Badge>
            </CardTitle>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>Ticket #{ticket.ticketNumber}</span>
              <span>•</span>
              <span className="flex items-center space-x-1">
                <Clock className="w-3 h-3" />
                <span>
                  Created {new Date(ticket.createdAt).toLocaleDateString()}
                </span>
              </span>
              <span>•</span>
              <Badge className={`text-xs ${userRoleDisplay.color}`}>
                {userRoleDisplay.label}
              </Badge>
            </div>
          </div>
          <div className="flex items-center space-x-3 flex-shrink-0">
            {typingUsers.length > 0 && <TypingIndicator users={typingUsers} />}
            <ConnectionStatus
              status={connectionStatus}
              onReconnect={handleConnectionRetry}
              showLabel={connectionStatus !== "connected"}
            />
          </div>
        </div>
      </CardHeader>

      {/* Messages Area */}
      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        {/* Connection Error Banner */}
        {showConnectionError && (
          <div className="p-4 pb-0">
            <ConnectionErrorState onReconnect={handleConnectionRetry} />
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 relative" ref={containerRef}>
          {enableVirtualization && allMessages.length > 100 ? (
            <VirtualizedMessageList
              messages={allMessages}
              currentUserId={currentUser.id}
              currentUserRole={currentUser.role}
              onRetryMessage={handleRetryMessage}
              getRetryInfo={getRetryInfo}
              height={600}
              onScroll={virtualizedMessages.handleScroll}
              autoScrollToBottom={virtualizedMessages.autoScrollToBottom}
              className="px-6"
            />
          ) : (
            <div
              ref={scrollAreaRef}
              className="h-full px-6 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
              onScroll={handleScroll}
              style={{
                scrollbarWidth: 'thin',
                scrollbarColor: '#d1d5db #f3f4f6'
              }}
            >
              <div className="py-4 space-y-4">
                {!allMessages || allMessages.length === 0 ? (
                  <EmptyMessagesState />
                ) : (
                  <>
                    {allMessages.map((message) => {
                      try {
                        startMeasurement();
                        const retryInfo = getRetryInfo ? getRetryInfo(message.id) : null;
                        const messageStatus = getMessageStatus ? getMessageStatus(message.id) : 'sent';
                        const isFailed = failedMessages?.some(
                          (fm) => fm.tempId === message.id
                        ) || false;

                        const renderTime = endMeasurement();

                        return (
                          <div key={message.id}>
                            <EnhancedMessageItem
                              message={message}
                              currentUserId={currentUser.id}
                              currentUserRole={currentUser.role}
                              onRetryMessage={handleRetryMessage}
                              retryInfo={retryInfo ?? undefined}
                            />
                            {isFailed && retryInfo && (
                              <div className="ml-12 mt-2 bg-red-50 border border-red-200 rounded-lg p-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <AlertCircle className="w-4 h-4 text-red-600" />
                                    <span className="text-sm text-red-800">
                                      {retryInfo.errorMessage || "Failed to send message"}
                                    </span>
                                  </div>
                                  <Button
                                    onClick={() => handleRetryMessage(message.id)}
                                    variant="outline"
                                    size="sm"
                                    className="border-red-300 text-red-700 hover:bg-red-100 h-8 px-3 text-xs"
                                  >
                                    <RefreshCw className="w-3 h-3 mr-1" />
                                    Retry
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      } catch (error) {
                        console.error("Error rendering message:", error, message);
                        return (
                          <div key={message.id} className="p-2 bg-red-50 border border-red-200 rounded">
                            <span className="text-sm text-red-600">Error rendering message</span>
                          </div>
                        );
                      }
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>
            </div>
          )}

          {/* Scroll to bottom button */}
          {(showScrollButton || virtualizedMessages.showScrollButton) && (
            <div className="absolute bottom-4 right-4 z-10">
              <Button
                size="sm"
                onClick={() => scrollToBottom(true)}
                className="rounded-full shadow-lg bg-blue-600 hover:bg-blue-700 text-white"
              >
                <MessageCircle className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Performance Monitor Toggle */}
          <div className="absolute top-4 right-4 z-10">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowPerformanceMonitor(!showPerformanceMonitor)}
              className="rounded-full shadow-lg bg-white/80 hover:bg-white"
            >
              <Activity className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Batch Message Status */}
        <BatchMessageStatus
          sendingCount={sendingMessages?.length || 0}
          failedCount={failedMessages?.length || 0}
          onRetryAll={() => {
            if (failedMessages) {
              failedMessages.forEach((failedMsg) => {
                if (failedMsg.tempId) {
                  handleRetryMessage(failedMsg.tempId);
                }
              });
            }
          }}
        />

        {/* Message Input */}
        <div className="flex-shrink-0">
          <MessageInput
            onSendMessage={handleSendMessage}
            onFileUpload={handleFileUpload}
            onTyping={() => sendTypingIndicator(true)}
            onStopTyping={() => sendTypingIndicator(false)}
            disabled={!canSendMessages || connectionStatus === "disconnected"}
            placeholder={
              !canSendMessages
                ? isTicketClosed
                  ? "This ticket is closed"
                  : "You cannot send messages to this ticket"
                : connectionStatus === "disconnected"
                ? "Reconnecting..."
                : currentUser.role === "SUPERADMIN"
                ? "Type your response to the customer..."
                : "Type your message..."
            }
            selectedFiles={selectedFiles}
            onFilesChange={setSelectedFiles}
            isUploading={isUploading}
            maxFiles={5}
            maxFileSize={10 * 1024 * 1024}
            allowDragDrop={true}
            showFilePreview={true}
          />
          {!canSendMessages && (
            <div className="px-4 pb-2">
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <AlertCircle className="w-4 h-4" />
                <span>
                  {isTicketClosed
                    ? currentUser.role === "SUPERADMIN"
                      ? "This ticket is closed. You can still send messages as support."
                      : "This ticket is closed. Contact support to reopen it."
                    : "You cannot send messages to this ticket."}
                </span>
              </div>
            </div>
          )}
          {connectionStatus === "disconnected" && (
            <div className="px-4 pb-2">
              <div className="flex items-center justify-between text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-md p-2">
                <div className="flex items-center space-x-2">
                  <WifiOff className="w-4 h-4" />
                  <span>Connection lost. Messages may not be delivered.</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleConnectionRetry}
                  className="h-6 px-2 text-xs border-amber-300 text-amber-700 hover:bg-amber-100"
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  Retry
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Performance Monitor */}
        {showPerformanceMonitor && (
          <div className="mt-4">
            <PerformanceMonitor
              messageCount={allMessages.length}
              cacheStats={messageCache.cacheStats}
              connectionStatus={connectionStatus}
              isVisible={true}
              onOptimizationSuggestion={(suggestions) => {
                suggestions.forEach((suggestion) => {
                  toast.info(suggestion, { duration: 5000 });
                });
              }}
            />
          </div>
        )}

        {/* Memory Management Info */}
        {memoryManagement.shouldCleanup && (
          <div className="mt-2 px-4 py-2 bg-yellow-50 border border-yellow-200 rounded-md">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center space-x-2 text-yellow-800">
                <AlertCircle className="w-4 h-4" />
                <span>
                  Memory usage is high (
                  {memoryManagement.memoryStats.estimatedMemoryUsage.toFixed(1)}
                  MB)
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={memoryManagement.triggerCleanup}
                disabled={memoryManagement.isCleaningUp}
                className="text-yellow-700 border-yellow-300 hover:bg-yellow-100"
              >
                {memoryManagement.isCleaningUp ? (
                  <>
                    <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                    Cleaning...
                  </>
                ) : (
                  "Clean Up"
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Simple fallback component for critical errors
const ChatFallback: React.FC<UnifiedChatInterfaceProps> = ({ ticketId }) => {
  return (
    <Card className="h-[600px] flex flex-col">
      <CardContent className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-red-600" />
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Chat Error
        </h3>
        
        <p className="text-sm text-gray-600 mb-6 max-w-md">
          The chat interface encountered an unexpected error. Please refresh the page to continue.
        </p>
        
        <div className="flex flex-col gap-2 w-full max-w-xs">
          <Button onClick={() => window.location.reload()} className="flex items-center justify-center space-x-2">
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

// Wrap with error boundary for comprehensive error handling
export const UnifiedChatInterface: React.FC<UnifiedChatInterfaceProps> = (
  props
) => {
  try {
    return (
      <SupportErrorBoundary
        onError={(error, errorInfo) => {
          console.error("UnifiedChatInterface Error:", error, errorInfo);
          // Could send to error monitoring service here
        }}
        fallback={<ChatFallback {...props} />}
      >
        <UnifiedChatInterfaceInner {...props} />
      </SupportErrorBoundary>
    );
  } catch (error) {
    console.error("Critical error in UnifiedChatInterface:", error);
    return <ChatFallback {...props} />;
  }
};

export default UnifiedChatInterface;
