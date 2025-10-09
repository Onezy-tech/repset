import { z } from "zod";
import { router, protectedProcedure } from "@/server/api/trpc";
import { prisma as db } from "@/db";
import { TRPCError } from "@trpc/server";
import { SimpleSupportStatus, SimpleSupportPriority, SimpleSupportMessageType } from "@/types/simple-support";

// =============================================================================
// SIMPLE SUPPORT TICKETS API
// =============================================================================
// Basic CRUD operations for tickets with proper role-based access control

const createTicketSchema = z.object({
  subject: z.string().min(1).max(200),
  description: z.string().min(1),
  priority: z.nativeEnum(SimpleSupportPriority),
  gymId: z.string().optional(),
});

const updateTicketStatusSchema = z.object({
  ticketId: z.string(),
  status: z.nativeEnum(SimpleSupportStatus),
});

const sendMessageSchema = z.object({
  ticketId: z.string(),
  content: z.string().min(1).max(2000),
});

export const simpleTicketsRouter = router({
  
  // =============================================================================
  // CREATE TICKET - Any authenticated user can create tickets
  // =============================================================================
  create: protectedProcedure
    .input(createTicketSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Generate ticket number (simple sequential format)
        const ticketCount = await db.supportTicket.count();
        const ticketNumber = `SUP-${String(ticketCount + 1).padStart(4, '0')}`;

        const ticket = await db.supportTicket.create({
          data: {
            ticketNumber,
            subject: input.subject,
            description: input.description,
            priority: input.priority,
            status: SimpleSupportStatus.OPEN,
            createdByUserId: ctx.user.id,
            gymId: input.gymId,
          },
          include: {
            createdByUser: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
            gym: {
              select: {
                id: true,
                name: true,
              },
            },
            messages: {
              include: {
                sender: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    imageUrl: true,
                    platformRoles: true,
                  },
                },
              },
              orderBy: {
                createdAt: "asc",
              },
            },
          },
        });

        // Create system message for ticket creation
        await db.supportMessage.create({
          data: {
            ticketId: ticket.id,
            content: `Ticket created by ${ticket.createdByUser?.name || ticket.createdByUser?.email}`,
            senderId: ctx.user.id,
            messageType: SimpleSupportMessageType.SYSTEM,
          },
        });

        return { 
          success: true, 
          ticket: {
            ...ticket,
            messageCount: 1,
            lastMessageAt: ticket.createdAt.toISOString(),
          }
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error creating ticket:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create support ticket",
        });
      }
    }),

  // =============================================================================
  // GET USER'S TICKETS - Users can only see their own tickets
  // =============================================================================
  getUserTickets: protectedProcedure
    .input(z.object({
      status: z.nativeEnum(SimpleSupportStatus).optional(),
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ ctx, input }) => {
      try {
        const where = {
          createdByUserId: ctx.user.id,
          ...(input.status && { status: input.status }),
        };

        const [tickets, total] = await Promise.all([
          db.supportTicket.findMany({
            where,
            include: {
              createdByUser: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  imageUrl: true,
                },
              },
              gym: {
                select: {
                  id: true,
                  name: true,
                },
              },
              _count: {
                select: {
                  messages: true,
                },
              },
            },
            orderBy: {
              createdAt: "desc",
            },
            take: input.limit,
            skip: input.offset,
          }),
          db.supportTicket.count({ where }),
        ]);

        // Get last message timestamp for each ticket
        const ticketsWithLastMessage = await Promise.all(
          tickets.map(async (ticket) => {
            const lastMessage = await db.supportMessage.findFirst({
              where: { ticketId: ticket.id },
              orderBy: { createdAt: "desc" },
              select: { createdAt: true },
            });

            return {
              ...ticket,
              createdAt: ticket.createdAt.toISOString(),
              updatedAt: ticket.updatedAt.toISOString(),
              messageCount: ticket._count.messages,
              lastMessageAt: lastMessage?.createdAt.toISOString(),
            };
          })
        );

        return {
          tickets: ticketsWithLastMessage,
          total,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching user tickets:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch tickets",
        });
      }
    }),

  // =============================================================================
  // GET ALL TICKETS - Only super admins can see all tickets
  // =============================================================================
  getAllTickets: protectedProcedure
    .input(z.object({
      status: z.nativeEnum(SimpleSupportStatus).optional(),
      priority: z.nativeEnum(SimpleSupportPriority).optional(),
      gymId: z.string().optional(),
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ ctx, input }) => {
      // Check if user is super admin
      if (ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only super admins can view all tickets",
        });
      }

      try {
        const where = {
          ...(input.status && { status: input.status }),
          ...(input.priority && { priority: input.priority }),
          ...(input.gymId && { gymId: input.gymId }),
        };

        const [tickets, total] = await Promise.all([
          db.supportTicket.findMany({
            where,
            include: {
              createdByUser: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  imageUrl: true,
                },
              },
              gym: {
                select: {
                  id: true,
                  name: true,
                },
              },
              _count: {
                select: {
                  messages: true,
                },
              },
            },
            orderBy: {
              createdAt: "desc",
            },
            take: input.limit,
            skip: input.offset,
          }),
          db.supportTicket.count({ where }),
        ]);

        // Get last message timestamp for each ticket
        const ticketsWithLastMessage = await Promise.all(
          tickets.map(async (ticket) => {
            const lastMessage = await db.supportMessage.findFirst({
              where: { ticketId: ticket.id },
              orderBy: { createdAt: "desc" },
              select: { createdAt: true },
            });

            return {
              ...ticket,
              createdAt: ticket.createdAt.toISOString(),
              updatedAt: ticket.updatedAt.toISOString(),
              messageCount: ticket._count.messages,
              lastMessageAt: lastMessage?.createdAt.toISOString(),
            };
          })
        );

        return {
          tickets: ticketsWithLastMessage,
          total,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching all tickets:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch tickets",
        });
      }
    }),

  // =============================================================================
  // GET TICKET BY ID - Users can see own tickets, super admins can see any ticket
  // =============================================================================
  getById: protectedProcedure
    .input(z.object({ ticketId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const ticket = await db.supportTicket.findUnique({
          where: { id: input.ticketId },
          include: {
            createdByUser: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
            gym: {
              select: {
                id: true,
                name: true,
              },
            },
            messages: {
              include: {
                sender: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    imageUrl: true,
                    platformRoles: true,
                  },
                },
              },
              orderBy: {
                createdAt: "asc",
              },
            },
          },
        });

        if (!ticket) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Ticket not found",
          });
        }

        // Check access permissions
        const isTicketOwner = ticket.createdByUserId === ctx.user.id;
        const isSuperAdmin = ctx.user.platformRoles === "SUPERADMIN";

        if (!isTicketOwner && !isSuperAdmin) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You don't have access to this ticket",
          });
        }

        return {
          ticket: {
            ...ticket,
            createdAt: ticket.createdAt.toISOString(),
            updatedAt: ticket.updatedAt.toISOString(),
            messages: ticket.messages.map(message => ({
              ...message,
              createdAt: message.createdAt.toISOString(),
              sender: message.sender ? {
                ...message.sender,
                role: message.sender.platformRoles,
              } : undefined,
            })),
            messageCount: ticket.messages.length,
            lastMessageAt: ticket.messages[ticket.messages.length - 1]?.createdAt.toISOString(),
          },
          currentUserId: ctx.user.id, // Add the current user's database ID
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching ticket:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch ticket",
        });
      }
    }),

  // =============================================================================
  // UPDATE TICKET STATUS - Only super admins can update status
  // =============================================================================
  updateStatus: protectedProcedure
    .input(updateTicketStatusSchema)
    .mutation(async ({ ctx, input }) => {
      // Only super admins can update ticket status
      if (ctx.user.platformRoles !== "SUPERADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only support admins can update ticket status",
        });
      }

      try {
        const ticket = await db.supportTicket.findUnique({
          where: { id: input.ticketId },
          select: { id: true, status: true, ticketNumber: true },
        });

        if (!ticket) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Ticket not found",
          });
        }

        // Update ticket status
        const updatedTicket = await db.supportTicket.update({
          where: { id: input.ticketId },
          data: { status: input.status },
        });

        // Create system message for status change
        if (ticket.status !== input.status) {
          await db.supportMessage.create({
            data: {
              ticketId: input.ticketId,
              content: `Ticket status changed from ${ticket.status} to ${input.status}`,
              senderId: ctx.user.id,
              messageType: SimpleSupportMessageType.SYSTEM,
            },
          });
        }

        return { 
          success: true, 
          ticket: updatedTicket 
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error updating ticket status:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update ticket status",
        });
      }
    }),

});
