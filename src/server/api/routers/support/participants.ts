import { z } from "zod";
import { router, protectedProcedure } from "@/server/api/trpc";
import { TRPCError } from "@trpc/server";
import { ParticipantRole } from "@prisma/client";
import { determineUserParticipantRole } from "@/lib/support/utils";

// Input validation schemas
const addParticipantSchema = z.object({
  ticketId: z.string(),
  userId: z.string(),
  role: z.nativeEnum(ParticipantRole).optional(),
});

const updateParticipantSchema = z.object({
  ticketId: z.string(),
  userId: z.string(),
  lastSeenAt: z.date().optional(),
});

const getParticipantsSchema = z.object({
  ticketId: z.string(),
  includeInactive: z.boolean().default(false),
});

// Helper function to check ticket access
const checkTicketAccess = async (ctx: any, ticketId: string) => {
  const ticket = await ctx.prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      createdByUser: true,
      participants: {
        where: { userId: ctx.user.id },
      },
    },
  });

  if (!ticket) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Ticket not found",
    });
  }

  const user = ctx.user;
  const isSuperAdmin = user.platformRoles === "SUPERADMIN";
  const isTicketCreator = ticket.createdByUserId === user.id;
  const isParticipant = ticket.participants.length > 0;

  if (!isSuperAdmin && !isTicketCreator && !isParticipant) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You don't have access to this ticket",
    });
  }

  return ticket;
};

export const participantsRouter = router({
  /**
   * Get all participants for a ticket
   */
  list: protectedProcedure
    .input(getParticipantsSchema)
    .query(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        const participants = await ctx.prisma.ticketParticipant.findMany({
          where: {
            ticketId: input.ticketId,
            ...(input.includeInactive ? {} : { leftAt: null }),
          },
          select: {
            id: true,
            ticketId: true,
            userId: true,
            role: true,
            joinedAt: true,
            lastSeenAt: true,
            leftAt: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
          },
          orderBy: { joinedAt: "asc" },
        });

        // Add online status and activity info
        const participantsWithStatus = await Promise.all(
          participants.map(async (participant) => {
            // Check if user is currently online (simplified - in real app you'd use Redis/WebSocket)
            const recentActivity = await ctx.prisma.ticketParticipant.findFirst({
              where: {
                userId: participant.userId,
                lastSeenAt: {
                  gte: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
                },
              },
            });

            return {
              ...participant,
              isOnline: !!recentActivity,
              isActive: participant.leftAt === null,
            };
          })
        );

        return {
          success: true,
          data: participantsWithStatus,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error listing participants:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to list participants",
        });
      }
    }),

  /**
   * Add a participant to a ticket (Super admin only)
   */
  add: protectedProcedure
    .input(addParticipantSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Only super admins can manually add participants
        if (ctx.user.platformRoles !== "SUPERADMIN") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Only super admins can add participants",
          });
        }

        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        // Determine participant role if not provided
        const participantRole = input.role || 
          await determineUserParticipantRole(input.userId, ctx.prisma);

        // Check if user is already a participant
        const existingParticipant = await ctx.prisma.ticketParticipant.findUnique({
          where: {
            ticketId_userId: {
              ticketId: input.ticketId,
              userId: input.userId,
            },
          },
        });

        if (existingParticipant) {
          // If they left before, re-add them
          if (existingParticipant.leftAt) {
            const participant = await ctx.prisma.ticketParticipant.update({
              where: {
                ticketId_userId: {
                  ticketId: input.ticketId,
                  userId: input.userId,
                },
              },
              data: {
                leftAt: null,
                role: participantRole,
                joinedAt: new Date(),
              },
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    imageUrl: true,
                  },
                },
              },
            });

            return {
              success: true,
              data: participant,
            };
          } else {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "User is already a participant",
            });
          }
        }

        // Add new participant
        const participant = await ctx.prisma.ticketParticipant.create({
          data: {
            ticketId: input.ticketId,
            userId: input.userId,
            role: participantRole,
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
          },
        });

        return {
          success: true,
          data: participant,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error adding participant:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to add participant",
        });
      }
    }),

  /**
   * Remove a participant from a ticket (Super admin only)
   */
  remove: protectedProcedure
    .input(z.object({ ticketId: z.string(), userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Only super admins can remove participants
        if (ctx.user.platformRoles !== "SUPERADMIN") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Only super admins can remove participants",
          });
        }

        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        // Can't remove the ticket creator
        const ticket = await ctx.prisma.ticket.findUnique({
          where: { id: input.ticketId },
        });

        if (ticket?.createdByUserId === input.userId) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Cannot remove ticket creator",
          });
        }

        // Mark participant as left
        await ctx.prisma.ticketParticipant.update({
          where: {
            ticketId_userId: {
              ticketId: input.ticketId,
              userId: input.userId,
            },
          },
          data: {
            leftAt: new Date(),
          },
        });

        return {
          success: true,
          data: { removed: true },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error removing participant:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to remove participant",
        });
      }
    }),

  /**
   * Update participant's last seen timestamp
   */
  updateLastSeen: protectedProcedure
    .input(updateParticipantSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        // Users can only update their own last seen
        if (input.userId !== ctx.user.id && ctx.user.platformRoles !== "SUPERADMIN") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Can only update your own activity",
          });
        }

        const participant = await ctx.prisma.ticketParticipant.upsert({
          where: {
            ticketId_userId: {
              ticketId: input.ticketId,
              userId: input.userId,
            },
          },
          create: {
            ticketId: input.ticketId,
            userId: input.userId,
            role: await determineUserParticipantRole(input.userId, ctx.prisma),
            lastSeenAt: input.lastSeenAt || new Date(),
          },
          update: {
            lastSeenAt: input.lastSeenAt || new Date(),
          },
        });

        return {
          success: true,
          data: participant,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error updating last seen:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update last seen",
        });
      }
    }),

  /**
   * Get participant statistics for a ticket
   */
  getStats: protectedProcedure
    .input(z.object({ ticketId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        const [
          totalParticipants,
          activeParticipants,
          participantsByRole,
          recentActivity,
        ] = await Promise.all([
          // Total participants (including those who left)
          ctx.prisma.ticketParticipant.count({
            where: { ticketId: input.ticketId },
          }),

          // Active participants
          ctx.prisma.ticketParticipant.count({
            where: {
              ticketId: input.ticketId,
              leftAt: null,
            },
          }),

          // Participants by role
          ctx.prisma.ticketParticipant.groupBy({
            by: ["role"],
            where: {
              ticketId: input.ticketId,
              leftAt: null,
            },
            _count: {
              id: true,
            },
          }),

          // Recent activity (last 24 hours)
          ctx.prisma.ticketParticipant.count({
            where: {
              ticketId: input.ticketId,
              lastSeenAt: {
                gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
              },
            },
          }),
        ]);

        return {
          success: true,
          data: {
            totalParticipants,
            activeParticipants,
            participantsByRole: participantsByRole.reduce((acc, item) => {
              acc[item.role] = item._count.id;
              return acc;
            }, {} as Record<string, number>),
            recentActivity,
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error getting participant stats:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get participant statistics",
        });
      }
    }),

  /**
   * Get user's participation status across tickets
   */
  getUserParticipation: protectedProcedure
    .input(z.object({ 
      userId: z.string().optional(),
      includeLeft: z.boolean().default(false),
    }))
    .query(async ({ ctx, input }) => {
      try {
        const userId = input.userId || ctx.user.id;

        // Users can only see their own participation unless they're super admin
        if (userId !== ctx.user.id && ctx.user.platformRoles !== "SUPERADMIN") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Can only view your own participation",
          });
        }

        const participations = await ctx.prisma.ticketParticipant.findMany({
          where: {
            userId,
            ...(input.includeLeft ? {} : { leftAt: null }),
          },
          include: {
            ticket: {
              select: {
                id: true,
                ticketNumber: true,
                subject: true,
                status: true,
                priority: true,
                createdAt: true,
                lastMessageAt: true,
              },
            },
          },
          orderBy: { joinedAt: "desc" },
        });

        return {
          success: true,
          data: participations,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error getting user participation:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get user participation",
        });
      }
    }),
});