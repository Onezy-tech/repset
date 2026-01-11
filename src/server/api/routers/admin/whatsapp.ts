/**
 * WhatsApp tRPC Router
 * 
 * Provides admin procedures for WhatsApp integration functionality
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 10.1, 10.2, 10.4
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { WhatsAppError, WhatsAppErrorCode } from "../../../services/whatsapp/types";
import { WhatsAppServiceFactory } from "../../../services/whatsapp/whatsappServiceFactory";
import { router, secureAdminProcedure } from "../../trpc";

// Fixed database query issue - using gymSubscriptions relationship

// Initialize WhatsApp service factory
const whatsappServiceFactory = WhatsAppServiceFactory.getInstance();

// Input validation schemas
const gymIdSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
});

const sendMessageSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    memberId: z.string().min(1, "Member ID is required"),
    message: z.string().min(1, "Message cannot be empty").max(1000, "Message cannot exceed 1000 characters"),
});

const sendBulkMessageSchema = z.object({
    gymId: z.string().min(1, "Gym ID is required"),
    memberIds: z.array(z.string().min(1)).min(1, "At least one member must be selected").max(100, "Cannot send to more than 100 members at once"),
    message: z.string().min(1, "Message cannot be empty").max(1000, "Message cannot exceed 1000 characters"),
});

/**
 * Helper function to get admin profile ID from user context
 */
async function getAdminProfileId(userId: string, prisma: any): Promise<string> {
    const adminProfile = await prisma.adminProfile.findUnique({
        where: { userId },
        select: { id: true }
    });

    if (!adminProfile) {
        throw new TRPCError({
            code: "FORBIDDEN",
            message: "Admin profile not found. Only gym administrators can access WhatsApp features.",
        });
    }

    return adminProfile.id;
}

/**
 * Helper function to validate gym access for admin
 */
async function validateGymAccess(userId: string, gymId: string, prisma: any): Promise<void> {
    // Check if user has admin role in the specified gym
    const userRole = await prisma.userRole.findUnique({
        where: {
            userId_gymId: {
                userId,
                gymId,
            }
        }
    });

    if (!userRole || userRole.role !== "ADMIN") {
        throw new TRPCError({
            code: "FORBIDDEN",
            message: "Admin access required for this gym to use WhatsApp features.",
        });
    }
}

/**
 * Helper function to get member details for messaging
 * Fixed: Uses gymSubscriptions relationship instead of direct gymId
 */
async function getMemberDetails(memberId: string, gymId: string, prisma: any) {
    // Query member through gym subscription relationship
    const memberQuery = {
        where: {
            id: memberId,
            gymSubscriptions: {
                some: {
                    plan: {
                        gymId: gymId,
                    },
                },
            },
        },
        include: {
            user: {
                select: {
                    name: true,
                    phone: true,
                }
            }
        }
    };

    const member = await prisma.memberProfile.findFirst(memberQuery);

    if (!member) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Member not found in this gym.",
        });
    }

    const phone = member.user.phone;
    const name = member.user.name || `${member.firstName || ''} ${member.lastName || ''}`.trim() || 'Unknown';

    if (!phone) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Member ${name} does not have a phone number.`,
        });
    }

    return {
        id: member.id,
        name: name,
        phone: phone,
    };
}

/**
 * Helper function to get multiple member details for bulk messaging
 */
async function getBulkMemberDetails(memberIds: string[], gymId: string, prisma: any) {
    // Query members through gym subscription relationship
    const membersQuery = {
        where: {
            id: { in: memberIds },
            gymSubscriptions: {
                some: {
                    plan: {
                        gymId: gymId,
                    },
                },
            },
        },
        include: {
            user: {
                select: {
                    name: true,
                    phone: true,
                }
            }
        }
    };

    const members = await prisma.memberProfile.findMany(membersQuery);

    if (members.length === 0) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "No members found in this gym.",
        });
    }

    // Transform members to match expected format
    const transformedMembers = members.map((member: { id: any; user: { name: any; phone: any; }; firstName: any; lastName: any; }) => ({
        id: member.id,
        name: member.user.name || `${member.firstName || ''} ${member.lastName || ''}`.trim() || 'Unknown',
        phone: member.user.phone,
    }));

    // Filter members with phone numbers
    const membersWithPhone = transformedMembers.filter((member: { phone: any; }) => member.phone);

    if (membersWithPhone.length === 0) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "None of the selected members have phone numbers.",
        });
    }

    return { allMembers: transformedMembers, membersWithPhone };
}

/**
 * Helper function to handle WhatsApp errors and convert to tRPC errors
 */
function handleWhatsAppError(error: any): never {
    if (error instanceof WhatsAppError) {
        switch (error.code) {
            case WhatsAppErrorCode.AUTHENTICATION_FAILED:
                throw new TRPCError({
                    code: "UNAUTHORIZED",
                    message: error.message,
                });
            case WhatsAppErrorCode.CREDENTIALS_NOT_FOUND:
                throw new TRPCError({
                    code: "PRECONDITION_FAILED",
                    message: "WhatsApp is not set up. Please set up WhatsApp integration first by clicking the WhatsApp button in the header.",
                });
            case WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED:
                throw new TRPCError({
                    code: "PRECONDITION_FAILED",
                    message: error.message,
                });
            case WhatsAppErrorCode.INVALID_PHONE_NUMBER:
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: error.message,
                });
            case WhatsAppErrorCode.MESSAGE_SEND_FAILED:
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error.message,
                });
            case WhatsAppErrorCode.RATE_LIMIT_EXCEEDED:
                throw new TRPCError({
                    code: "TOO_MANY_REQUESTS",
                    message: error.message,
                });
            case WhatsAppErrorCode.ENVIRONMENT_CONFIG_ERROR:
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "WhatsApp service is not properly configured. Please contact your system administrator.",
                });
            default:
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error.message || "An unexpected WhatsApp error occurred",
                });
        }
    }

    // Handle other errors
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Unhandled WhatsApp error:", error);
    throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "An unexpected error occurred with WhatsApp integration.",
    });
}

export const whatsappRouter = router({
    /**
     * Setup WhatsApp credentials for admin
     * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2, 10.4
     */
    setupCredentials: secureAdminProcedure
        .input(gymIdSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Generate credentials
                const whatsappService = whatsappServiceFactory.createService();
                const credentials = await whatsappService.generateCredentials(adminProfileId);

                return {
                    success: true,
                    data: {
                        clientId: credentials.clientId,
                        // Don't return the API key for security
                        hasCredentials: true,
                    },
                    message: "WhatsApp credentials generated successfully",
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error setting up WhatsApp credentials:", error);
                handleWhatsAppError(error);
            }
        }),

    /**
     * Get WhatsApp credentials status
     * Requirements: 7.3, 7.4, 10.3
     */
    getCredentials: secureAdminProcedure
        .input(gymIdSchema)
        .query(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get stored credentials
                const whatsappService = whatsappServiceFactory.createService();
                const credentials = await whatsappService.getStoredCredentials(adminProfileId);

                return {
                    success: true,
                    data: {
                        hasCredentials: !!credentials,
                        clientId: credentials?.clientId || null,
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting WhatsApp credentials:", error);
                handleWhatsAppError(error);
            }
        }),

    /**
     * Get WhatsApp connection status
     * Requirements: 1.3, 1.4, 1.5, 2.1, 2.2, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6
     */
    getConnectionStatus: secureAdminProcedure
        .input(gymIdSchema)
        .query(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get connection status
                const whatsappService = whatsappServiceFactory.createService();
                const status = await whatsappService.getConnectionStatus(adminProfileId);

                return {
                    success: true,
                    data: status,
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting WhatsApp connection status:", error);
                handleWhatsAppError(error);
            }
        }),

    /**
     * Disconnect WhatsApp
     * Requirements: 2.6, 3.6
     */
    disconnect: secureAdminProcedure
        .input(gymIdSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Disconnect WhatsApp
                const whatsappService = whatsappServiceFactory.createService();
                await whatsappService.disconnect(adminProfileId);

                return {
                    success: true,
                    message: "WhatsApp disconnected successfully",
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error disconnecting WhatsApp:", error);
                handleWhatsAppError(error);
            }
        }),

    /**
     * Send single WhatsApp message
     * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9
     */
    sendMessage: secureAdminProcedure
        .input(sendMessageSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get member details
                const member = await getMemberDetails(input.memberId, input.gymId, ctx.prisma);

                // Send message
                const whatsappService = whatsappServiceFactory.createService();
                const result = await whatsappService.sendMessage(
                    adminProfileId,
                    member.phone!,
                    input.message
                );

                return {
                    success: result.success,
                    data: {
                        ...result,
                        memberId: member.id,
                        memberName: member.name,
                    },
                    message: result.success
                        ? `Message sent successfully to ${member.name || 'member'}`
                        : `Failed to send message to ${member.name || 'member'}`,
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error sending WhatsApp message:", error);
                handleWhatsAppError(error);
            }
        }),

    /**
     * Send bulk WhatsApp messages
     * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9
     */
    sendBulkMessage: secureAdminProcedure
        .input(sendBulkMessageSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get member details
                const { allMembers, membersWithPhone } = await getBulkMemberDetails(
                    input.memberIds,
                    input.gymId,
                    ctx.prisma
                );

                // Prepare messages for bulk sending
                const messages = membersWithPhone.map((member: { phone: any; }) => ({
                    phone: member.phone!,
                    message: input.message,
                }));

                // Send bulk messages
                const whatsappService = whatsappServiceFactory.createService();
                const bulkResult = await whatsappService.sendBulkMessages(adminProfileId, messages);

                // Enhance results with member information
                const enhancedResults = bulkResult.results.map((result, index) => {
                    const member = membersWithPhone[index];
                    return {
                        ...result,
                        memberId: member?.id,
                        memberName: member?.name,
                    };
                });

                // Add results for members without phone numbers
                const membersWithoutPhone = allMembers.filter((member: { phone: any; }) => !member.phone);
                for (const member of membersWithoutPhone) {
                    enhancedResults.push({
                        success: false,
                        error: "No phone number available",
                        memberId: member.id,
                        memberName: member.name,
                        phone: undefined,
                    });
                }

                const totalAttempted = input.memberIds.length;
                const totalSent = enhancedResults.filter(r => r.success).length;
                const totalFailed = enhancedResults.filter(r => !r.success).length;

                return {
                    success: totalSent > 0,
                    data: {
                        totalAttempted,
                        totalSent,
                        totalFailed,
                        results: enhancedResults,
                    },
                    message: totalSent > 0
                        ? `Successfully sent ${totalSent} of ${totalAttempted} messages`
                        : `Failed to send any messages (${totalFailed} failures)`,
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error sending bulk WhatsApp messages:", error);
                handleWhatsAppError(error);
            }
        }),

    /**
     * Send queued WhatsApp message (single message with delay)
     * Used for bulk messaging with rate limiting
     */
    sendQueuedMessage: secureAdminProcedure
        .input(z.object({
            gymId: z.string().min(1),
            memberId: z.string().min(1),
            message: z.string().min(1).max(1000),
        }))
        .mutation(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get member details
                const member = await getMemberDetails(input.memberId, input.gymId, ctx.prisma);

                // Send message
                const whatsappService = whatsappServiceFactory.createService();
                const result = await whatsappService.sendMessage(
                    adminProfileId,
                    member.phone!,
                    input.message
                );

                return {
                    success: result.success,
                    data: {
                        ...result,
                        memberId: member.id,
                        memberName: member.name,
                    },
                };
            } catch (error) {
                // Return error without throwing to allow queue to continue
                return {
                    success: false,
                    data: {
                        memberId: input.memberId,
                        error: error instanceof Error ? error.message : "Failed to send message",
                    },
                };
            }
        }),

    /**
     * Check if WhatsApp is ready for messaging
     * Requirements: 1.5, 2.1, 2.2, 3.1, 3.2
     */
    isReady: secureAdminProcedure
        .input(gymIdSchema)
        .query(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Check if WhatsApp is ready
                const whatsappService = whatsappServiceFactory.createService();
                const isReady = await whatsappService.isWhatsAppReady(adminProfileId);

                return {
                    success: true,
                    data: {
                        isReady,
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error checking WhatsApp readiness:", error);
                handleWhatsAppError(error);
            }
        }),

    /**
     * Clear WhatsApp credentials (for reset purposes)
     * Requirements: 7.5, 7.6
     */
    clearCredentials: secureAdminProcedure
        .input(gymIdSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Clear credentials
                const whatsappService = whatsappServiceFactory.createService();
                await whatsappService.clearCredentials(adminProfileId);

                return {
                    success: true,
                    message: "WhatsApp credentials cleared successfully",
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error clearing WhatsApp credentials:", error);
                handleWhatsAppError(error);
            }
        }),

    /**
     * Get WhatsApp service health status (for debugging)
     * Requirements: 10.1, 10.2
     */
    getHealthStatus: secureAdminProcedure
        .input(gymIdSchema)
        .query(async ({ ctx, input }) => {
            try {
                // Validate gym access
                await validateGymAccess(ctx.user!.id, input.gymId, ctx.prisma);

                // Check configuration first
                const configSummary = whatsappServiceFactory.getConfigurationSummary();

                if (!configSummary.isValid || !configSummary.isEnabled) {
                    return {
                        success: false,
                        data: {
                            ...configSummary,
                            error: "WhatsApp service is not properly configured"
                        },
                    };
                }

                // Get health status
                const whatsappService = whatsappServiceFactory.createService();
                const healthStatus = await whatsappService.getHealthStatus();

                return {
                    success: true,
                    data: {
                        ...configSummary,
                        ...healthStatus,
                    },
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error getting WhatsApp health status:", error);
                return {
                    success: false,
                    data: {
                        error: error instanceof Error ? error.message : "Unknown error",
                        configSummary: whatsappServiceFactory.getConfigurationSummary(),
                    },
                };
            }
        }),
});