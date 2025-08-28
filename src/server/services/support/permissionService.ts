import { TRPCError } from "@trpc/server";
import { PrismaClient, GymRole } from "@prisma/client";
import type { Context } from "@/server/trpc";

export interface TicketPermission {
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
  canAssign: boolean;
  canViewInternal: boolean;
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
          canViewInternal: true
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
          canViewInternal: false
        };
      }

      // Non-creators have no access unless they're super admin
      return {
        canRead: false,
        canWrite: false,
        canDelete: false,
        canAssign: false,
        canViewInternal: false,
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
   * Check if user can access main website support (should always be false)
   */
  checkMainWebsiteSupport(): { hasAccess: boolean; redirectUrl: string } {
    return {
      hasAccess: false,
      redirectUrl: "/login" // Redirect to login to determine appropriate dashboard
    };
  }
}
