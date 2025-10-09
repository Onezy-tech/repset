import { useEffect, useRef, useCallback, useState } from "react";
import { io, Socket } from "socket.io-client";
import { SupportMessage } from "@/types/simple-support";

interface UseSimpleChatWebSocketProps {
  ticketId: string;
  currentUserId: string;
  currentUserName: string;
  currentUserRole: string; // "MEMBER" | "STAFF" | "ADMIN" | "SUPERADMIN"
  gymId?: string; // For context about which gym the user belongs to
  onNewMessage: (message: SupportMessage) => void;
  onStatusChange: (status: string) => void;
  onUserJoined?: (userId: string, userName: string, userRole: string) => void;
  onUserLeft?: (userId: string, userName: string) => void;
  onTyping?: (userId: string, userName: string, isTyping: boolean) => void;
}

interface ConnectionState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  activeUsers: Array<{ userId: string; userName: string; role: string }>;
}

// Helper function to determine dashboard context from role
function getDashboardContext(role: string): string {
  switch (role.toUpperCase()) {
    case "SUPERADMIN":
      return "superadmin";
    case "ADMIN":
      return "admin";
    case "STAFF":
      return "staff";
    case "MEMBER":
      return "member";
    default:
      return "member"; // fallback
  }
}

// Helper function to check if user is support (can manage tickets)
function isSupportRole(role: string): boolean {
  return role.toUpperCase() === "SUPERADMIN";
}

export function useSimpleChatWebSocket({
  ticketId,
  currentUserId,
  currentUserName,
  currentUserRole,
  gymId,
  onNewMessage,
  onStatusChange,
  onUserJoined,
  onUserLeft,
  onTyping,
}: UseSimpleChatWebSocketProps) {
  const socketRef = useRef<Socket | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    activeUsers: [],
  });
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Get dashboard context based on user role
  const dashboardContext = getDashboardContext(currentUserRole);
  const isSupport = isSupportRole(currentUserRole);

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (socketRef.current?.connected) return;

    setConnectionState(prev => ({ 
      ...prev, 
      isConnecting: true, 
      error: null 
    }));

    try {
      socketRef.current = io({
        path: "/api/socket",
        transports: ["websocket", "polling"],
      });

      const socket = socketRef.current;

      // Connection events
      socket.on("connect", () => {
        // Authenticate user with full user info
        socket.emit("authenticate", {
          userId: currentUserId,
          userName: currentUserName,
          userRole: currentUserRole,
          gymId: gymId,
          token: "temp_token", // You might want to get actual auth token from your auth system
        });
      });

      socket.on("authenticated", (data: { success: boolean; error?: string }) => {
        if (data.success) {
          // Join the ticket room with complete user context
          socket.emit("join-ticket", {
            ticketId,
            userId: currentUserId,
            userName: currentUserName,
            userRole: currentUserRole,
            gymId: gymId,
            dashboardContext: dashboardContext,
            isSupport: isSupport,
          });
        } else {
          setConnectionState(prev => ({ 
            ...prev, 
            isConnecting: false,
            error: data.error || "Authentication failed" 
          }));
        }
      });

      socket.on("joined-ticket", (data: { 
        ticketId: string;
        activeUsers?: Array<{ userId: string; userName: string; role: string }>;
      }) => {
        setConnectionState(prev => ({ 
          ...prev, 
          isConnected: true, 
          isConnecting: false, 
          error: null,
          activeUsers: data.activeUsers || []
        }));
      });

      socket.on("disconnect", () => {
        setConnectionState(prev => ({ 
          ...prev, 
          isConnected: false, 
          isConnecting: false, 
          activeUsers: []
        }));
      });

      socket.on("connect_error", (error) => {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("WebSocket connection error:", error);
        setConnectionState(prev => ({ 
          ...prev, 
          isConnected: false, 
          isConnecting: false, 
          error: error.message 
        }));
      });

      // Chat events - with proper role handling
      socket.on("message-received", (data: {
        id: string;
        ticketId: string;
        content: string;
        senderId: string;
        senderName: string;
        senderRole: string;
        createdAt: string;
        messageType: string;
      }) => {
        // Don't show our own messages (they're already shown optimistically)
        if (data.senderId === currentUserId) return;

        const message: SupportMessage = {
          id: data.id,
          content: data.content,
          ticketId: data.ticketId,
          senderId: data.senderId,
          messageType: data.messageType === "SYSTEM" ? "SYSTEM" : "USER",
          createdAt: data.createdAt,
          sender: {
            id: data.senderId,
            name: data.senderName,
            email: "",
            imageUrl: null,
            role: data.senderRole,
          },
        };

        onNewMessage(message);
      });

      socket.on("ticket-status-changed", (data: {
        ticketId: string;
        status: string;
        updatedBy: string;
        updatedByName: string;
        updatedByRole: string;
        updatedAt: string;
      }) => {
        onStatusChange(data.status);
        
        // Show a system message about status change
        const systemMessage: SupportMessage = {
          id: `system-status-${Date.now()}`,
          content: `Ticket status changed to ${data.status}`,
          ticketId: data.ticketId,
          senderId: data.updatedBy,
          messageType: "SYSTEM",
          createdAt: data.updatedAt,
          sender: {
            id: data.updatedBy,
            name: data.updatedByName,
            email: "",
            imageUrl: null,
            role: data.updatedByRole,
          },
        };
        
        onNewMessage(systemMessage);
      });

      // User presence events
      socket.on("user-joined", (data: { 
        userId: string; 
        userName: string;
        userRole: string;
        gymId?: string;
        ticketId: string;
      }) => {
        if (data.userId !== currentUserId) {
          console.log(`${data.userName} joined the chat`);
          
          setConnectionState(prev => ({
            ...prev,
            activeUsers: [
              ...prev.activeUsers.filter(u => u.userId !== data.userId),
              { userId: data.userId, userName: data.userName, role: data.userRole }
            ]
          }));
          
          onUserJoined?.(data.userId, data.userName, data.userRole);
        }
      });

      socket.on("user-left", (data: { 
        userId: string; 
        userName: string;
        userRole: string;
        ticketId: string;
      }) => {
        if (data.userId !== currentUserId) {
          console.log(`${data.userName} left the chat`);
          
          setConnectionState(prev => ({
            ...prev,
            activeUsers: prev.activeUsers.filter(u => u.userId !== data.userId)
          }));
          
          onUserLeft?.(data.userId, data.userName);
        }
      });

      // Typing indicators
      socket.on("user-typing", (data: { 
        userId: string; 
        userName: string;
        ticketId: string; 
        isTyping: boolean;
      }) => {
        // Don't show typing indicator for ourselves
        if (data.userId !== currentUserId) {
          onTyping?.(data.userId, data.userName, data.isTyping);
        }
      });

      // Error handling
      socket.on("error", (data: { message: string }) => {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("WebSocket error:", data.message);
        setConnectionState(prev => ({ ...prev, error: data.message }));
      });

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to initialize WebSocket:", error);
      setConnectionState(prev => ({ 
        ...prev, 
        isConnected: false, 
        isConnecting: false, 
        error: "Connection failed" 
      }));
    }
  }, [ticketId, currentUserId, currentUserName, currentUserRole, gymId, dashboardContext, isSupport, onNewMessage, onStatusChange, onUserJoined, onUserLeft, onTyping]);

  // Disconnect from WebSocket
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit("leave-ticket", { 
        ticketId,
        userId: currentUserId,
        userName: currentUserName,
        userRole: currentUserRole
      });
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setConnectionState(prev => ({ 
      ...prev, 
      isConnected: false, 
      isConnecting: false, 
      error: null,
      activeUsers: []
    }));
  }, [ticketId, currentUserId, currentUserName, currentUserRole]);

  // Send a new message
  const sendMessage = useCallback((messageId: string, content: string) => {
    if (!socketRef.current?.connected) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("WebSocket not connected");
      return;
    }

    socketRef.current.emit("new-message", {
      ticketId,
      messageId,
      content,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: currentUserRole,
      gymId: gymId,
      createdAt: new Date().toISOString(),
    });
  }, [ticketId, currentUserId, currentUserName, currentUserRole, gymId]);

  // Send status update (only for support users)
  const sendStatusUpdate = useCallback((status: string) => {
    if (!socketRef.current?.connected) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("WebSocket not connected");
      return;
    }

    if (!isSupport) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("User not authorized to update ticket status");
      return;
    }

    socketRef.current.emit("ticket-status-updated", {
      ticketId,
      status,
      updatedBy: currentUserId,
      updatedByName: currentUserName,
      updatedByRole: currentUserRole,
    });
  }, [ticketId, currentUserId, currentUserName, currentUserRole, isSupport]);

  // Send typing indicators
  const sendTypingStart = useCallback(() => {
    if (!socketRef.current?.connected) return;

    socketRef.current.emit("typing-start", { 
      ticketId,
      userId: currentUserId,
      userName: currentUserName
    });

    // Auto-stop typing after 3 seconds
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      sendTypingStop();
    }, 3000);
  }, [ticketId, currentUserId, currentUserName]);

  const sendTypingStop = useCallback(() => {
    if (!socketRef.current?.connected) return;

    socketRef.current.emit("typing-stop", { 
      ticketId,
      userId: currentUserId,
      userName: currentUserName
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = undefined;
    }
  }, [ticketId, currentUserId, currentUserName]);

  // Manual reconnect
  const reconnect = useCallback(() => {
    disconnect();
    setTimeout(() => {
      connect();
    }, 1000);
  }, [disconnect, connect]);

  // Auto-connect on mount and reconnect when parameters change
  useEffect(() => {
    if (ticketId && currentUserId) {
      connect();
    }
    return () => {
      disconnect();
    };
  }, [ticketId, currentUserId, connect, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return {
    connectionState,
    isSupport,
    dashboardContext,
    connect,
    disconnect,
    reconnect,
    sendMessage,
    sendStatusUpdate,
    sendTypingStart,
    sendTypingStop,
  };
}
