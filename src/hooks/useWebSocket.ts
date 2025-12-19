"use client";

import { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import wsClient from "@/lib/websocket/client";

export function useWebSocket() {
  const { user } = useUser();
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const connectionAttempted = useRef(false);

  useEffect(() => {
    if (user && !connectionAttempted.current) {
      connectionAttempted.current = true;
      
      const connectWebSocket = async () => {
        try {
          // Get auth token from Clerk
          const token = await fetch('/api/getToken').then(res => res.text());
          if (!token) {
            throw new Error("No auth token available");
          }

          await wsClient.connect(user.id, token);
          setIsConnected(true);
          setConnectionError(null);
        } catch (error) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to connect WebSocket:", error);
          setConnectionError(error instanceof Error ? error.message : "Connection failed");
          setIsConnected(false);
        }
      };

      connectWebSocket();
    }

    return () => {
      if (connectionAttempted.current) {
        wsClient.disconnect();
        setIsConnected(false);
        connectionAttempted.current = false;
      }
    };
  }, [user]);

  return {
    isConnected,
    connectionError,
    wsClient,
  };
}

export function useTicketWebSocket(
  ticketId: string,
  dashboardContext: string,
  userRole: string
) {
  const { isConnected, wsClient } = useWebSocket();
  const [isInRoom, setIsInRoom] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [connectedUsers, setConnectedUsers] = useState<string[]>([]);

  // Join ticket room when connected
  useEffect(() => {
    if (isConnected && ticketId && !isInRoom) {
      wsClient.joinTicket(ticketId, dashboardContext, userRole)
        .then(() => {
          setIsInRoom(true);
        })
        .catch((error) => {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to join ticket room:", error);
        });
    }

    return () => {
      if (isInRoom && ticketId) {
        wsClient.leaveTicket(ticketId);
        setIsInRoom(false);
      }
    };
  }, [isConnected, ticketId, dashboardContext, userRole, isInRoom]);

  // Handle typing indicators
  useEffect(() => {
    const handleUserTyping = (data: { userId: string; ticketId: string; isTyping: boolean }) => {
      if (data.ticketId === ticketId) {
        setTypingUsers(prev => {
          if (data.isTyping) {
            return prev.includes(data.userId) ? prev : [...prev, data.userId];
          } else {
            return prev.filter(id => id !== data.userId);
          }
        });
      }
    };

    const handleUserJoined = (data: { userId: string; ticketId: string }) => {
      if (data.ticketId === ticketId) {
        setConnectedUsers(prev => 
          prev.includes(data.userId) ? prev : [...prev, data.userId]
        );
      }
    };

    const handleUserLeft = (data: { userId: string; ticketId: string }) => {
      if (data.ticketId === ticketId) {
        setConnectedUsers(prev => prev.filter(id => id !== data.userId));
        setTypingUsers(prev => prev.filter(id => id !== data.userId));
      }
    };

    wsClient.onUserTyping(handleUserTyping);
    wsClient.onUserJoined(handleUserJoined);
    wsClient.onUserLeft(handleUserLeft);

    return () => {
      wsClient.offUserTyping(handleUserTyping);
      wsClient.offUserJoined(handleUserJoined);
      wsClient.offUserLeft(handleUserLeft);
    };
  }, [ticketId]);

  const startTyping = () => {
    if (isInRoom) {
      wsClient.startTyping(ticketId);
    }
  };

  const stopTyping = () => {
    if (isInRoom) {
      wsClient.stopTyping(ticketId);
    }
  };

  const sendMessage = (messageData: {
    messageId: string;
    content: string;
    senderId: string;
    senderName: string;
    createdAt: string;
  }) => {
    if (isInRoom) {
      wsClient.sendMessage({
        ...messageData,
        ticketId,
      });
    }
  };

  return {
    isInRoom,
    typingUsers,
    connectedUsers,
    startTyping,
    stopTyping,
    sendMessage,
    wsClient,
  };
}

export function useTicketNotifications() {
  const { wsClient } = useWebSocket();
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    const handleNewTicketMessage = (data: { ticketId: string; messageData: any; notificationId: string }) => {
      setNotifications(prev => [...prev, data]);
    };

    const handleTicketStatusChanged = (data: { ticketId: string; status: string; updatedBy: string; updatedAt: string }) => {
      setNotifications(prev => [...prev, {
        type: 'status-change',
        ...data,
        notificationId: `status-${data.ticketId}-${Date.now()}`,
      }]);
    };

    wsClient.onNewTicketMessage(handleNewTicketMessage);
    wsClient.onTicketStatusChanged(handleTicketStatusChanged);

    return () => {
      wsClient.offNewTicketMessage(handleNewTicketMessage);
      wsClient.offTicketStatusChanged(handleTicketStatusChanged);
    };
  }, [wsClient]);

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.notificationId !== notificationId));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  return {
    notifications,
    markAsRead,
    clearAll,
  };
}
