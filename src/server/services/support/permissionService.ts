import { TRPCError } from "@trpc/server";
import { PrismaClient, GymRole } from "@prisma/client";
import type { Context } from "@/server/trpc";

export interface TicketPermission {
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
  canAssign: boolean;
  canViewInternal: boolean;
  canSendMessage: boolean;
  canEditTicket: boolean;
  canChangeStatus: boolean;
  canAddParticipants: boolean;
  reason?: string;
}

export interface MessagePermission {
  canRead: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canReact: boolean;
  canReply: boolean;
  canViewAttachments: boolean;
  reason?: string;
}

export interface ParticipantPermission {
  canJoin: boolean;
  canLeave: boolean;
  canInviteOthers: boolean;
  canRemoveOthers: boolean;
  canViewParticipants: boolean;
  reason?: string;
}

export interface DashboardAccess {
  hasAccess: boolean;
  allowedContexts: string[];
  userRole: GymRole | "SUPERADMIN";
  reason?: string;
}

export class PermissionService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Check if user can access a specific dashboard context
   */
  async checkDashboardAccess(
    userId: string,
    dashboardContext: string,
    gymId?: string
  ): Promise<DashboardAccess> {
    try {
      // Get user with platform roles
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          userRoles: {
            where: gymId ? { gymId } : undefined,
            include: { gym: true }
          },
          adminProfile: true
        }
      });

      if (!user) {
        return {
          hasAccess: false,
          allowedContexts: [],
          userRole: "MEMBER",
          reason: "User not found"
        };
      }

      // Check for super admin access
      if (user.platformRoles === "SUPERADMIN") {
        return {
          hasAccess: true,
          allowedContexts: ["member", "staff", "admin", "superadmin"],
          userRole: "SUPERADMIN"
        };
      }

      const allowedContexts: string[] = [];
      let primaryRole: GymRole = "MEMBER";

      // Check user roles in gyms
      if (user.userRoles.length > 0) {
        const userRole = user.userRoles[0]; // Get first role
        if (userRole.role === "MEMBER") {
          allowedContexts.push("member");
          primaryRole = "MEMBER";
        } else if (userRole.role === "STAFF") {
          allowedContexts.push("staff");
          primaryRole = "STAFF";
        } else if (userRole.role === "ADMIN") {
          allowedContexts.push("admin");
          primaryRole = "ADMIN";
        }
      }

      // Check admin profile
      if (user.adminProfile) {
        allowedContexts.push("admin");
        primaryRole = "ADMIN";
      }

      const hasAccess = allowedContexts.includes(dashboardContext);

      return {
        hasAccess,
        allowedContexts,
        userRole: primaryRole,
        reason: hasAccess ? undefined : `User does not have ${dashboardContext} role access`
      };
    } catch (error) {
      console.error("Error checking dashboard access:", error);
      return {
        hasAccess: false,
        allowedContexts: [],
        userRole: "MEMBER",
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check user permissions for a specific ticket with chat isolation
   */
  async checkTicketPermissions(
    userId: string,
    ticketId: string,
    dashboardContext?: string
  ): Promise<TicketPermission> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          userRoles: true,
          adminProfile: true
        }
      });

      if (!user) {
        return {
          canRead: false,
          canWrite: false,
          canDelete: false,
          canAssign: false,
          canViewInternal: false,
          canSendMessage: false,
          canEditTicket: false,
          canChangeStatus: false,
          canAddParticipants: false,
          reason: "User not found"
        };
      }

      const ticket = await this.prisma.ticket.findUnique({
        where: { id: ticketId },
        include: {
          createdByUser: true
        }
      });

      if (!ticket) {
        return {
          canRead: false,
          canWrite: false,
          canDelete: false,
          canAssign: false,
          canViewInternal: false,
          canSendMessage: false,
          canEditTicket: false,
          canChangeStatus: false,
          canAddParticipants: false,
          reason: "Ticket not found"
        };
      }

      // Super admin has full access to all tickets
      if (user.platformRoles === "SUPERADMIN") {
        return {
          canRead: true,
          canWrite: true,
          canDelete: true,
          canAssign: false, // No assignment functionality
          canViewInternal: true,
          canSendMessage: true,
          canEditTicket: true,
          canChangeStatus: true,
          canAddParticipants: true
        };
      }

      // Check if user created the ticket
      const isCreator = ticket.createdByUserId === userId;

      // Check role-based access with dashboard context isolation
      const dashboardAccess = await this.checkDashboardAccess(
        userId,
        dashboardContext || ticket.dashboardContext
      );

      if (!dashboardAccess.hasAccess) {
        return {
          canRead: false,
          canWrite: false,
          canDelete: false,
          canAssign: false,
          canViewInternal: false,
          canSendMessage: false,
          canEditTicket: false,
          canChangeStatus: false,
          canAddParticipants: false,
          reason: "No dashboard access"
        };
      }

      // Implement chat isolation: users can only access tickets from their role context
      const userRole = dashboardAccess.userRole;
      const ticketOriginatingRole = ticket.originatingRole;
      const ticketDashboardContext = ticket.dashboardContext;

      // Check if user's role matches the ticket's originating context
      const hasRoleAccess = 
        (userRole === "MEMBER" && ticketOriginatingRole === "MEMBER" && ticketDashboardContext === "member") ||
        (userRole === "STAFF" && ticketOriginatingRole === "STAFF" && ticketDashboardContext === "staff") ||
        (userRole === "ADMIN" && ticketOriginatingRole === "ADMIN" && ticketDashboardContext === "admin");

      if (!hasRoleAccess && !isCreator) {
        return {
          canRead: false,
          canWrite: false,
          canDelete: false,
          canAssign: false,
          canViewInternal: false,
          canSendMessage: false,
          canEditTicket: false,
          canChangeStatus: false,
          canAddParticipants: false,
          reason: "Ticket is from a different role context"
        };
      }

      // Regular users can only access their own tickets from their role context
      if (isCreator && hasRoleAccess) {
        return {
          canRead: true,
          canWrite: true,
          canDelete: false, // Users can't delete tickets
          canAssign: false, // No assignment functionality
          canViewInternal: false,
          canSendMessage: true,
          canEditTicket: true,
          canChangeStatus: false, // Only super admins can change status
          canAddParticipants: false // Only super admins can add participants
        };
      }

      // Non-creators have no access unless they're super admin
      return {
        canRead: false,
        canWrite: false,
        canDelete: false,
        canAssign: false,
        canViewInternal: false,
        canSendMessage: false,
        canEditTicket: false,
        canChangeStatus: false,
        canAddParticipants: false,
        reason: "Not ticket creator and not super admin"
      };

    } catch (error) {
      console.error("Error checking ticket permissions:", error);
      return {
        canRead: false,
        canWrite: false,
        canDelete: false,
        canAssign: false,
        canViewInternal: false,
        canSendMessage: false,
        canEditTicket: false,
        canChangeStatus: false,
        canAddParticipants: false,
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Validate that a user can create a ticket in the specified dashboard context
   */
  async validateTicketCreation(
    userId: string,
    dashboardContext: string,
    gymId?: string
  ): Promise<{ canCreate: boolean; reason?: string }> {
    const access = await this.checkDashboardAccess(userId, dashboardContext, gymId);
    
    return {
      canCreate: access.hasAccess,
      reason: access.reason
    };
  }

  /**
   * Get user's role in a specific gym context
   */
  async getUserRoleInGym(userId: string, gymId: string): Promise<GymRole | "SUPERADMIN" | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        adminProfile: true,
        userRoles: {
          where: { gymId }
        }
      }
    });

    if (!user) return null;
    if (user.platformRoles === "SUPERADMIN") return "SUPERADMIN";

    if (user.adminProfile) return "ADMIN";

    const userRole = user.userRoles[0];
    if (userRole) return userRole.role;

    return null;
  }

  /**
   * Check user permissions for a specific message
   */
  async checkMessagePermissions(
    userId: string,
    messageId: string,
    action: "read" | "edit" | "delete" | "react" | "reply"
  ): Promise<MessagePermission> {
    try {
      const message = await this.prisma.message.findUnique({
        where: { id: messageId },
        include: {
          ticket: {
            include: {
              createdByUser: true,
              participants: {
                where: { userId }
              }
            }
          },
          sender: true
        }
      });

      if (!message) {
        return {
          canRead: false,
          canEdit: false,
          canDelete: false,
          canReact: false,
          canReply: false,
          canViewAttachments: false,
          reason: "Message not found"
        };
      }

      // First check if user has access to the ticket
      const ticketPermissions = await this.checkTicketPermissions(
        userId,
        message.ticketId
      );

      if (!ticketPermissions.canRead) {
        return {
          canRead: false,
          canEdit: false,
          canDelete: false,
          canReact: false,
          canReply: false,
          canViewAttachments: false,
          reason: "No access to ticket"
        };
      }

      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      const isSuperAdmin = user?.platformRoles === "SUPERADMIN";
      const isMessageSender = message.senderId === userId;
      const isTicketCreator = message.ticket.createdByUserId === userId;
      const isParticipant = message.ticket.participants.length > 0;

      // Base permissions for reading
      const basePermissions: MessagePermission = {
        canRead: true,
        canEdit: false,
        canDelete: false,
        canReact: true,
        canReply: true,
        canViewAttachments: true
      };

      // Super admins can do everything
      if (isSuperAdmin) {
        return {
          ...basePermissions,
          canEdit: true,
          canDelete: true
        };
      }

      // Message senders can edit their own messages (within time limit)
      if (isMessageSender) {
        const messageAge = Date.now() - message.createdAt.getTime();
        const editTimeLimit = 15 * 60 * 1000; // 15 minutes

        return {
          ...basePermissions,
          canEdit: messageAge < editTimeLimit && message.messageType === "TEXT",
          canDelete: false // Users can't delete messages, only edit
        };
      }

      // Ticket creators and participants can read and react
      if (isTicketCreator || isParticipant) {
        return basePermissions;
      }

      return {
        canRead: false,
        canEdit: false,
        canDelete: false,
        canReact: false,
        canReply: false,
        canViewAttachments: false,
        reason: "No message access"
      };

    } catch (error) {
      console.error("Error checking message permissions:", error);
      return {
        canRead: false,
        canEdit: false,
        canDelete: false,
        canReact: false,
        canReply: false,
        canViewAttachments: false,
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check user permissions for ticket participants
   */
  async checkParticipantPermissions(
    userId: string,
    ticketId: string
  ): Promise<ParticipantPermission> {
    try {
      const ticketPermissions = await this.checkTicketPermissions(userId, ticketId);

      if (!ticketPermissions.canRead) {
        return {
          canJoin: false,
          canLeave: false,
          canInviteOthers: false,
          canRemoveOthers: false,
          canViewParticipants: false,
          reason: "No ticket access"
        };
      }

      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      const isSuperAdmin = user?.platformRoles === "SUPERADMIN";

      // Super admins have full participant management
      if (isSuperAdmin) {
        return {
          canJoin: true,
          canLeave: true,
          canInviteOthers: true,
          canRemoveOthers: true,
          canViewParticipants: true
        };
      }

      // Regular users have limited participant permissions
      return {
        canJoin: true, // Users can join conversations by sending messages
        canLeave: false, // Users can't leave ticket conversations
        canInviteOthers: false, // Only super admins can invite
        canRemoveOthers: false, // Only super admins can remove
        canViewParticipants: true // Users can see who's in the conversation
      };

    } catch (error) {
      console.error("Error checking participant permissions:", error);
      return {
        canJoin: false,
        canLeave: false,
        canInviteOthers: false,
        canRemoveOthers: false,
        canViewParticipants: false,
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check if user can upload files to a ticket
   */
  async checkFileUploadPermissions(
    userId: string,
    ticketId: string
  ): Promise<{ canUpload: boolean; maxFileSize: number; allowedTypes: string[]; reason?: string }> {
    try {
      const ticketPermissions = await this.checkTicketPermissions(userId, ticketId);

      if (!ticketPermissions.canSendMessage) {
        return {
          canUpload: false,
          maxFileSize: 0,
          allowedTypes: [],
          reason: "No message sending permissions"
        };
      }

      // Standard file upload limits for support tickets
      return {
        canUpload: true,
        maxFileSize: 4 * 1024 * 1024, // 4MB
        allowedTypes: [
          "image/jpeg",
          "image/png",
          "image/gif",
          "application/pdf",
          "text/plain"
        ]
      };

    } catch (error) {
      console.error("Error checking file upload permissions:", error);
      return {
        canUpload: false,
        maxFileSize: 0,
        allowedTypes: [],
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check if user can perform bulk operations on tickets
   */
  async checkBulkOperationPermissions(
    userId: string,
    operation: "delete" | "status_change" | "export"
  ): Promise<{ canPerform: boolean; reason?: string }> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId }
      });

      const isSuperAdmin = user?.platformRoles === "SUPERADMIN";

      // Only super admins can perform bulk operations
      if (!isSuperAdmin) {
        return {
          canPerform: false,
          reason: "Only super admins can perform bulk operations"
        };
      }

      return {
        canPerform: true
      };

    } catch (error) {
      console.error("Error checking bulk operation permissions:", error);
      return {
        canPerform: false,
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check if user can access analytics and reporting
   */
  async checkAnalyticsPermissions(
    userId: string,
    scope: "own" | "gym" | "global"
  ): Promise<{ canView: boolean; allowedScopes: string[]; reason?: string }> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          adminProfile: true,
          userRoles: true
        }
      });

      if (!user) {
        return {
          canView: false,
          allowedScopes: [],
          reason: "User not found"
        };
      }

      const allowedScopes: string[] = ["own"]; // Everyone can see their own stats

      // Super admins can see global analytics
      if (user.platformRoles === "SUPERADMIN") {
        allowedScopes.push("gym", "global");
      }

      // Gym admins can see gym-level analytics
      if (user.adminProfile || user.userRoles.some(role => role.role === "ADMIN")) {
        allowedScopes.push("gym");
      }

      return {
        canView: allowedScopes.includes(scope),
        allowedScopes,
        reason: allowedScopes.includes(scope) ? undefined : `No access to ${scope} analytics`
      };

    } catch (error) {
      console.error("Error checking analytics permissions:", error);
      return {
        canView: false,
        allowedScopes: [],
        reason: "Error checking permissions"
      };
    }
  }

  /**
   * Check if user can access main website support (should always be false)
   */
  checkMainWebsiteSupport(): { hasAccess: boolean; redirectUrl: string } {
    return {
      hasAccess: false,
      redirectUrl: "/login" // Redirect to login to determine appropriate dashboard
    };
  }
}
