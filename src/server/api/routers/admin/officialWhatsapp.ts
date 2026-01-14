/**
 * Official WhatsApp Business API tRPC Router
 * 
 * Provides admin procedures for Official Meta WhatsApp Business API integration
 * Requirements: 1.1, 1.2, 2.1, 2.3, 2.4, 2.5, 17.5
 */

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { decryptCredential, encryptCredential } from "../../../services/whatsapp/credentialEncryption";
import { validatePhoneId, validateSystemUserToken, validateWABAId } from "../../../services/whatsapp/credentialValidation";
import { MetaWhatsAppService } from "../../../services/whatsapp/metaWhatsAppService";
import { router, secureAdminProcedure } from "../../trpc";

// Input validation schemas
const setMethodSchema = z.object({
    method: z.enum(['UNOFFICIAL', 'OFFICIAL']),
});

const setOfficialCredentialsSchema = z.object({
    wabaId: z.string().min(1, "WABA ID is required"),
    phoneId: z.string().min(1, "Phone ID is required"),
    systemToken: z.string().min(1, "System User Token is required"),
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

export const officialWhatsappRouter = router({
    /**
     * Set WhatsApp method (UNOFFICIAL or OFFICIAL)
     * Requirements: 1.1, 1.2
     */
    setMethod: secureAdminProcedure
        .input(setMethodSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Update the WhatsApp method
                await ctx.prisma.adminProfile.update({
                    where: { id: adminProfileId },
                    data: { whatsappMethod: input.method }
                });

                return {
                    success: true,
                    message: `WhatsApp method set to ${input.method}`,
                    data: {
                        method: input.method
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to set WhatsApp method",
                });
            }
        }),

    /**
     * Get current WhatsApp method
     * Requirements: 1.1, 1.2
     */
    getMethod: secureAdminProcedure
        .query(async ({ ctx }) => {
            try {
                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get the current method
                const adminProfile = await ctx.prisma.adminProfile.findUnique({
                    where: { id: adminProfileId },
                    select: {
                        whatsappMethod: true,
                        officialWhatsappConnectedAt: true
                    }
                });

                return {
                    success: true,
                    data: {
                        method: adminProfile?.whatsappMethod || 'UNOFFICIAL',
                        isOfficialConnected: !!adminProfile?.officialWhatsappConnectedAt
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to get WhatsApp method",
                });
            }
        }),

    /**
     * Set official WhatsApp credentials with encryption
     * Requirements: 2.1, 2.3, 2.4, 2.5, 2.7, 17.1
     */
    setOfficialCredentials: secureAdminProcedure
        .input(setOfficialCredentialsSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Validate credential formats
                const wabaIdValidation = validateWABAId(input.wabaId);
                if (!wabaIdValidation.valid) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Invalid WABA ID: ${wabaIdValidation.errors.join(', ')}`,
                    });
                }

                const phoneIdValidation = validatePhoneId(input.phoneId);
                if (!phoneIdValidation.valid) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Invalid Phone ID: ${phoneIdValidation.errors.join(', ')}`,
                    });
                }

                const tokenValidation = validateSystemUserToken(input.systemToken);
                if (!tokenValidation.valid) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Invalid System User Token: ${tokenValidation.errors.join(', ')}`,
                    });
                }

                // Encrypt credentials before storing
                const encryptedWabaId = encryptCredential(input.wabaId);
                const encryptedPhoneId = encryptCredential(input.phoneId);
                const encryptedToken = encryptCredential(input.systemToken);

                // Store encrypted credentials (serialize to JSON strings)
                await ctx.prisma.adminProfile.update({
                    where: { id: adminProfileId },
                    data: {
                        officialWhatsappWABAId: JSON.stringify(encryptedWabaId),
                        officialWhatsappPhoneId: JSON.stringify(encryptedPhoneId),
                        officialWhatsappSystemToken: JSON.stringify(encryptedToken),
                        // Don't set connectedAt yet - wait for test connection
                    }
                });

                return {
                    success: true,
                    message: "Official WhatsApp credentials saved successfully",
                    data: {
                        hasCredentials: true
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to save credentials",
                });
            }
        }),

    /**
     * Test connection by sending "Hello World" message
     * Requirements: 2.3, 2.4, 2.5
     */
    testConnection: secureAdminProcedure
        .mutation(async ({ ctx }) => {
            try {
                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get stored credentials
                const adminProfile = await ctx.prisma.adminProfile.findUnique({
                    where: { id: adminProfileId },
                    select: {
                        officialWhatsappWABAId: true,
                        officialWhatsappPhoneId: true,
                        officialWhatsappSystemToken: true,
                    }
                });

                if (!adminProfile?.officialWhatsappWABAId ||
                    !adminProfile?.officialWhatsappPhoneId ||
                    !adminProfile?.officialWhatsappSystemToken) {
                    throw new TRPCError({
                        code: "PRECONDITION_FAILED",
                        message: "Official WhatsApp credentials not found. Please set credentials first.",
                    });
                }

                // Decrypt credentials
                const wabaId = decryptCredential(JSON.parse(adminProfile.officialWhatsappWABAId));
                const phoneId = decryptCredential(JSON.parse(adminProfile.officialWhatsappPhoneId));
                const systemToken = decryptCredential(JSON.parse(adminProfile.officialWhatsappSystemToken));

                // Create Meta WhatsApp service instance
                const metaService = new MetaWhatsAppService();

                // Send test message (to the phone number associated with the Phone ID)
                // Note: In production, this would send to a test number or the admin's number
                const testResult = await metaService.sendTestMessage(
                    wabaId,
                    phoneId,
                    systemToken
                );

                if (testResult.success) {
                    // Update connection status
                    await ctx.prisma.adminProfile.update({
                        where: { id: adminProfileId },
                        data: {
                            officialWhatsappConnectedAt: new Date(),
                        }
                    });

                    return {
                        success: true,
                        message: "Test message sent successfully. Official WhatsApp is connected!",
                        data: {
                            messageId: testResult.messageId
                        }
                    };
                } else {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: testResult.error || "Failed to send test message",
                    });
                }
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to test connection",
                });
            }
        }),

    /**
     * Get official WhatsApp connection status
     * Requirements: 1.4, 2.1
     */
    getConnectionStatus: secureAdminProcedure
        .query(async ({ ctx }) => {
            try {
                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get connection status
                const adminProfile = await ctx.prisma.adminProfile.findUnique({
                    where: { id: adminProfileId },
                    select: {
                        whatsappMethod: true,
                        officialWhatsappWABAId: true,
                        officialWhatsappPhoneId: true,
                        officialWhatsappSystemToken: true,
                        officialWhatsappConnectedAt: true,
                    }
                });

                const hasCredentials = !!(
                    adminProfile?.officialWhatsappWABAId &&
                    adminProfile?.officialWhatsappPhoneId &&
                    adminProfile?.officialWhatsappSystemToken
                );

                const isConnected = !!(
                    hasCredentials &&
                    adminProfile?.officialWhatsappConnectedAt
                );

                return {
                    success: true,
                    data: {
                        method: adminProfile?.whatsappMethod || 'UNOFFICIAL',
                        hasCredentials,
                        isConnected,
                        connectedAt: adminProfile?.officialWhatsappConnectedAt,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to get connection status",
                });
            }
        }),

    /**
     * Clear official WhatsApp credentials
     * Requirements: 17.7
     */
    clearCredentials: secureAdminProcedure
        .mutation(async ({ ctx }) => {
            try {
                // Get admin profile ID
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Clear credentials
                await ctx.prisma.adminProfile.update({
                    where: { id: adminProfileId },
                    data: {
                        officialWhatsappWABAId: null,
                        officialWhatsappPhoneId: null,
                        officialWhatsappSystemToken: null,
                        officialWhatsappConnectedAt: null,
                    }
                });

                return {
                    success: true,
                    message: "Official WhatsApp credentials cleared successfully",
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to clear credentials",
                });
            }
        }),
});
