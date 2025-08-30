import { z } from "zod";
import {
  router,
  protectedProcedure,
  memberProcedure,
  staffProcedure,
  adminProcedure,
  superAdminProcedure,
} from "@/server/api/trpc";
import { TRPCError } from "@trpc/server";
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";
import { PermissionService } from "@/server/services/support/permissionService";

// Input validation schemas
const createTicketSchema = z.object({
  subject: z
    .string()
    .min(1, "Subject is required")
    .max(200, "Subject too long"),
  description: z.string().min(1, "Description is required"),
  priority: z.nativeEnum(TicketPriority).default(TicketPriority.MEDIUM),
  category: z.string().max(100).optional(),
  tags: z.array(z.string()).default([]),
  originatingRole: z.nativeEnum(GymRole).default(GymRole.MEMBER),
  dashboardContext: z.string().default("member"),
  attachments: z.array(z.object({
    fileName: z.string(),
    fileUrl: z.string(),
    fileSize: z.number(),
    mimeType: z.string(),
  })).optional(),
});

const updateTicketSchema = z.object({
  ticketId: z.string(),
  subject: z.string().min(1).max(200).optional(),
  description: z.string().min(1).optional(),
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  category: z.string().max(100).optional(),
  tags: z.array(z.string()).optional(),
  satisfactionScore: z.number().min(1).max(5).optional(),
});

const ticketFiltersSchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  category: z.string().optional(),
  originatingRole: z.nativeEnum(GymRole).optional(),
  dashboardContext: z.string().optional(),
  createdByUserId: z.string().optional(),
  search: z.string().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
});

// Role-based access control helpers using PermissionService
const checkTicketAccess = async (
  ctx: any,
  ticketId: string,
  dashboardContext?: string
) => {
  const permissionService = new PermissionService(ctx.prisma);

  const permissions = await permissionService.checkTicketPermissions(
    ctx.user.id,
    ticketId,
    dashboardContext
  );

  if (!permissions.canRead) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: permissions.reason || "Access denied to this ticket",
    });
  }

  const ticket = await ctx.prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      createdByUser: true,
    },
  });

  if (!ticket) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Ticket not found",
    });
  }

  return { ticket, permissions };
};

const getRoleBasedFilters = (
  ctx: any,
  filters: any,
  dashboardContext?: string
) => {
  const baseFilters = { ...filters };

  // Super admins can see all tickets
  if (ctx.user.platformRoles === "SUPERADMIN") {
    return baseFilters;
  }

  // Regular users can only see their own tickets from their dashboard context
  const userFilters = {
    ...baseFilters,
    createdByUserId: ctx.user.id, // Use the correct field for filtering user's tickets
  };

  // Add dashboard context isolation
  if (dashboardContext) {
    userFilters.dashboardContext = dashboardContext;
  }

  return userFilters;
};

export const ticketsRouter = router({
  /**
   * Create a new support ticket
   */
  create: protectedProcedure
    .input(createTicketSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Generate unique ticket number
        const ticketCount = await ctx.prisma.ticket.count();
        const ticketNumber = `TKT-${String(ticketCount + 1).padStart(6, "0")}`;

        const ticket = await ctx.prisma.ticket.create({
          data: {
            ticketNumber,
            subject: input.subject,
            description: input.description,
            priority: input.priority,
            category: input.category,
            tags: input.tags,
            originatingRole: input.originatingRole,
            dashboardContext: input.dashboardContext,
            status: TicketStatus.OPEN,
            createdByUserId: ctx.user.id, // Always set the user who created it
          },
          include: {
            createdByUser: true, // Include the user who created it
            User: true, // Include the user relation
            messages: {
              include: {
                sender: true,
                attachments: true,
              },
              orderBy: { createdAt: "asc" },
            },
          },
        });

        // Create initial system message with description
        await ctx.prisma.message.create({
          data: {
            ticketId: ticket.id,
            senderId: ctx.user.id,
            content: input.description,
            messageType: "SYSTEM",
            attachments: input.attachments ? {
              create: input.attachments,
            } : undefined,
          },
        });

        // Update ticket's last message timestamp
        await ctx.prisma.ticket.update({
          where: { id: ticket.id },
          data: {
            lastMessageAt: new Date(),
          },
        });

        // Create initial participant record
        await ctx.prisma.ticketParticipant.create({
          data: {
            ticketId: ticket.id,
            userId: ctx.user.id,
            role: input.originatingRole === GymRole.MEMBER ? "MEMBER" : 
                  input.originatingRole === GymRole.STAFF ? "STAFF" : "ADMIN",
          },
        });

        // Fetch the complete ticket with messages
        const completeTicket = await ctx.prisma.ticket.findUnique({
          where: { id: ticket.id },
          include: {
            createdByUser: true,
            User: true,
            messages: {
              include: {
                sender: true,
                attachments: true,
              },
              orderBy: { createdAt: "asc" },
            },
          },
        });

        return {
          success: true,
          data: completeTicket,
        };
      } catch (error) {
        console.error("Error creating ticket:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create ticket",
        });
      }
    }),

  /**
   * Get tickets with role-based filtering
   */
  list: protectedProcedure
    .input(ticketFiltersSchema)
    .query(async ({ ctx, input }) => {
      try {
        const { page, limit, search, ...filters } = input;
        const skip = (page - 1) * limit;

        // Apply role-based access control
        const roleBasedFilters = getRoleBasedFilters(ctx, filters, input.dashboardContext);

        // Build where clause
        const where: any = {
          deletedAt: null,
          ...roleBasedFilters,
        };

        // Add search functionality
        if (search) {
          where.OR = [
            { subject: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { ticketNumber: { contains: search, mode: "insensitive" } },
          ];
        }

        const [tickets, total] = await Promise.all([
          ctx.prisma.ticket.findMany({
            where,
            include: {
              createdByUser: true,
              messages: {
                take: 1,
                orderBy: { createdAt: "desc" },
                include: { sender: true },
              },
              _count: {
                select: {
                  messages: true,
                },
              },
            },
            orderBy: [{ createdAt: "desc" }],
            skip,
            take: limit,
          }),
          ctx.prisma.ticket.count({ where }),
        ]);

        return {
          success: true,
          data: {
            tickets,
            pagination: {
              page,
              limit,
              total,
              pages: Math.ceil(total / limit),
            },
          },
        };
      } catch (error) {
        console.error("Error listing tickets:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to list tickets",
        });
      }
    }),

  /**
   * Get a single ticket by ID
   */
  getById: protectedProcedure
    .input(z.object({ ticketId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const { ticket, permissions } = await checkTicketAccess(
          ctx,
          input.ticketId
        );

        const fullTicket = await ctx.prisma.ticket.findUnique({
          where: { id: input.ticketId },
          include: {
            createdByUser: true,
            messages: {
              include: {
                sender: true,
                attachments: true,
              },
              orderBy: { createdAt: "asc" },
            },
          },
        });

        // TODO: Update last seen for current user when TicketParticipant model is available

        return {
          success: true,
          data: fullTicket,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error getting ticket:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get ticket",
        });
      }
    }),

  /**
   * Update a ticket
   */
  update: protectedProcedure
    .input(updateTicketSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const { ticketId, ...updateData } = input;

        // Check access permissions
        const { permissions } = await checkTicketAccess(ctx, ticketId);

        // Remove assignment-related logic as we no longer use assignments

        const ticket = await ctx.prisma.ticket.update({
          where: { id: ticketId },
          data: {
            ...updateData,
            updatedAt: new Date(),
          },
          include: {
            createdByUser: true,
          },
        });

        // No assignment logic needed - all super admins can participate

        return {
          success: true,
          data: ticket,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error updating ticket:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update ticket",
        });
      }
    }),

  /**
   * Delete a ticket (soft delete)
   */
  delete: protectedProcedure
    .input(z.object({ ticketId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Check access permissions - only super admins or ticket creators can delete
        const { permissions } = await checkTicketAccess(ctx, input.ticketId);

        await ctx.prisma.ticket.update({
          where: { id: input.ticketId },
          data: {
            deletedAt: new Date(),
            deletedByUserId: ctx.user.id,
          },
        });

        return {
          success: true,
          data: { deleted: true },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error deleting ticket:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to delete ticket",
        });
      }
    }),

  /**
   * Get ticket statistics
   */
  getStats: protectedProcedure
    .input(
      z.object({
        originatingRole: z.nativeEnum(GymRole).optional(),
        dashboardContext: z.string().optional(),
        dateRange: z
          .object({
            start: z.date(),
            end: z.date(),
          })
          .optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        // Apply role-based filters
        const baseWhere = getRoleBasedFilters(ctx, {
          deletedAt: null,
          ...input,
          ...(input.dateRange && {
            createdAt: {
              gte: input.dateRange.start,
              lte: input.dateRange.end,
            },
          }),
        }, input.dashboardContext);

        const [
          totalTickets,
          openTickets,
          pendingTickets,
          resolvedTickets,
          closedTickets,
          avgResponseTime,
          avgResolutionTime,
        ] = await Promise.all([
          ctx.prisma.ticket.count({ where: baseWhere }),
          ctx.prisma.ticket.count({
            where: { ...baseWhere, status: TicketStatus.OPEN },
          }),
          ctx.prisma.ticket.count({
            where: { ...baseWhere, status: TicketStatus.PENDING },
          }),
          ctx.prisma.ticket.count({
            where: { ...baseWhere, status: TicketStatus.RESOLVED },
          }),
          ctx.prisma.ticket.count({
            where: { ...baseWhere, status: TicketStatus.CLOSED },
          }),
          ctx.prisma.ticket.aggregate({
            where: { ...baseWhere, responseTime: { not: null } },
            _avg: { responseTime: true },
          }),
          ctx.prisma.ticket.aggregate({
            where: { ...baseWhere, resolutionTime: { not: null } },
            _avg: { resolutionTime: true },
          }),
        ]);

        return {
          success: true,
          data: {
            total: totalTickets,
            byStatus: {
              open: openTickets,
              pending: pendingTickets,
              resolved: resolvedTickets,
              closed: closedTickets,
            },
            averageResponseTime: avgResponseTime._avg.responseTime || 0,
            averageResolutionTime: avgResolutionTime._avg.resolutionTime || 0,
          },
        };
      } catch (error) {
        console.error("Error getting ticket stats:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get ticket statistics",
        });
      }
    }),
});

export { TicketStatus };
