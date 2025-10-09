import { useEffect, useRef, useState } from 'react';
import { SupportMessage } from '@/types/simple-support';

interface UseRealTimeMessagesProps {
  ticketId: string;
  currentUserId: string;
  onNewMessage: (message: SupportMessage) => void;
  onStatusChange?: (status: string) => void;
  enabled?: boolean;
}

interface ConnectionState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
}

export function useRealTimeMessages({
  ticketId,
  currentUserId,
  onNewMessage,
  onStatusChange,
  enabled = true,
}: UseRealTimeMessagesProps) {
  const [connectionState, setConnectionState] = useState<ConnectionState>({
    isConnected: false,
    isConnecting: false,
    error: null,
  });
  
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = () => {
    if (!enabled || !ticketId || !currentUserId) return;
    
    // Clean up existing connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setConnectionState(prev => ({ ...prev, isConnecting: true, error: null }));
    
    // Create Server-Sent Events connection
    const url = `/api/realtime?ticketId=${encodeURIComponent(ticketId)}&userId=${encodeURIComponent(currentUserId)}`;
    const eventSource = new EventSource(url);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setConnectionState({
        isConnected: true,
        isConnecting: false,
        error: null,
      });
      reconnectAttempts.current = 0;
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        switch (data.event) {
          case 'connected':
            break;
            
          case 'message-received':
            // Don't show our own messages (they're already shown optimistically)
            if (data.data.senderId !== currentUserId) {
              onNewMessage(data.data);
            }
            break;
            
          case 'ticket-status-changed':
            if (onStatusChange) {
              onStatusChange(data.data.status);
            }
            break;
            
          case 'ping':
            // Keep-alive ping, no action needed
            break;
            
          default:
            console.warn('Unknown real-time event:', data.event);
            break;
        }
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error parsing real-time message:', error);
      }
    };

    eventSource.onerror = (error) => {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Real-time connection error:', error);
      
      setConnectionState({
        isConnected: false,
        isConnecting: false,
        error: 'Connection failed',
      });

      // Attempt to reconnect with exponential backoff
      if (reconnectAttempts.current < maxReconnectAttempts) {
        const delay = Math.pow(2, reconnectAttempts.current) * 1000; // 1s, 2s, 4s, 8s, 16s
        
        reconnectTimeoutRef.current = setTimeout(() => {
          reconnectAttempts.current++;
          console.log(`Reconnecting... attempt ${reconnectAttempts.current}`);
          connect();
        }, delay);
      } else {
        setConnectionState(prev => ({ 
          ...prev, 
          error: 'Max reconnection attempts reached' 
        }));
      }
    };
  };

  const disconnect = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    setConnectionState({
      isConnected: false,
      isConnecting: false,
      error: null,
    });
  };

  // Connect on mount and when dependencies change
  useEffect(() => {
    if (enabled && ticketId && currentUserId) {
      connect();
    }
    
    return () => {
      disconnect();
    };
  }, [ticketId, currentUserId, enabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  return {
    connectionState,
    connect,
    disconnect,
    reconnect: () => {
      disconnect();
      setTimeout(connect, 100);
    },
  };
}
