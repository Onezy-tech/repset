import {  PrismaClient  } from "@/lib/prisma/generated/client";

export interface SimpleSupportPermission {
  canRead: boolean;
  canSendMessage: boolean;
  canChangeStatus: boolean;
  reason?: string;
}

export class SimpleSupportPermissionService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Check user permissions for a specific support ticket in the simple system
   */
  async checkTicketPermissions(
    userId: string,
    ticketId: string,
    dashboardContext?: string
  ): Promise<SimpleSupportPermission> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          platformRoles: true,
        }
      });

      if (!user) {
        return {
          canRead: false,
          canSendMessage: false,
          canChangeStatus: false,
          reason: "User not found"
        };
      }

      const ticket = await this.prisma.supportTicket.findUnique({
        where: { id: ticketId },
        select: {
          id: true,
          createdByUserId: true,
          status: true,
        }
      });

      if (!ticket) {
        return {
          canRead: false,
          canSendMessage: false,
          canChangeStatus: false,
          reason: "Ticket not found"
        };
      }

      // Super admins have full access
      if (user.platformRoles === "SUPERADMIN") {
        return {
          canRead: true,
          canSendMessage: true,
          canChangeStatus: true,
        };
      }

      // Ticket creator can read and send messages
      const isCreator = ticket.createdByUserId === userId;
      if (isCreator) {
        return {
          canRead: true,
          canSendMessage: ticket.status !== "CLOSED", // Can't send messages to closed tickets
          canChangeStatus: false, // Only super admins can change status
        };
      }

      // Non-creators have no access unless they're super admin
      return {
        canRead: false,
        canSendMessage: false,
        canChangeStatus: false,
        reason: "Not ticket creator and not super admin"
      };

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error checking ticket permissions:", error);
      return {
        canRead: false,
        canSendMessage: false,
        canChangeStatus: false,
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check if user can create tickets
   */
  async canCreateTicket(userId: string): Promise<{ canCreate: boolean; reason?: string }> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          platformRoles: true,
        }
      });

      if (!user) {
        return {
          canCreate: false,
          reason: "User not found"
        };
      }

      // Any authenticated user can create tickets
      return {
        canCreate: true
      };

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error checking ticket creation permissions:", error);
      return {
        canCreate: false,
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check if user can view all tickets (super admin only)
   */
  async canViewAllTickets(userId: string): Promise<{ canView: boolean; reason?: string }> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          platformRoles: true,
        }
      });

      if (!user) {
        return {
          canView: false,
          reason: "User not found"
        };
      }

      return {
        canView: user.platformRoles === "SUPERADMIN",
        reason: user.platformRoles !== "SUPERADMIN" ? "Only super admins can view all tickets" : undefined
      };

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error checking view all tickets permissions:", error);
      return {
        canView: false,
        reason: "Error checking permissions"
      };
    }
  }
}
