"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "@/lib/api";

interface RealTimeMessage {
  type: 'NEW_MESSAGE' | 'MESSAGE_UPDATED' | 'MESSAGE_DELETED' | 'TYPING' | 'USER_JOINED' | 'USER_LEFT';
  ticketId: string;
  userId: string;
  data: any;
  timestamp: string;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface UseOptimizedRealTimeOptions {
  ticketId: string;
  currentUserId: string;
  onNewMessage?: (message: any) => void;
  onMessageUpdated?: (message: any) => void;
  onMessageDeleted?: (messageId: string) => void;
  onTyping?: (userId: string, isTyping: boolean) => void;
  enableHeartbeat?: boolean;
  heartbeatInterval?: number;
  maxReconnectAttempts?: number;
  reconnectDelay?: number;
  enableBatching?: boolean;
  batchDelay?: number;
}

interface MessageBatch {
  messages: RealTimeMessage[];
  timestamp: number;
}

export function useOptimizedRealTime({
  ticketId,
  currentUserId,
  onNewMessage,
  onMessageUpdated,
  onMessageDeleted,
  onTyping,
  enableHeartbeat = true,
  heartbeatInterval = 30000, // 30 seconds
  maxReconnectAttempts = 5,
  reconnectDelay = 1000,
  enableBatching = true,
  batchDelay = 100 // 100ms batch delay
}: UseOptimizedRealTimeOptions) {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [typingUsers, setTypingUsers] = useState<Map<string, number>>(new Map());
  const [lastActivity, setLastActivity] = useState<Date>(new Date());
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [messageQueue, setMessageQueue] = useState<RealTimeMessage[]>([]);
  
  // Refs for managing connections and timers
  const eventSourceRef = useRef<EventSource | null>(null);
  const heartbeatTimerRef = useRef<NodeJS.Timeout>();
  const reconnectTimerRef = useRef<NodeJS.Timeout>();
  const typingCleanupTimerRef = useRef<NodeJS.Timeout>();
  const batchTimerRef = useRef<NodeJS.Timeout>();
  const messageBufferRef = useRef<RealTimeMessage[]>([]);
  const isActiveRef = useRef(true);
  
  // Safely get utils with error handling
  let utils;
  try {
    utils = api.useUtils();
  } catch (error) {
    console.error("Error getting API utils:", error);
    utils = null;
  }

  // Optimized typing indicator management
  const updateTypingUsers = useCallback((userId: string, isTyping: boolean) => {
    if (userId === currentUserId) return; // Don't show own typing

    setTypingUsers(prev => {
      const newMap = new Map(prev);
      
      if (isTyping) {
        newMap.set(userId, Date.now());
      } else {
        newMap.delete(userId);
      }
      
      return newMap;
    });

    // Auto-cleanup typing indicators after 5 seconds
    if (isTyping) {
      setTimeout(() => {
        setTypingUsers(prev => {
          const newMap = new Map(prev);
          const timestamp = newMap.get(userId);
          
          // Only remove if this is the same typing session
          if (timestamp && Date.now() - timestamp >= 5000) {
            newMap.delete(userId);
            return newMap;
          }
          
          return prev;
        });
      }, 5000);
    }
  }, [currentUserId]);

  // Batch message processing for better performance
  const processBatchedMessages = useCallback(() => {
    if (messageBufferRef.current.length === 0) return;

    const messages = [...messageBufferRef.current];
    messageBufferRef.current = [];

    // Group messages by type for efficient processing
    const messagesByType = messages.reduce((acc, msg) => {
      if (!acc[msg.type]) acc[msg.type] = [];
      acc[msg.type].push(msg);
      return acc;
    }, {} as Record<string, RealTimeMessage[]>);

    // Process each type of message
    Object.entries(messagesByType).forEach(([type, msgs]) => {
      switch (type) {
        case 'NEW_MESSAGE':
          msgs.forEach(msg => {
            if (msg.data.message) {
              onNewMessage?.(msg.data.message);
            }
          });
          break;
          
        case 'MESSAGE_UPDATED':
          msgs.forEach(msg => {
            if (msg.data.message) {
              onMessageUpdated?.(msg.data.message);
            }
          });
          break;
          
        case 'MESSAGE_DELETED':
          msgs.forEach(msg => {
            if (msg.data.messageId) {
              onMessageDeleted?.(msg.data.messageId);
            }
          });
          break;
          
        case 'TYPING':
          // Only process the latest typing status for each user
          const latestTypingByUser = msgs.reduce((acc, msg) => {
            acc[msg.userId] = msg;
            return acc;
          }, {} as Record<string, RealTimeMessage>);
          
          Object.values(latestTypingByUser).forEach(msg => {
            updateTypingUsers(msg.userId, msg.data.isTyping);
            onTyping?.(msg.userId, msg.data.isTyping);
          });
          break;
      }
    });

    // Invalidate queries after processing batch
    if ((messagesByType.NEW_MESSAGE || messagesByType.MESSAGE_UPDATED || messagesByType.MESSAGE_DELETED) && utils) {
      try {
        utils.support.tickets.getById.invalidate({ ticketId });
      } catch (error) {
        console.error("Error invalidating queries:", error);
      }
    }
  }, [onNewMessage, onMessageUpdated, onMessageDeleted, onTyping, updateTypingUsers, utils, ticketId]);

  // Add message to batch
  const addToBatch = useCallback((message: RealTimeMessage) => {
    messageBufferRef.current.push(message);
    
    if (enableBatching) {
      // Clear existing timer and set new one
      if (batchTimerRef.current) {
        clearTimeout(batchTimerRef.current);
      }
      
      batchTimerRef.current = setTimeout(processBatchedMessages, batchDelay);
    } else {
      // Process immediately if batching is disabled
      processBatchedMessages();
    }
  }, [enableBatching, batchDelay, processBatchedMessages]);

  // Heartbeat mechanism to detect connection issues
  const startHeartbeat = useCallback(() => {
    if (!enableHeartbeat) return;

    heartbeatTimerRef.current = setInterval(() => {
      const now = new Date();
      const timeSinceLastActivity = now.getTime() - lastActivity.getTime();
      
      // If no activity for longer than heartbeat interval + buffer, assume connection is dead
      if (timeSinceLastActivity > heartbeatInterval + 10000) {
        console.warn('Heartbeat timeout detected, reconnecting...');
        setConnectionStatus('error');
        connect();
      }
    }, heartbeatInterval);
  }, [enableHeartbeat, heartbeatInterval, lastActivity]);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = undefined;
    }
  }, []);

  // Optimized connection management
  const connect = useCallback(() => {
    // Close existing connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    // Clear any pending reconnect
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = undefined;
    }

    try {
      setConnectionStatus('connecting');
      
      // Create EventSource with optimized settings
      const eventSource = new EventSource(`/api/support/tickets/${ticketId}/stream`, {
        withCredentials: true
      });
      
      eventSourceRef.current = eventSource;
      
      eventSource.onopen = () => {
        setConnectionStatus('connected');
        setReconnectAttempts(0);
        setLastActivity(new Date());
        startHeartbeat();
        console.log(`Connected to real-time updates for ticket ${ticketId}`);
      };

      eventSource.onmessage = (event) => {
        try {
          const data: RealTimeMessage = JSON.parse(event.data);
          setLastActivity(new Date());
          
          // Add to batch for processing
          addToBatch(data);
        } catch (error) {
          console.error('Error parsing real-time message:', error);
        }
      };

      eventSource.onerror = (error) => {
        console.error('EventSource error:', error);
        setConnectionStatus('error');
        stopHeartbeat();
        eventSource.close();
        
        // Implement exponential backoff for reconnection
        if (reconnectAttempts < maxReconnectAttempts && isActiveRef.current) {
          const delay = Math.min(reconnectDelay * Math.pow(2, reconnectAttempts), 30000);
          console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttempts + 1}/${maxReconnectAttempts})`);
          
          reconnectTimerRef.current = setTimeout(() => {
            setReconnectAttempts(prev => prev + 1);
            connect();
          }, delay);
        } else {
          setConnectionStatus('disconnected');
          console.error('Max reconnection attempts reached or component unmounted');
        }
      };
    } catch (error) {
      console.error('Error creating EventSource:', error);
      setConnectionStatus('error');
    }
  }, [ticketId, reconnectAttempts, maxReconnectAttempts, reconnectDelay, startHeartbeat, stopHeartbeat, addToBatch]);

  // Manual reconnection
  const reconnect = useCallback(() => {
    setReconnectAttempts(0);
    connect();
  }, [connect]);

  // Optimized typing indicator with debouncing
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const lastTypingStateRef = useRef<boolean>(false);

  const sendTypingIndicator = useCallback(async (isTyping: boolean) => {
    // Avoid sending duplicate typing states
    if (lastTypingStateRef.current === isTyping) return;
    lastTypingStateRef.current = isTyping;

    try {
      // Use fetch with timeout for better error handling
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      await fetch(`/api/support/tickets/${ticketId}/typing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          isTyping, 
          userId: currentUserId,
          timestamp: new Date().toISOString()
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Error sending typing indicator:', error);
      }
    }
  }, [ticketId, currentUserId]);

  // Debounced typing indicator
  const sendTypingDebounced = useCallback((isTyping: boolean) => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (isTyping) {
      sendTypingIndicator(true);
      // Auto-clear typing indicator after 3 seconds
      typingTimeoutRef.current = setTimeout(() => {
        sendTypingIndicator(false);
      }, 3000);
    } else {
      sendTypingIndicator(false);
    }
  }, [sendTypingIndicator]);

  // Page visibility handling for connection management
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Page is hidden, reduce activity
        isActiveRef.current = false;
        stopHeartbeat();
      } else {
        // Page is visible, resume activity
        isActiveRef.current = true;
        if (connectionStatus === 'connected') {
          startHeartbeat();
        } else if (connectionStatus === 'disconnected' || connectionStatus === 'error') {
          // Reconnect when page becomes visible
          reconnect();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [connectionStatus, startHeartbeat, stopHeartbeat, reconnect]);

  // Initialize connection
  useEffect(() => {
    isActiveRef.current = true;
    connect();

    // Cleanup on unmount
    return () => {
      isActiveRef.current = false;
      
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      
      stopHeartbeat();
      
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      if (batchTimerRef.current) {
        clearTimeout(batchTimerRef.current);
      }
      
      // Process any remaining batched messages
      if (messageBufferRef.current.length > 0) {
        processBatchedMessages();
      }
    };
  }, [connect, stopHeartbeat, processBatchedMessages]);

  // Convert typing users map to array for compatibility
  const typingUsersArray = Array.from(typingUsers.keys());

  return {
    connectionStatus,
    typingUsers: typingUsersArray,
    sendTypingIndicator: sendTypingDebounced,
    reconnect,
    lastActivity,
    reconnectAttempts,
    messageQueueSize: messageBufferRef.current.length
  };
}