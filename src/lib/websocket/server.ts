import { Server as HTTPServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { prisma } from "@/db";
import { PermissionService } from "@/server/services/support/permissionService";

export class TicketWebSocketManager {
  private io: SocketIOServer;
  private permissionService: PermissionService;

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true,
      },
      path: "/api/socket",
    });

    this.permissionService = new PermissionService(prisma);
    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.io.on("connection", (socket) => {
      console.log(`Client connected: ${socket.id}`);

      // Handle user authentication
      socket.on("authenticate", async (data: { userId: string; token: string }) => {
        try {
          // TODO: Verify JWT token with Clerk
          // For now, just store the userId
          socket.data.userId = data.userId;
          socket.emit("authenticated", { success: true });
        } catch (error) {
          socket.emit("authenticated", { success: false, error: "Invalid token" });
        }
      });

      // Join ticket room with permission validation
      socket.on("join-ticket", async (data: { 
        ticketId: string; 
        dashboardContext: string;
        userRole: string;
      }) => {
        try {
          if (!socket.data.userId) {
            socket.emit("error", { message: "Not authenticated" });
            return;
          }

          // Check if user has permission to access this ticket
          const permissions = await this.permissionService.checkTicketPermissions(
            socket.data.userId,
            data.ticketId,
            data.dashboardContext
          );

          if (!permissions.canRead) {
            socket.emit("error", { message: "Access denied to this ticket" });
            return;
          }

          // Join the ticket room
          const roomName = `ticket-${data.ticketId}`;
          await socket.join(roomName);
          
          // Update user presence
          await this.updateUserPresence(socket.data.userId, data.ticketId, true);
          
          // Notify others in the room about user joining
          socket.to(roomName).emit("user-joined", {
            userId: socket.data.userId,
            ticketId: data.ticketId,
          });

          socket.emit("joined-ticket", { ticketId: data.ticketId });
        } catch (error) {
          console.error("Error joining ticket room:", error);
          socket.emit("error", { message: "Failed to join ticket room" });
        }
      });

      // Leave ticket room
      socket.on("leave-ticket", async (data: { ticketId: string }) => {
        try {
          const roomName = `ticket-${data.ticketId}`;
          await socket.leave(roomName);
          
          if (socket.data.userId) {
            // Update user presence
            await this.updateUserPresence(socket.data.userId, data.ticketId, false);
            
            // Notify others in the room about user leaving
            socket.to(roomName).emit("user-left", {
              userId: socket.data.userId,
              ticketId: data.ticketId,
            });
          }

          socket.emit("left-ticket", { ticketId: data.ticketId });
        } catch (error) {
          console.error("Error leaving ticket room:", error);
        }
      });

      // Handle typing indicators
      socket.on("typing-start", (data: { ticketId: string }) => {
        if (!socket.data.userId) return;
        
        const roomName = `ticket-${data.ticketId}`;
        socket.to(roomName).emit("user-typing", {
          userId: socket.data.userId,
          ticketId: data.ticketId,
          isTyping: true,
        });
      });

      socket.on("typing-stop", (data: { ticketId: string }) => {
        if (!socket.data.userId) return;
        
        const roomName = `ticket-${data.ticketId}`;
        socket.to(roomName).emit("user-typing", {
          userId: socket.data.userId,
          ticketId: data.ticketId,
          isTyping: false,
        });
      });

      // Handle new messages
      socket.on("new-message", async (data: {
        ticketId: string;
        messageId: string;
        content: string;
        senderId: string;
        senderName: string;
        createdAt: string;
      }) => {
        try {
          if (!socket.data.userId) {
            socket.emit("error", { message: "Not authenticated" });
            return;
          }

          // Verify the sender is the authenticated user
          if (data.senderId !== socket.data.userId) {
            socket.emit("error", { message: "Invalid sender" });
            return;
          }

          const roomName = `ticket-${data.ticketId}`;
          
          // Broadcast the message to all users in the ticket room
          this.io.to(roomName).emit("message-received", {
            id: data.messageId,
            ticketId: data.ticketId,
            content: data.content,
            senderId: data.senderId,
            senderName: data.senderName,
            createdAt: data.createdAt,
            messageType: "TEXT",
          });

          // Send notification to super admins if message is from a regular user
          await this.notifySuperAdmins(data.ticketId, data);

        } catch (error) {
          console.error("Error handling new message:", error);
          socket.emit("error", { message: "Failed to send message" });
        }
      });

      // Handle ticket status updates
      socket.on("ticket-status-updated", async (data: {
        ticketId: string;
        status: string;
        updatedBy: string;
      }) => {
        try {
          const roomName = `ticket-${data.ticketId}`;
          
          // Broadcast status update to all users in the ticket room
          this.io.to(roomName).emit("ticket-status-changed", {
            ticketId: data.ticketId,
            status: data.status,
            updatedBy: data.updatedBy,
            updatedAt: new Date().toISOString(),
          });

        } catch (error) {
          console.error("Error handling status update:", error);
        }
      });

      // Handle disconnection
      socket.on("disconnect", async () => {
        console.log(`Client disconnected: ${socket.id}`);
        
        if (socket.data.userId) {
          // Update user presence to offline
          await this.updateUserPresence(socket.data.userId, null, false);
        }
      });
    });
  }

  private async updateUserPresence(
    userId: string, 
    ticketId: string | null, 
    isOnline: boolean
  ) {
    try {
      await prisma.userPresence.upsert({
        where: { userId },
        create: {
          userId,
          isOnline,
          lastSeen: new Date(),
          currentUrl: ticketId ? `/support/${ticketId}` : null,
        },
        update: {
          isOnline,
          lastSeen: new Date(),
          currentUrl: ticketId ? `/support/${ticketId}` : null,
        },
      });
    } catch (error) {
      console.error("Error updating user presence:", error);
    }
  }

  private async notifySuperAdmins(ticketId: string, messageData: any) {
    try {
      // Get all super admin users
      const superAdmins = await prisma.user.findMany({
        where: { platformRoles: "SUPERADMIN" },
        select: { id: true },
      });

      // Send notification to each super admin
      for (const admin of superAdmins) {
        this.io.emit("new-ticket-message", {
          ticketId,
          messageData,
          notificationId: `${ticketId}-${Date.now()}`,
        });
      }
    } catch (error) {
      console.error("Error notifying super admins:", error);
    }
  }

  public broadcastToTicket(ticketId: string, event: string, data: any) {
    const roomName = `ticket-${ticketId}`;
    this.io.to(roomName).emit(event, data);
  }

  public broadcastToUser(userId: string, event: string, data: any) {
    this.io.emit(event, { ...data, userId });
  }

  public getConnectedUsers(ticketId: string): Promise<string[]> {
    return new Promise((resolve) => {
      const roomName = `ticket-${ticketId}`;
      const room = this.io.sockets.adapter.rooms.get(roomName);
      const userIds: string[] = [];
      
      if (room) {
        room.forEach((socketId) => {
          const socket = this.io.sockets.sockets.get(socketId);
          if (socket?.data.userId) {
            userIds.push(socket.data.userId);
          }
        });
      }
      
      resolve(userIds);
    });
  }
}

// Global instance
let wsManager: TicketWebSocketManager | null = null;

export function initializeWebSocket(server: HTTPServer): TicketWebSocketManager {
  if (!wsManager) {
    wsManager = new TicketWebSocketManager(server);
  }
  return wsManager;
}

export function getWebSocketManager(): TicketWebSocketManager | null {
  return wsManager;
}