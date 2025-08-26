import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { TRPCError } from "@trpc/server";
import {
  TicketStatus,
  TicketPriority,
  GymRole,
  ParticipantRole,
} from "@/types/support";

// Input validation schemas
const superAdminFiltersSchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  category: z.string().optional(),
  originatingRole: z.nativeEnum(GymRole).optional(),
  dashboardContext: z.string().optional(),
  assignedToSuperAdminUserId: z.string().optional(),
  createdByAdminProfileId: z.string().optional(),
  search: z.string().optional(),
  dateRange: z
    .object({
      start: z.date(),
      end: z.date(),
    })
    .optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
});

const assignTicketSchema = z.object({
  ticketId: z.string(),
  assignedToSuperAdminUserId: z.string(),
});

const addInternalNoteSchema = z.object({
  ticketId: z.string(),
  content: z.string().min(1, "Note content is required"),
});

const bulkUpdateSchema = z.object({
  ticketIds: z.array(z.string()).min(1, "At least one ticket ID is required"),
  updates: z.object({
    status: z.nativeEnum(TicketStatus).optional(),
    priority: z.nativeEnum(TicketPriority).optional(),
    assignedToSuperAdminUserId: z.string().optional(),
    category: z.string().optional(),
    tags: z.array(z.string()).optional(),
  }),
});

// Middleware to ensure super admin access
const requireSuperAdmin = (ctx: any) => {
  if (ctx.user.platformRoles !== "SUPERADMIN") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Super admin access required",
    });
  }
};

export const superAdminRouter = createTRPCRouter({
  /**
   * Get comprehensive ticket dashboard with multi-role filtering
   */
  getDashboard: protectedProcedure
    .input(superAdminFiltersSchema)
    .query(async ({ ctx, input }) => {
      requireSuperAdmin(ctx);

      try {
        const { page, limit, search, dateRange, ...filters } = input;
        const skip = (page - 1) * limit;

        // Build where clause
        const where: any = {
          deletedAt: null,
          ...filters,
        };

        // Add date range filter
        if (dateRange) {
          where.createdAt = {
            gte: dateRange.start,
            lte: dateRange.end,
          };
        }

        // Add search functionality
        if (search) {
          where.OR = [
            { subject: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { ticketNumber: { contains: search, mode: "insensitive" } },
            { category: { contains: search, mode: "insensitive" } },
          ];
        }

        const [tickets, total] = await Promise.all([
          ctx.prisma.ticket.findMany({
            where,
            include: {
              createdByAdminProfile: {
                include: { user: true },
              },
              assignedToSuperAdminUser: true,
              assignedByUser: true,
              messages: {
                take: 1,
                orderBy: { createdAt: "desc" },
                include: { sender: true },
              },
              internalNotes: {
                take: 3,
                orderBy: { createdAt: "desc" },
                include: { author: true },
              },
              participants: {
                include: { user: true },
              },
              _count: {
                select: {
                  messages: true,
                  internalNotes: true,
                  participants: true,
                },
              },
            },
            orderBy: [
              { priority: "desc" },
              { lastMessageAt: "desc" },
              { createdAt: "desc" },
            ],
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
        console.error("Error getting super admin dashboard:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get dashboard data",
        });
      }
    }),

  /**
   * Get comprehensive analytics and reporting
   */
  getAnalytics: protectedProcedure
    .input(
      z.object({
        dateRange: z
          .object({
            start: z.date(),
            end: z.date(),
          })
          .optional(),
        groupBy: z.enum(["day", "week", "month"]).default("day"),
      })
    )
    .query(async ({ ctx, input }) => {
      requireSuperAdmin(ctx);

      try {
        const { dateRange, groupBy } = input;
        const where: any = { deletedAt: null };

        if (dateRange) {
          where.createdAt = {
            gte: dateRange.start,
            lte: dateRange.end,
          };
        }

        // Get overall statistics
        const [
          totalTickets,
          ticketsByStatus,
          ticketsByPriority,
          ticketsByRole,
          ticketsByCategory,
          avgResponseTime,
          avgResolutionTime,
          satisfactionStats,
        ] = await Promise.all([
          // Total tickets
          ctx.prisma.ticket.count({ where }),

          // Tickets by status
          ctx.prisma.ticket.groupBy({
            by: ["status"],
            where,
            _count: { id: true },
          }),

          // Tickets by priority
          ctx.prisma.ticket.groupBy({
            by: ["priority"],
            where,
            _count: { id: true },
          }),

          // Tickets by originating role
          ctx.prisma.ticket.groupBy({
            by: ["originatingRole"],
            where,
            _count: { id: true },
          }),

          // Tickets by category
          ctx.prisma.ticket.groupBy({
            by: ["category"],
            where: { ...where, category: { not: null } },
            _count: { id: true },
          }),

          // Average response time
          ctx.prisma.ticket.aggregate({
            where: { ...where, responseTime: { not: null } },
            _avg: { responseTime: true },
          }),

          // Average resolution time
          ctx.prisma.ticket.aggregate({
            where: { ...where, resolutionTime: { not: null } },
            _avg: { resolutionTime: true },
          }),

          // Satisfaction statistics
          ctx.prisma.ticket.aggregate({
            where: { ...where, satisfactionScore: { not: null } },
            _avg: { satisfactionScore: true },
            _count: { satisfactionScore: true },
          }),
        ]);

        // Get time-series data for charts
        const timeSeriesData = await ctx.prisma.$queryRaw`
          SELECT 
            DATE_TRUNC(${groupBy}, "createdAt") as period,
            COUNT(*) as count,
            "status",
            "priority",
            "originatingRole"
          FROM "Ticket"
          WHERE "deletedAt" IS NULL
            ${
              dateRange
                ? `AND "createdAt" >= ${dateRange.start} AND "createdAt" <= ${dateRange.end}`
                : ""
            }
          GROUP BY period, "status", "priority", "originatingRole"
          ORDER BY period ASC
        `;

        return {
          success: true,
          data: {
            overview: {
              totalTickets,
              averageResponseTime: avgResponseTime._avg.responseTime || 0,
              averageResolutionTime: avgResolutionTime._avg.resolutionTime || 0,
              averageSatisfactionScore:
                satisfactionStats._avg.satisfactionScore || 0,
              totalSatisfactionResponses:
                satisfactionStats._count.satisfactionScore || 0,
            },
            distribution: {
              byStatus: ticketsByStatus.reduce((acc, item) => {
                acc[item.status] = item._count.id;
                return acc;
              }, {} as Record<string, number>),
              byPriority: ticketsByPriority.reduce((acc, item) => {
                acc[item.priority] = item._count.id;
                return acc;
              }, {} as Record<string, number>),
              byRole: ticketsByRole.reduce((acc, item) => {
                acc[item.originatingRole] = item._count.id;
                return acc;
              }, {} as Record<string, number>),
              byCategory: ticketsByCategory.reduce((acc, item) => {
                if (item.category) {
                  acc[item.category] = item._count.id;
                }
                return acc;
              }, {} as Record<string, number>),
            },
            timeSeries: timeSeriesData,
          },
        };
      } catch (error) {
        console.error("Error getting analytics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get analytics data",
        });
      }
    }),

  /**
   * Assign ticket to super admin
   */
  assignTicket: protectedProcedure
    .input(assignTicketSchema)
    .mutation(async ({ ctx, input }) => {
      requireSuperAdmin(ctx);

      try {
        const { ticketId, assignedToSuperAdminUserId } = input;

        // Verify the assignee is a super admin
        const assignee = await ctx.prisma.user.findUnique({
          where: { id: assignedToSuperAdminUserId },
        });

        if (!assignee || assignee.platformRoles !== "SUPERADMIN") {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Can only assign tickets to super admins",
          });
        }

        const ticket = await ctx.prisma.ticket.update({
          where: { id: ticketId },
          data: {
            assignedToSuperAdminUserId,
            assignedByUserId: ctx.user.id,
            assignedAt: new Date(),
            updatedAt: new Date(),
          },
          include: {
            createdByAdminProfile: {
              include: { user: true },
            },
            assignedToSuperAdminUser: true,
            assignedByUser: true,
          },
        });

        // Add assignee as participant
        await ctx.prisma.ticketParticipant.upsert({
          where: {
            ticketId_userId: {
              ticketId,
              userId: assignedToSuperAdminUserId,
            },
          },
          create: {
            ticketId,
            userId: assignedToSuperAdminUserId,
            role: ParticipantRole.ASSIGNEE,
          },
          update: {
            role: ParticipantRole.ASSIGNEE,
          },
        });

        return {
          success: true,
          data: ticket,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error assigning ticket:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to assign ticket",
        });
      }
    }),

  /**
   * Add internal note to ticket
   */
  addInternalNote: protectedProcedure
    .input(addInternalNoteSchema)
    .mutation(async ({ ctx, input }) => {
      requireSuperAdmin(ctx);

      try {
        const note = await ctx.prisma.ticketNote.create({
          data: {
            ticketId: input.ticketId,
            authorId: ctx.user.id,
            content: input.content,
          },
          include: {
            author: true,
          },
        });

        return {
          success: true,
          data: note,
        };
      } catch (error) {
        console.error("Error adding internal note:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to add internal note",
        });
      }
    }),

  /**
   * Get internal notes for a ticket
   */
  getInternalNotes: protectedProcedure
    .input(z.object({ ticketId: z.string() }))
    .query(async ({ ctx, input }) => {
      requireSuperAdmin(ctx);

      try {
        const notes = await ctx.prisma.ticketNote.findMany({
          where: { ticketId: input.ticketId },
          include: { author: true },
          orderBy: { createdAt: "desc" },
        });

        return {
          success: true,
          data: notes,
        };
      } catch (error) {
        console.error("Error getting internal notes:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get internal notes",
        });
      }
    }),

  /**
   * Bulk update tickets
   */
  bulkUpdate: protectedProcedure
    .input(bulkUpdateSchema)
    .mutation(async ({ ctx, input }) => {
      requireSuperAdmin(ctx);

      try {
        const { ticketIds, updates } = input;

        const updatedTickets = await ctx.prisma.ticket.updateMany({
          where: {
            id: { in: ticketIds },
            deletedAt: null,
          },
          data: {
            ...updates,
            ...(updates.assignedToSuperAdminUserId && {
              assignedByUserId: ctx.user.id,
              assignedAt: new Date(),
            }),
            updatedAt: new Date(),
          },
        });

        // If assigning tickets, add assignee as participant for each ticket
        if (updates.assignedToSuperAdminUserId) {
          await Promise.all(
            ticketIds.map((ticketId) =>
              ctx.prisma.ticketParticipant.upsert({
                where: {
                  ticketId_userId: {
                    ticketId,
                    userId: updates.assignedToSuperAdminUserId!,
                  },
                },
                create: {
                  ticketId,
                  userId: updates.assignedToSuperAdminUserId!,
                  role: ParticipantRole.ASSIGNEE,
                },
                update: {
                  role: ParticipantRole.ASSIGNEE,
                },
              })
            )
          );
        }

        return {
          success: true,
          data: { updatedCount: updatedTickets.count },
        };
      } catch (error) {
        console.error("Error bulk updating tickets:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to bulk update tickets",
        });
      }
    }),

  /**
   * Get super admin performance metrics
   */
  getPerformanceMetrics: protectedProcedure
    .input(
      z.object({
        superAdminUserId: z.string().optional(),
        dateRange: z
          .object({
            start: z.date(),
            end: z.date(),
          })
          .optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      requireSuperAdmin(ctx);

      try {
        const { superAdminUserId, dateRange } = input;
        const where: any = { deletedAt: null };

        if (superAdminUserId) {
          where.assignedToSuperAdminUserId = superAdminUserId;
        }

        if (dateRange) {
          where.createdAt = {
            gte: dateRange.start,
            lte: dateRange.end,
          };
        }

        const [
          assignedTickets,
          resolvedTickets,
          avgResponseTime,
          avgResolutionTime,
          satisfactionStats,
        ] = await Promise.all([
          ctx.prisma.ticket.count({
            where: { ...where, assignedToSuperAdminUserId: { not: null } },
          }),
          ctx.prisma.ticket.count({
            where: { ...where, status: TicketStatus.RESOLVED },
          }),
          ctx.prisma.ticket.aggregate({
            where: { ...where, responseTime: { not: null } },
            _avg: { responseTime: true },
          }),
          ctx.prisma.ticket.aggregate({
            where: { ...where, resolutionTime: { not: null } },
            _avg: { resolutionTime: true },
          }),
          ctx.prisma.ticket.aggregate({
            where: { ...where, satisfactionScore: { not: null } },
            _avg: { satisfactionScore: true },
            _count: { satisfactionScore: true },
          }),
        ]);

        // Get individual super admin performance if not filtered by specific admin
        interface AdminPerformance {
          assignedToSuperAdminUserId: string | null;
          _count: { id: number };
          _avg: {
            responseTime: number | null;
            resolutionTime: number | null;
            satisfactionScore: number | null;
          };
          admin?: {
            id: string;
            name: string | null;
            email: string;
          };
        }

        let adminPerformance: AdminPerformance[] = [];
        if (!superAdminUserId) {
          const rawAdminPerformance = await ctx.prisma.ticket.groupBy({
            by: ["assignedToSuperAdminUserId"],
            where: { ...where, assignedToSuperAdminUserId: { not: null } },
            _count: { id: true },
            _avg: {
              responseTime: true,
              resolutionTime: true,
              satisfactionScore: true,
            },
          });

          // Get admin details
          const adminIds = rawAdminPerformance
            .map((p) => p.assignedToSuperAdminUserId)
            .filter((id): id is string => id !== null);

          const admins = await ctx.prisma.user.findMany({
            where: { id: { in: adminIds } },
            select: { id: true, name: true, email: true },
          });

          adminPerformance = rawAdminPerformance.map((perf) => ({
            ...perf,
            admin: admins.find(
              (admin) => admin.id === perf.assignedToSuperAdminUserId
            ),
          }));
        }

        return {
          success: true,
          data: {
            overview: {
              assignedTickets,
              resolvedTickets,
              resolutionRate:
                assignedTickets > 0
                  ? (resolvedTickets / assignedTickets) * 100
                  : 0,
              averageResponseTime: avgResponseTime._avg.responseTime || 0,
              averageResolutionTime: avgResolutionTime._avg.resolutionTime || 0,
              averageSatisfactionScore:
                satisfactionStats._avg.satisfactionScore || 0,
              totalSatisfactionResponses:
                satisfactionStats._count.satisfactionScore || 0,
            },
            adminPerformance,
          },
        };
      } catch (error) {
        console.error("Error getting performance metrics:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get performance metrics",
        });
      }
    }),

  /**
   * Get available super admins for assignment
   */
  getAvailableSuperAdmins: protectedProcedure.query(async ({ ctx }) => {
    requireSuperAdmin(ctx);

    try {
      const superAdmins = await ctx.prisma.user.findMany({
        where: {
          platformRoles: "SUPERADMIN",
        },
        select: {
          id: true,
          name: true,
          email: true,
          imageUrl: true,
          _count: {
            select: {
              assignedTickets: {
                where: {
                  status: { in: [TicketStatus.OPEN, TicketStatus.PENDING] },
                  deletedAt: null,
                },
              },
            },
          },
        },
        orderBy: { name: "asc" },
      });

      return {
        success: true,
        data: superAdmins,
      };
    } catch (error) {
      console.error("Error getting available super admins:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to get available super admins",
      });
    }
  }),

  /**
   * Export tickets data for reporting
   */
  exportTickets: protectedProcedure
    .input(superAdminFiltersSchema.omit({ page: true, limit: true }))
    .query(async ({ ctx, input }) => {
      requireSuperAdmin(ctx);

      try {
        const { search, dateRange, ...filters } = input;

        // Build where clause
        const where: any = {
          deletedAt: null,
          ...filters,
        };

        if (dateRange) {
          where.createdAt = {
            gte: dateRange.start,
            lte: dateRange.end,
          };
        }

        if (search) {
          where.OR = [
            { subject: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { ticketNumber: { contains: search, mode: "insensitive" } },
          ];
        }

        const tickets = await ctx.prisma.ticket.findMany({
          where,
          include: {
            createdByAdminProfile: {
              include: { user: true },
            },
            assignedToSuperAdminUser: true,
            _count: {
              select: {
                messages: true,
                internalNotes: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 1000, // Limit export to 1000 tickets
        });

        return {
          success: true,
          data: tickets,
        };
      } catch (error) {
        console.error("Error exporting tickets:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to export tickets",
        });
      }
    }),
});
