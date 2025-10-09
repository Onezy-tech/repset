"use client";

import io from "socket.io-client";
import type { Socket as SocketIOClientSocket } from "socket.io-client";

class WebSocketClient {
  private socket: SocketIOClientSocket | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(userId: string, token: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve(true);
        return;
      }

      this.socket = io({
        path: "/api/socket",
        autoConnect: false,
      });

      this.socket.on("connect", () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        
        // Authenticate with the server
        this.socket?.emit("authenticate", { userId, token });
      });

      this.socket.on("authenticated", (data: { success: boolean; error?: string }) => {
        if (data.success) {
          resolve(true);
        } else {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("WebSocket authentication failed:", data.error);
          reject(new Error(data.error || "Authentication failed"));
        }
      });

  this.socket.on("disconnect", (reason: string) => {
        this.isConnected = false;
        
        if (reason === "io server disconnect") {
          // Server disconnected, try to reconnect
          this.handleReconnect();
        }
      });

  this.socket.on("connect_error", (error: Error) => {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("WebSocket connection error:", error);
        this.handleReconnect();
      });

  this.socket.on("error", (error: Error) => {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("WebSocket error:", error);
      });

      this.socket.connect();
    });
  }

  private handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      in ${delay}ms`);
      
      setTimeout(() => {
        this.socket?.connect();
      }, delay);
    } else {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Max reconnection attempts reached");
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Ticket room management
  joinTicket(ticketId: string, dashboardContext: string, userRole: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        reject(new Error("WebSocket not connected"));
        return;
      }

      this.socket.emit("join-ticket", { ticketId, dashboardContext, userRole });
      
      this.socket.once("joined-ticket", (data: { ticketId: string }) => {
        if (data.ticketId === ticketId) {
          resolve();
        }
      });

      this.socket.once("error", (error: { message: string }) => {
        reject(new Error(error.message));
      });
    });
  }

  leaveTicket(ticketId: string): Promise<void> {
    return new Promise((resolve) => {
      if (!this.socket?.connected) {
        resolve();
        return;
      }

      this.socket.emit("leave-ticket", { ticketId });
      
      this.socket.once("left-ticket", (data: { ticketId: string }) => {
        if (data.ticketId === ticketId) {
          resolve();
        }
      });
    });
  }

  // Typing indicators
  startTyping(ticketId: string) {
    if (this.socket?.connected) {
      this.socket.emit("typing-start", { ticketId });
    }
  }

  stopTyping(ticketId: string) {
    if (this.socket?.connected) {
      this.socket.emit("typing-stop", { ticketId });
    }
  }

  // Message handling
  sendMessage(messageData: {
    ticketId: string;
    messageId: string;
    content: string;
    senderId: string;
    senderName: string;
    createdAt: string;
  }) {
    if (this.socket?.connected) {
      this.socket.emit("new-message", messageData);
    }
  }

  // Event listeners
  onMessageReceived(callback: (message: any) => void) {
    if (this.socket) {
      this.socket.on("message-received", callback);
    }
  }

  onUserTyping(callback: (data: { userId: string; ticketId: string; isTyping: boolean }) => void) {
    if (this.socket) {
      this.socket.on("user-typing", callback);
    }
  }

  onUserJoined(callback: (data: { userId: string; ticketId: string }) => void) {
    if (this.socket) {
      this.socket.on("user-joined", callback);
    }
  }

  onUserLeft(callback: (data: { userId: string; ticketId: string }) => void) {
    if (this.socket) {
      this.socket.on("user-left", callback);
    }
  }

  onTicketStatusChanged(callback: (data: { ticketId: string; status: string; updatedBy: string; updatedAt: string }) => void) {
    if (this.socket) {
      this.socket.on("ticket-status-changed", callback);
    }
  }

  onNewTicketMessage(callback: (data: { ticketId: string; messageData: any; notificationId: string }) => void) {
    if (this.socket) {
      this.socket.on("new-ticket-message", callback);
    }
  }

  // Remove event listeners
  offMessageReceived(callback?: (message: any) => void) {
    if (this.socket) {
      this.socket.off("message-received", callback);
    }
  }

  offUserTyping(callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off("user-typing", callback);
    }
  }

  offUserJoined(callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off("user-joined", callback);
    }
  }

  offUserLeft(callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off("user-left", callback);
    }
  }

  offTicketStatusChanged(callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off("ticket-status-changed", callback);
    }
  }

  offNewTicketMessage(callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off("new-ticket-message", callback);
    }
  }

  // Utility methods
  isSocketConnected(): boolean {
    return this.isConnected && this.socket?.connected === true;
  }

  getSocket(): SocketIOClientSocket | null {
    return this.socket;
  }
}

// Global instance
const wsClient = new WebSocketClient();

export default wsClient;