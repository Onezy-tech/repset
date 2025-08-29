import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { TRPCError } from "@trpc/server";
import { MessageType } from "@/types/support";
import { determineUserParticipantRole } from "@/lib/support/utils";

// Input validation schemas
const sendMessageSchema = z.object({
  ticketId: z.string(),
  content: z.string().min(1, "Message content is required"),
  messageType: z.nativeEnum(MessageType).default(MessageType.TEXT),
  replyToId: z.string().optional(),
  attachments: z
    .array(
      z.object({
        fileName: z.string(),
        fileUrl: z.string(),
        fileSize: z.number(),
        mimeType: z.string(),
      })
    )
    .optional(),
});

const editMessageSchema = z.object({
  messageId: z.string(),
  content: z.string().min(1, "Message content is required"),
});

const addReactionSchema = z.object({
  messageId: z.string(),
  emoji: z.string().max(10),
});

const getMessagesSchema = z.object({
  ticketId: z.string(),
  cursor: z.string().optional(), // For pagination
  limit: z.number().min(1).max(100).default(50),
  messageType: z.nativeEnum(MessageType).optional(),
  senderId: z.string().optional(), // Filter by sender
  dateRange: z
    .object({
      start: z.date(),
      end: z.date(),
    })
    .optional(),
  hasAttachments: z.boolean().optional(), // Filter messages with attachments
});

// Helper function to check ticket access with chat isolation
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

  // Super admins have full access to all tickets for support
  if (isSuperAdmin) {
    return ticket;
  }

  // Regular users can only access tickets they created from their role context
  if (isTicketCreator) {
    // Additional check: ensure user's current role matches ticket's originating role
    // This implements chat isolation by role
    const userRoles = await ctx.prisma.userRole.findMany({
      where: { userId: user.id },
      include: { gym: true },
    });

    const userAdminProfile = await ctx.prisma.user.findUnique({
      where: { id: user.id },
      include: { adminProfile: true },
    });

    // Determine user's current role context
    let userRole = "MEMBER";
    if (userAdminProfile?.adminProfile) {
      userRole = "ADMIN";
    } else if (
      userRoles.some((role: { role: string }) => role.role === "STAFF")
    ) {
      userRole = "STAFF";
    } else if (
      userRoles.some((role: { role: string }) => role.role === "ADMIN")
    ) {
      userRole = "ADMIN";
    }

    // Check if user's role matches ticket's originating role
    if (userRole === ticket.originatingRole) {
      return ticket;
    }

    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You can only access tickets from your current role context",
    });
  }

  // Participants can access if they're in the right role context
  if (isParticipant) {
    return ticket;
  }

  throw new TRPCError({
    code: "FORBIDDEN",
    message: "You don't have access to this ticket",
  });
};

// Helper function to check message access
const checkMessageAccess = async (
  ctx: any,
  messageId: string,
  action: "read" | "edit" | "delete"
) => {
  const message = await ctx.prisma.message.findUnique({
    where: { id: messageId },
    include: {
      ticket: {
        include: {
          createdByUser: true,
          participants: {
            where: { userId: ctx.user.id },
          },
        },
      },
    },
  });

  if (!message) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Message not found",
    });
  }

  const user = ctx.user;
  const isSuperAdmin = user.platformRoles === "SUPERADMIN";
  const isMessageSender = message.senderId === user.id;
  const isTicketCreator = message.ticket.createdByUserId === user.id;
  const isParticipant = message.ticket.participants.length > 0;

  // Check read access
  if (action === "read") {
    if (isSuperAdmin || isTicketCreator || isParticipant) {
      return message;
    }
  }

  // Check edit/delete access
  if (action === "edit" || action === "delete") {
    if (isSuperAdmin || isMessageSender) {
      return message;
    }
  }

  throw new TRPCError({
    code: "FORBIDDEN",
    message: `You don't have permission to ${action} this message`,
  });
};

export const messagesRouter = createTRPCRouter({
  /**
   * Send a new message in a ticket
   */
  send: protectedProcedure
    .input(sendMessageSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        // Validate reply-to message if provided
        if (input.replyToId) {
          const replyToMessage = await ctx.prisma.message.findUnique({
            where: { id: input.replyToId },
          });

          if (!replyToMessage || replyToMessage.ticketId !== input.ticketId) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Invalid reply-to message",
            });
          }
        }

        // Create the message
        const message = await ctx.prisma.message.create({
          data: {
            ticketId: input.ticketId,
            senderId: ctx.user.id,
            content: input.content,
            messageType: input.messageType,
            replyToId: input.replyToId,
            attachments: input.attachments
              ? {
                  create: input.attachments,
                }
              : undefined,
          },
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
            attachments: true,
            reactions: {
              include: { 
                user: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
            replyTo: {
              include: { 
                sender: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        });

        // Update ticket's last message timestamp
        await ctx.prisma.ticket.update({
          where: { id: input.ticketId },
          data: {
            lastMessageAt: new Date(),
            updatedAt: new Date(),
          },
        });

        // Determine participant role based on user's actual role
        const participantRole = await determineUserParticipantRole(
          ctx.user.id,
          ctx.prisma
        );

        // Ensure sender is a participant
        await ctx.prisma.ticketParticipant.upsert({
          where: {
            ticketId_userId: {
              ticketId: input.ticketId,
              userId: ctx.user.id,
            },
          },
          create: {
            ticketId: input.ticketId,
            userId: ctx.user.id,
            role: participantRole,
          },
          update: {
            lastSeenAt: new Date(),
          },
        });

        return {
          success: true,
          data: message,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error sending message:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to send message",
        });
      }
    }),

  /**
   * Get messages for a ticket with enhanced pagination and filtering
   */
  list: protectedProcedure
    .input(getMessagesSchema)
    .query(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        const {
          ticketId,
          cursor,
          limit,
          messageType,
          senderId,
          dateRange,
          hasAttachments,
        } = input;

        // Build where clause with enhanced filtering
        const where: any = {
          ticketId,
          isDeleted: false,
        };

        if (messageType) {
          where.messageType = messageType;
        }

        if (senderId) {
          where.senderId = senderId;
        }

        if (dateRange) {
          where.createdAt = {
            gte: dateRange.start,
            lte: dateRange.end,
          };
        }

        if (hasAttachments !== undefined) {
          if (hasAttachments) {
            where.attachments = {
              some: {},
            };
          } else {
            where.attachments = {
              none: {},
            };
          }
        }

        if (cursor) {
          where.createdAt = {
            ...where.createdAt,
            lt: new Date(cursor),
          };
        }

        const messages = await ctx.prisma.message.findMany({
          where,
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
            attachments: true,
            reactions: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
            replyTo: {
              include: {
                sender: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
            replies: {
              include: {
                sender: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
                attachments: true,
              },
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: { createdAt: "desc" },
          take: limit + 1, // Take one extra to determine if there are more
        });

        let nextCursor: string | undefined = undefined;
        if (messages.length > limit) {
          const nextItem = messages.pop(); // Remove the extra item
          nextCursor = nextItem!.createdAt.toISOString();
        }

        // Get participant roles for each message sender
        const messagesWithRoles = await Promise.all(
          messages.map(async (message) => {
            const participantRole = await determineUserParticipantRole(
              message.senderId,
              ctx.prisma
            );
            return {
              ...message,
              participantRole,
            };
          })
        );

        return {
          success: true,
          data: {
            messages: messagesWithRoles.reverse(), // Reverse to show oldest first
            nextCursor,
            hasMore: !!nextCursor,
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error listing messages:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to list messages",
        });
      }
    }),

  /**
   * Edit a message
   */
  edit: protectedProcedure
    .input(editMessageSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check message access
        await checkMessageAccess(ctx, input.messageId, "edit");

        const message = await ctx.prisma.message.update({
          where: { id: input.messageId },
          data: {
            content: input.content,
            editedAt: new Date(),
            editedBy: ctx.user.id,
          },
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
            attachments: true,
            reactions: {
              include: { 
                user: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
            replyTo: {
              include: { 
                sender: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        });

        return {
          success: true,
          data: message,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error editing message:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to edit message",
        });
      }
    }),

  /**
   * Delete a message (soft delete)
   */
  delete: protectedProcedure
    .input(z.object({ messageId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      try {
        // Check message access
        await checkMessageAccess(ctx, input.messageId, "delete");

        await ctx.prisma.message.update({
          where: { id: input.messageId },
          data: {
            isDeleted: true,
            content: "[Message deleted]",
            updatedAt: new Date(),
          },
        });

        return {
          success: true,
          data: { deleted: true },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error deleting message:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to delete message",
        });
      }
    }),

  /**
   * Add reaction to a message
   */
  addReaction: protectedProcedure
    .input(addReactionSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check message access
        await checkMessageAccess(ctx, input.messageId, "read");

        const reaction = await ctx.prisma.messageReaction.upsert({
          where: {
            messageId_userId_emoji: {
              messageId: input.messageId,
              userId: ctx.user.id,
              emoji: input.emoji,
            },
          },
          create: {
            messageId: input.messageId,
            userId: ctx.user.id,
            emoji: input.emoji,
          },
          update: {
            createdAt: new Date(), // Update timestamp if reaction already exists
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });

        return {
          success: true,
          data: reaction,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error adding reaction:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to add reaction",
        });
      }
    }),

  /**
   * Remove reaction from a message
   */
  removeReaction: protectedProcedure
    .input(addReactionSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check message access
        await checkMessageAccess(ctx, input.messageId, "read");

        await ctx.prisma.messageReaction.delete({
          where: {
            messageId_userId_emoji: {
              messageId: input.messageId,
              userId: ctx.user.id,
              emoji: input.emoji,
            },
          },
        });

        return {
          success: true,
          data: { removed: true },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error removing reaction:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to remove reaction",
        });
      }
    }),

  /**
   * Mark messages as read for current user
   */
  markAsRead: protectedProcedure
    .input(
      z.object({
        ticketId: z.string(),
        messageIds: z.array(z.string()).optional(), // If not provided, marks all as read
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        // Update participant's last seen timestamp
        await ctx.prisma.ticketParticipant.updateMany({
          where: {
            ticketId: input.ticketId,
            userId: ctx.user.id,
          },
          data: {
            lastSeenAt: new Date(),
          },
        });

        return {
          success: true,
          data: { marked: true },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error marking messages as read:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to mark messages as read",
        });
      }
    }),

  /**
   * Get unread message count for a ticket
   */
  getUnreadCount: protectedProcedure
    .input(z.object({ ticketId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        // Get participant's last seen timestamp
        const participant = await ctx.prisma.ticketParticipant.findUnique({
          where: {
            ticketId_userId: {
              ticketId: input.ticketId,
              userId: ctx.user.id,
            },
          },
        });

        if (!participant) {
          // If not a participant, all messages are unread
          const totalMessages = await ctx.prisma.message.count({
            where: {
              ticketId: input.ticketId,
              isDeleted: false,
            },
          });

          return {
            success: true,
            data: { unreadCount: totalMessages },
          };
        }

        // Count messages created after last seen
        const unreadCount = await ctx.prisma.message.count({
          where: {
            ticketId: input.ticketId,
            isDeleted: false,
            createdAt: {
              gt: participant.lastSeenAt || participant.joinedAt,
            },
            senderId: {
              not: ctx.user.id, // Don't count own messages as unread
            },
          },
        });

        return {
          success: true,
          data: { unreadCount },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error getting unread count:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get unread count",
        });
      }
    }),

  /**
   * Search messages within a ticket with enhanced filtering
   */
  search: protectedProcedure
    .input(
      z.object({
        ticketId: z.string(),
        query: z.string().min(1),
        limit: z.number().min(1).max(50).default(20),
        messageType: z.nativeEnum(MessageType).optional(),
        senderId: z.string().optional(),
        dateRange: z
          .object({
            start: z.date(),
            end: z.date(),
          })
          .optional(),
        hasAttachments: z.boolean().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        const {
          ticketId,
          query,
          limit,
          messageType,
          senderId,
          dateRange,
          hasAttachments,
        } = input;

        // Build where clause
        const where: any = {
          ticketId,
          isDeleted: false,
          content: {
            contains: query,
            mode: "insensitive",
          },
        };

        if (messageType) {
          where.messageType = messageType;
        }

        if (senderId) {
          where.senderId = senderId;
        }

        if (dateRange) {
          where.createdAt = {
            gte: dateRange.start,
            lte: dateRange.end,
          };
        }

        if (hasAttachments !== undefined) {
          if (hasAttachments) {
            where.attachments = {
              some: {},
            };
          } else {
            where.attachments = {
              none: {},
            };
          }
        }

        const messages = await ctx.prisma.message.findMany({
          where,
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
            attachments: true,
            reactions: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
          take: limit,
        });

        // Add participant roles and highlight matches
        const messagesWithRoles = await Promise.all(
          messages.map(async (message) => {
            const participantRole = await determineUserParticipantRole(
              message.senderId,
              ctx.prisma
            );

            // Simple highlighting - in a real app you might use a more sophisticated approach
            const highlightedContent = message.content.replace(
              new RegExp(`(${query})`, "gi"),
              "<mark>$1</mark>"
            );

            return {
              ...message,
              participantRole,
              highlightedContent,
            };
          })
        );

        return {
          success: true,
          data: {
            messages: messagesWithRoles,
            query,
            total: messages.length,
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error searching messages:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to search messages",
        });
      }
    }),

  /**
   * Get message statistics for a ticket
   */
  getStats: protectedProcedure
    .input(z.object({ ticketId: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        const [
          totalMessages,
          messagesByType,
          messagesBySender,
          messagesWithAttachments,
          messagesWithReactions,
          avgResponseTime,
        ] = await Promise.all([
          // Total message count
          ctx.prisma.message.count({
            where: {
              ticketId: input.ticketId,
              isDeleted: false,
            },
          }),

          // Messages by type
          ctx.prisma.message.groupBy({
            by: ["messageType"],
            where: {
              ticketId: input.ticketId,
              isDeleted: false,
            },
            _count: {
              id: true,
            },
          }),

          // Messages by sender
          ctx.prisma.message.groupBy({
            by: ["senderId"],
            where: {
              ticketId: input.ticketId,
              isDeleted: false,
            },
            _count: {
              id: true,
            },
          }),

          // Messages with attachments
          ctx.prisma.message.count({
            where: {
              ticketId: input.ticketId,
              isDeleted: false,
              attachments: {
                some: {},
              },
            },
          }),

          // Messages with reactions
          ctx.prisma.message.count({
            where: {
              ticketId: input.ticketId,
              isDeleted: false,
              reactions: {
                some: {},
              },
            },
          }),

          // Calculate average response time between messages
          ctx.prisma.message.findMany({
            where: {
              ticketId: input.ticketId,
              isDeleted: false,
            },
            select: {
              createdAt: true,
              senderId: true,
            },
            orderBy: { createdAt: "asc" },
          }),
        ]);

        // Calculate response times
        let totalResponseTime = 0;
        let responseCount = 0;

        for (let i = 1; i < avgResponseTime.length; i++) {
          const current = avgResponseTime[i];
          const previous = avgResponseTime[i - 1];

          // Only count as response if different senders
          if (current.senderId !== previous.senderId) {
            const responseTime =
              current.createdAt.getTime() - previous.createdAt.getTime();
            totalResponseTime += responseTime;
            responseCount++;
          }
        }

        const averageResponseTimeMinutes =
          responseCount > 0
            ? Math.round(totalResponseTime / responseCount / 1000 / 60)
            : 0;

        return {
          success: true,
          data: {
            totalMessages,
            messagesByType: messagesByType.reduce((acc, item) => {
              acc[item.messageType] = item._count.id;
              return acc;
            }, {} as Record<string, number>),
            messagesBySender: messagesBySender.length,
            messagesWithAttachments,
            messagesWithReactions,
            averageResponseTimeMinutes,
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error getting message stats:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get message statistics",
        });
      }
    }),

  /**
   * Get recent activity for a ticket
   */
  getRecentActivity: protectedProcedure
    .input(
      z.object({
        ticketId: z.string(),
        limit: z.number().min(1).max(20).default(10),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        // Check ticket access
        await checkTicketAccess(ctx, input.ticketId);

        const recentMessages = await ctx.prisma.message.findMany({
          where: {
            ticketId: input.ticketId,
            isDeleted: false,
          },
          include: {
            sender: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
            attachments: {
              select: {
                id: true,
                fileName: true,
                mimeType: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
          take: input.limit,
        });

        const activities = recentMessages.map((message) => ({
          id: message.id,
          type: "message" as const,
          content: message.content,
          messageType: message.messageType,
          sender: message.sender,
          createdAt: message.createdAt,
          hasAttachments: message.attachments.length > 0,
          attachmentCount: message.attachments.length,
        }));

        return {
          success: true,
          data: { activities },
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error("Error getting recent activity:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get recent activity",
        });
      }
    }),
});