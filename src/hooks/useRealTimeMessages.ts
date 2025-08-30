"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface RealTimeMessage {
  type: 'NEW_MESSAGE' | 'MESSAGE_UPDATED' | 'MESSAGE_DELETED' | 'TYPING' | 'USER_JOINED' | 'USER_LEFT';
  ticketId: string;
  userId: string;
  data: any;
  timestamp: string;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface UseRealTimeMessagesOptions {
  ticketId: string;
  currentUserId: string;
  onNewMessage?: (message: any) => void;
  onMessageUpdated?: (message: any) => void;
  onMessageDeleted?: (messageId: string) => void;
  onTyping?: (userId: string, isTyping: boolean) => void;
}

export function useRealTimeMessages({
  ticketId,
  currentUserId,
  onNewMessage,
  onMessageUpdated,
  onMessageDeleted,
  onTyping
}: UseRealTimeMessagesOptions) {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [lastActivity, setLastActivity] = useState<Date>(new Date());
  
  const eventSourceRef = useRef<EventSource | null>(null);
  const retryCountRef = useRef(0);
  const maxRetries = 5;
  const utils = api.useUtils();

  // Connection management
  const connect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    try {
      setConnectionStatus('connecting');
      
      // Create EventSource for real-time updates
      const eventSource = new EventSource(`/api/support/tickets/${ticketId}/stream`);
      eventSourceRef.current = eventSource;
      
      eventSource.onopen = () => {
        setConnectionStatus('connected');
        retryCountRef.current = 0;
        setLastActivity(new Date());
        console.log(`Connected to real-time updates for ticket ${ticketId}`);
      };

      eventSource.onmessage = (event) => {
        try {
          const data: RealTimeMessage = JSON.parse(event.data);
          setLastActivity(new Date());
          
          switch (data.type) {
            case 'NEW_MESSAGE':
              if (data.data.message) {
                onNewMessage?.(data.data.message);
                // Invalidate queries to ensure consistency
                utils.support.tickets.getById.invalidate({ ticketId });
              }
              break;
              
            case 'MESSAGE_UPDATED':
              if (data.data.message) {
                onMessageUpdated?.(data.data.message);
              }
              break;
              
            case 'MESSAGE_DELETED':
              if (data.data.messageId) {
                onMessageDeleted?.(data.data.messageId);
              }
              break;
              
            case 'TYPING':
              if (data.userId !== currentUserId) {
                onTyping?.(data.userId, data.data.isTyping);
                setTypingUsers(prev => {
                  if (data.data.isTyping) {
                    return prev.includes(data.userId) ? prev : [...prev, data.userId];
                  } else {
                    return prev.filter(id => id !== data.userId);
                  }
                });
              }
              break;
              
            case 'USER_JOINED':
              console.log(`User ${data.userId} joined ticket ${ticketId}`);
              break;
              
            case 'USER_LEFT':
              console.log(`User ${data.userId} left ticket ${ticketId}`);
              setTypingUsers(prev => prev.filter(id => id !== data.userId));
              break;
          }
        } catch (error) {
          console.error('Error parsing real-time message:', error);
        }
      };

      eventSource.onerror = (error) => {
        console.error('EventSource error:', error);
        setConnectionStatus('error');
        eventSource.close();
        
        // Retry connection with exponential backoff
        if (retryCountRef.current < maxRetries) {
          const delay = Math.min(Math.pow(2, retryCountRef.current) * 1000, 30000); // Max 30 seconds
          console.log(`Retrying connection in ${delay}ms (attempt ${retryCountRef.current + 1}/${maxRetries})`);
          
          setTimeout(() => {
            retryCountRef.current++;
            connect();
          }, delay);
        } else {
          setConnectionStatus('disconnected');
          toast.error('Lost connection to real-time updates. Please refresh the page.');
        }
      };
    } catch (error) {
      console.error('Error creating EventSource:', error);
      setConnectionStatus('error');
    }
  }, [ticketId, currentUserId, onNewMessage, onMessageUpdated, onMessageDeleted, onTyping, utils]);

  // Manual reconnection
  const reconnect = useCallback(() => {
    retryCountRef.current = 0;
    connect();
  }, [connect]);

  // Send typing indicator
  const sendTypingIndicator = useCallback(async (isTyping: boolean) => {
    try {
      await fetch(`/api/support/tickets/${ticketId}/typing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          isTyping, 
          userId: currentUserId,
          timestamp: new Date().toISOString()
        }),
      });
    } catch (error) {
      console.error('Error sending typing indicator:', error);
    }
  }, [ticketId, currentUserId]);

  // Debounced typing indicator
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const sendTypingDebounced = useCallback((isTyping: boolean) => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    sendTypingIndicator(isTyping);

    if (isTyping) {
      // Auto-clear typing indicator after 3 seconds
      typingTimeoutRef.current = setTimeout(() => {
        sendTypingIndicator(false);
      }, 3000);
    }
  }, [sendTypingIndicator]);

  // Initialize connection
  useEffect(() => {
    connect();

    // Cleanup on unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [connect]);

  // Heartbeat to detect connection issues
  useEffect(() => {
    const heartbeatInterval = setInterval(() => {
      const now = new Date();
      const timeSinceLastActivity = now.getTime() - lastActivity.getTime();
      
      // If no activity for 60 seconds and we think we're connected, try to reconnect
      if (timeSinceLastActivity > 60000 && connectionStatus === 'connected') {
        console.log('No activity detected, checking connection...');
        reconnect();
      }
    }, 30000); // Check every 30 seconds

    return () => clearInterval(heartbeatInterval);
  }, [lastActivity, connectionStatus, reconnect]);

  return {
    connectionStatus,
    typingUsers,
    sendTypingIndicator: sendTypingDebounced,
    reconnect,
    lastActivity
  };
}