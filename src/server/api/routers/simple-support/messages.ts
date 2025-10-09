import { z } from "zod";
import { router, protectedProcedure } from "@/server/api/trpc";
import { prisma as db } from "@/db";
import { TRPCError } from "@trpc/server";
import { SimpleSupportMessageType } from "@/types/simple-support";

// =============================================================================
// SIMPLE SUPPORT MESSAGES API
// =============================================================================
// Basic operations for chat messages within tickets

const sendMessageSchema = z.object({
  ticketId: z.string(),
  content: z.string().min(1).max(2000),
});

export const simpleMessagesRouter = router({
  
  // =============================================================================
  // SEND MESSAGE - Users can message in their own tickets, admins in any ticket
  // =============================================================================
  send: protectedProcedure
    .input(sendMessageSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check if ticket exists and user has access
        const ticket = await db.supportTicket.findUnique({
          where: { id: input.ticketId },
          select: {
            id: true,
            createdByUserId: true,
            status: true,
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

        // Don't allow messages on closed tickets (except from super admins)
        if (ticket.status === "CLOSED" && !isSuperAdmin) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Cannot send messages to closed tickets",
          });
        }

        // Create the message
        const message = await db.supportMessage.create({
          data: {
            ticketId: input.ticketId,
            content: input.content,
            senderId: ctx.user.id,
            messageType: SimpleSupportMessageType.USER,
          },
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
        });

        // Update ticket's updatedAt timestamp
        await db.supportTicket.update({
          where: { id: input.ticketId },
          data: { updatedAt: new Date() },
        });

        // Notify real-time subscribers about the new message
        try {
          const { broadcastToTicket } = await import('@/lib/realtime');
          broadcastToTicket(input.ticketId, 'message-received', {
            id: message.id,
            ticketId: input.ticketId,
            content: message.content,
            senderId: message.senderId,
            senderName: message.sender?.name || message.sender?.email || 'Unknown',
            senderRole: message.sender?.platformRoles || 'USER',
            createdAt: message.createdAt.toISOString(),
            messageType: 'USER',
            sender: message.sender ? {
              ...message.sender,
              role: message.sender.platformRoles,
            } : undefined,
          });
        } catch (error) {
          // Don't fail the request if real-time notification fails
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to send real-time notification:', error);
        }

        return {
          success: true,
          message: {
            ...message,
            createdAt: message.createdAt.toISOString(),
            sender: message.sender ? {
              ...message.sender,
              role: message.sender.platformRoles,
            } : undefined,
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error sending message:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to send message",
        });
      }
    }),

  // =============================================================================
  // GET MESSAGES - Get all messages for a ticket (with access control)
  // =============================================================================
  getByTicketId: protectedProcedure
    .input(z.object({
      ticketId: z.string(),
      limit: z.number().min(1).max(100).default(50),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ ctx, input }) => {
      try {
        // Check if ticket exists and user has access
        const ticket = await db.supportTicket.findUnique({
          where: { id: input.ticketId },
          select: {
            id: true,
            createdByUserId: true,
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

        // Get messages
        const [messages, total] = await Promise.all([
          db.supportMessage.findMany({
            where: { ticketId: input.ticketId },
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
            take: input.limit,
            skip: input.offset,
          }),
          db.supportMessage.count({
            where: { ticketId: input.ticketId },
          }),
        ]);

        return {
          messages: messages.map(message => ({
            ...message,
            createdAt: message.createdAt.toISOString(),
            sender: message.sender ? {
              ...message.sender,
              role: message.sender.platformRoles,
            } : undefined,
          })),
          total,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching messages:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch messages",
        });
      }
    }),

  // =============================================================================
  // GET RECENT MESSAGES - Get latest messages across all accessible tickets
  // =============================================================================
  getRecent: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(50).default(10),
    }))
    .query(async ({ ctx, input }) => {
      try {
        const isSuperAdmin = ctx.user.platformRoles === "SUPERADMIN";

        // Build where clause based on user role
        const where = isSuperAdmin
          ? {} // Super admins can see all messages
          : {
              ticket: {
                createdByUserId: ctx.user.id, // Regular users only see messages from their tickets
              },
            };

        const messages = await db.supportMessage.findMany({
          where,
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
            ticket: {
              select: {
                id: true,
                ticketNumber: true,
                subject: true,
                status: true,
                createdByUser: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          take: input.limit,
        });

        return {
          messages: messages.map(message => ({
            ...message,
            createdAt: message.createdAt.toISOString(),
            sender: message.sender ? {
              ...message.sender,
              role: message.sender.platformRoles,
            } : undefined,
          })),
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching recent messages:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch recent messages",
        });
      }
    }),

});
