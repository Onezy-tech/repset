import { useState, useCallback, useMemo, useRef } from "react";
import { Message, MessageAttachment, MessageType } from "@/types/support";

// Extended message interface for optimistic updates
export interface OptimisticMessage extends Message {
  status?: 'sending' | 'sent' | 'failed';
  tempId?: string;
  retryCount?: number;
  lastRetryAt?: string;
  errorMessage?: string;
}

export interface OptimisticMessageOptions {
  maxRetries?: number;
  retryDelay?: number;
  autoRetry?: boolean;
}

export const useOptimisticMessages = (
  initialMessages: Message[] = [],
  options: OptimisticMessageOptions = {}
) => {
  const {
    maxRetries = 3,
    retryDelay = 1000,
    autoRetry = false
  } = options;

  // Initialize with safe defaults and error handling
  const [serverMessages, setServerMessages] = useState<Message[]>(() => {
    try {
      return Array.isArray(initialMessages) ? initialMessages : [];
    } catch (error) {
      console.error("Error initializing server messages:", error);
      return [];
    }
  });
  const [optimisticMessages, setOptimisticMessages] = useState<OptimisticMessage[]>([]);
  const [failedMessages, setFailedMessages] = useState<Map<string, OptimisticMessage>>(new Map());
  const [sendingMessages, setSendingMessages] = useState<Set<string>>(new Set());
  
  // Track retry timeouts for cleanup
  const retryTimeouts = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const addOptimisticMessage = useCallback((
    message: Partial<Message>, 
    currentUserId: string, 
    currentUserName: string,
    currentUserRole?: string
  ) => {
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const optimisticMsg: OptimisticMessage = {
      id: tempId,
      senderId: currentUserId,
      senderName: currentUserName,
      senderImageUrl: message.senderImageUrl,
      createdAt: new Date().toISOString(),
      messageType: MessageType.TEXT,
      status: 'sending',
      tempId,
      retryCount: 0,
      content: '',
      ...message,
    };

    setOptimisticMessages(prev => [...prev, optimisticMsg]);
    setSendingMessages(prev => new Set(prev).add(tempId));
    return tempId;
  }, []);

  const confirmMessage = useCallback((tempId: string, confirmedMessage: Message) => {
    // Remove from optimistic messages
    setOptimisticMessages(prev => prev.filter(msg => msg.tempId !== tempId));
    
    // Remove from sending state
    setSendingMessages(prev => {
      const newSet = new Set(prev);
      newSet.delete(tempId);
      return newSet;
    });
    
    // Remove from failed messages if it was there
    setFailedMessages(prev => {
      const newMap = new Map(prev);
      newMap.delete(tempId);
      return newMap;
    });
    
    // Clear any retry timeout
    const timeout = retryTimeouts.current.get(tempId);
    if (timeout) {
      clearTimeout(timeout);
      retryTimeouts.current.delete(tempId);
    }
    
    // Add to server messages if not already present
    setServerMessages(prev => {
      const exists = prev.find(m => m.id === confirmedMessage.id);
      if (exists) return prev;
      
      return [...prev, confirmedMessage].sort((a, b) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });
  }, []);

  const failMessage = useCallback((tempId: string, errorMessage?: string) => {
    // Remove from sending state
    setSendingMessages(prev => {
      const newSet = new Set(prev);
      newSet.delete(tempId);
      return newSet;
    });
    
    // Update optimistic message status
    setOptimisticMessages(prev => 
      prev.map(msg => 
        msg.tempId === tempId 
          ? { 
              ...msg, 
              status: 'failed' as const,
              errorMessage,
              lastRetryAt: new Date().toISOString()
            }
          : msg
      )
    );
    
    // Add to failed messages map
    setFailedMessages(prev => {
      const failedMsg = prev.get(tempId);
      const optimisticMsg = optimisticMessages.find(m => m.tempId === tempId);
      if (optimisticMsg) {
        const newMap = new Map(prev);
        newMap.set(tempId, {
          ...optimisticMsg,
          status: 'failed',
          errorMessage,
          lastRetryAt: new Date().toISOString()
        });
        return newMap;
      }
      return prev;
    });
    
    // Auto-retry if enabled and under retry limit
    const failedMsg = failedMessages.get(tempId);
    const currentRetryCount = failedMsg?.retryCount || 0;
    
    if (autoRetry && currentRetryCount < maxRetries) {
      const delay = retryDelay * Math.pow(2, currentRetryCount); // Exponential backoff
      const timeout = setTimeout(() => {
        // This would need to be connected to the actual retry function
        // For now, we just update the retry count
        setFailedMessages(prev => {
          const msg = prev.get(tempId);
          if (msg) {
            const newMap = new Map(prev);
            newMap.set(tempId, {
              ...msg,
              retryCount: (msg.retryCount || 0) + 1,
              lastRetryAt: new Date().toISOString()
            });
            return newMap;
          }
          return prev;
        });
      }, delay);
      
      retryTimeouts.current.set(tempId, timeout);
    }
  }, [autoRetry, maxRetries, retryDelay, failedMessages, optimisticMessages]);

  const retryMessage = useCallback(async (tempId: string, retryFn: () => Promise<void>) => {
    const failedMsg = failedMessages.get(tempId);
    if (!failedMsg) return;
    
    const currentRetryCount = failedMsg.retryCount || 0;
    if (currentRetryCount >= maxRetries) {
      console.warn(`Message ${tempId} has exceeded max retry attempts (${maxRetries})`);
      return;
    }
    
    // Clear any existing retry timeout
    const existingTimeout = retryTimeouts.current.get(tempId);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
      retryTimeouts.current.delete(tempId);
    }
    
    // Update message status to sending
    setOptimisticMessages(prev => 
      prev.map(msg => 
        msg.tempId === tempId 
          ? { 
              ...msg, 
              status: 'sending' as const,
              retryCount: currentRetryCount + 1,
              errorMessage: undefined
            }
          : msg
      )
    );
    
    // Remove from failed messages and add to sending
    setFailedMessages(prev => {
      const newMap = new Map(prev);
      newMap.delete(tempId);
      return newMap;
    });
    
    setSendingMessages(prev => new Set(prev).add(tempId));
    
    try {
      await retryFn();
    } catch (error) {
      // If retry fails, it will be handled by failMessage
      console.error(`Retry failed for message ${tempId}:`, error);
    }
  }, [failedMessages, maxRetries]);

  const updateServerMessages = useCallback((newMessages: Message[]) => {
    setServerMessages(newMessages);
  }, []);

  const addRealTimeMessage = useCallback((newMessage: Message) => {
    setServerMessages(prev => {
      // Check if message already exists to avoid duplicates
      const exists = prev.find(m => m.id === newMessage.id);
      if (exists) return prev;
      
      return [...prev, newMessage].sort((a, b) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });
  }, []);

  const updateMessage = useCallback((updatedMessage: Message) => {
    setServerMessages(prev => 
      prev.map(msg => 
        msg.id === updatedMessage.id ? updatedMessage : msg
      )
    );
  }, []);

  const removeMessage = useCallback((messageId: string) => {
    setServerMessages(prev => prev.filter(msg => msg.id !== messageId));
    setOptimisticMessages(prev => prev.filter(msg => msg.id !== messageId));
    
    // Clean up any related state
    setSendingMessages(prev => {
      const newSet = new Set(prev);
      newSet.delete(messageId);
      return newSet;
    });
    
    setFailedMessages(prev => {
      const newMap = new Map(prev);
      newMap.delete(messageId);
      return newMap;
    });
    
    // Clear retry timeout if exists
    const timeout = retryTimeouts.current.get(messageId);
    if (timeout) {
      clearTimeout(timeout);
      retryTimeouts.current.delete(messageId);
    }
  }, []);

  // Clear all failed messages
  const clearFailedMessages = useCallback(() => {
    setFailedMessages(new Map());
    setOptimisticMessages(prev => prev.filter(msg => msg.status !== 'failed'));
    
    // Clear all retry timeouts
    retryTimeouts.current.forEach(timeout => clearTimeout(timeout));
    retryTimeouts.current.clear();
  }, []);

  // Get message status
  const getMessageStatus = useCallback((messageId: string) => {
    if (sendingMessages.has(messageId)) return 'sending';
    if (failedMessages.has(messageId)) return 'failed';
    
    const optimisticMsg = optimisticMessages.find(m => m.tempId === messageId || m.id === messageId);
    if (optimisticMsg) return optimisticMsg.status || 'sending';
    
    return 'sent';
  }, [sendingMessages, failedMessages, optimisticMessages]);

  // Get retry information for a message
  const getRetryInfo = useCallback((messageId: string) => {
    const failedMsg = failedMessages.get(messageId);
    if (!failedMsg) return null;
    
    return {
      retryCount: failedMsg.retryCount || 0,
      maxRetries,
      canRetry: (failedMsg.retryCount || 0) < maxRetries,
      errorMessage: failedMsg.errorMessage,
      lastRetryAt: failedMsg.lastRetryAt
    };
  }, [failedMessages, maxRetries]);

  const allMessages = useMemo(() => {
    try {
      const server = Array.isArray(serverMessages) ? serverMessages : [];
      const optimistic = Array.isArray(optimisticMessages) ? optimisticMessages : [];
      
      return [...server, ...optimistic].sort((a, b) => {
        try {
          const aTime = new Date(a.createdAt).getTime();
          const bTime = new Date(b.createdAt).getTime();
          return aTime - bTime;
        } catch (error) {
          console.error("Error sorting messages:", error);
          return 0;
        }
      });
    } catch (error) {
      console.error("Error combining messages:", error);
      return [];
    }
  }, [serverMessages, optimisticMessages]);

  // Cleanup effect for timeouts
  const cleanup = useCallback(() => {
    retryTimeouts.current.forEach(timeout => clearTimeout(timeout));
    retryTimeouts.current.clear();
  }, []);

  return { 
    allMessages, 
    serverMessages,
    optimisticMessages,
    addOptimisticMessage, 
    confirmMessage, 
    failMessage, 
    retryMessage,
    updateServerMessages,
    addRealTimeMessage,
    updateMessage,
    removeMessage,
    clearFailedMessages,
    getMessageStatus,
    getRetryInfo,
    failedMessages: Array.from(failedMessages.values()),
    sendingMessages: Array.from(sendingMessages),
    cleanup
  };
};