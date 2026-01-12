/**
 * Event Trigger Management tRPC Router
 * 
 * Provides admin procedures for mapping gym events to WhatsApp templates
 * Requirements: 5.1, 5.2, 5.4, 5.6
 */

import type { GymEventType } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, secureAdminProcedure } from "../../trpc";

// Input validation schemas
const setEventTriggerSchema = z.object({
    gymId: z.string(),
    eventType: z.enum(['MEMBERSHIP_EXPIRY', 'PAYMENT_RECEIVED', 'SUBSCRIPTION_RENEWAL', 'MEMBER_INVITATION', 'STAFF_INVITATION']),
    templateId: z.string(),
    variableMapping: z.record(z.string(), z.string()),
    enabled: z.boolean().default(true),
});

const listEventTriggersSchema = z.object({
    gymId: z.string(),
});

const deleteEventTriggerSchema = z.object({
    triggerId: z.string(),
});

const toggleEventTriggerSchema = z.object({
    triggerId: z.string(),
    enabled: z.boolean(),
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
 * Validate that all template variables have mappings
 */
function validateVariableMappings(
    templateVariables: string[],
    variableMapping: Record<string, string>
): { isValid: boolean; missingVariables: string[] } {
    const missingVariables: string[] = [];

    for (const variable of templateVariables) {
        const mapping = variableMapping[variable];
        if (!mapping || mapping.trim().length === 0) {
            missingVariables.push(variable);
        }
    }

    return {
        isValid: missingVariables.length === 0,
        missingVariables,
    };
}

export const eventTriggerRouter = router({
    /**
     * Set or update an event trigger
     * Requirements: 5.1, 5.4, 5.6
     */
    setEventTrigger: secureAdminProcedure
        .input(setEventTriggerSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Verify gym belongs to admin
                const gym = await ctx.prisma.gym.findFirst({
                    where: {
                        id: input.gymId,
                        OR: [
                            { creatorId: adminProfileId },
                            { admins: { some: { id: adminProfileId } } }
                        ]
                    }
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have permission to configure this gym",
                    });
                }

                // Verify template exists and is APPROVED
                const template = await ctx.prisma.whatsAppTemplate.findUnique({
                    where: { id: input.templateId },
                    select: {
                        id: true,
                        adminProfileId: true,
                        status: true,
                        variables: true,
                    }
                });

                if (!template) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Template not found",
                    });
                }

                if (template.adminProfileId !== adminProfileId) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have permission to use this template",
                    });
                }

                if (template.status !== 'APPROVED') {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "Only APPROVED templates can be used for event triggers",
                    });
                }

                // Validate variable mappings
                const templateVariables = template.variables as string[];
                const validation = validateVariableMappings(templateVariables, input.variableMapping);

                if (!validation.isValid) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Missing variable mappings: ${validation.missingVariables.join(', ')}`,
                    });
                }

                // Create or update event trigger
                const eventTrigger = await ctx.prisma.eventTrigger.upsert({
                    where: {
                        gymId_eventType: {
                            gymId: input.gymId,
                            eventType: input.eventType as GymEventType,
                        }
                    },
                    create: {
                        gymId: input.gymId,
                        eventType: input.eventType as GymEventType,
                        templateId: input.templateId,
                        variableMapping: input.variableMapping,
                        enabled: input.enabled,
                    },
                    update: {
                        templateId: input.templateId,
                        variableMapping: input.variableMapping,
                        enabled: input.enabled,
                    }
                });

                return {
                    success: true,
                    message: "Event trigger configured successfully",
                    data: {
                        triggerId: eventTrigger.id,
                        eventType: eventTrigger.eventType,
                        enabled: eventTrigger.enabled,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to set event trigger",
                });
            }
        }),

    /**
     * List all event triggers for a gym
     * Requirements: 5.1, 5.2
     */
    listEventTriggers: secureAdminProcedure
        .input(listEventTriggersSchema)
        .query(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Verify gym belongs to admin
                const gym = await ctx.prisma.gym.findFirst({
                    where: {
                        id: input.gymId,
                        OR: [
                            { creatorId: adminProfileId },
                            { admins: { some: { id: adminProfileId } } }
                        ]
                    }
                });

                if (!gym) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have permission to view this gym's triggers",
                    });
                }

                // Get all event triggers with template details
                const eventTriggers = await ctx.prisma.eventTrigger.findMany({
                    where: { gymId: input.gymId },
                    include: {
                        template: {
                            select: {
                                id: true,
                                name: true,
                                category: true,
                                bodyText: true,
                                variables: true,
                                status: true,
                            }
                        }
                    },
                    orderBy: { createdAt: 'desc' }
                });

                return {
                    success: true,
                    data: {
                        triggers: eventTriggers.map(trigger => ({
                            id: trigger.id,
                            eventType: trigger.eventType,
                            templateId: trigger.templateId,
                            templateName: trigger.template.name,
                            templateStatus: trigger.template.status,
                            variableMapping: trigger.variableMapping,
                            enabled: trigger.enabled,
                            createdAt: trigger.createdAt,
                            updatedAt: trigger.updatedAt,
                        }))
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to list event triggers",
                });
            }
        }),

    /**
     * Delete an event trigger
     * Requirements: 5.4
     */
    deleteEventTrigger: secureAdminProcedure
        .input(deleteEventTriggerSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get event trigger with gym info
                const eventTrigger = await ctx.prisma.eventTrigger.findUnique({
                    where: { id: input.triggerId },
                    include: {
                        gym: {
                            select: {
                                creatorId: true,
                                admins: {
                                    select: {
                                        id: true,
                                    }
                                }
                            }
                        }
                    }
                });

                if (!eventTrigger) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Event trigger not found",
                    });
                }

                // Check if admin has permission
                const hasPermission = eventTrigger.gym.creatorId === adminProfileId ||
                    eventTrigger.gym.admins.some(admin => admin.id === adminProfileId);

                if (!hasPermission) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have permission to delete this event trigger",
                    });
                }

                // Delete event trigger
                await ctx.prisma.eventTrigger.delete({
                    where: { id: input.triggerId }
                });

                return {
                    success: true,
                    message: "Event trigger deleted successfully",
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to delete event trigger",
                });
            }
        }),

    /**
     * Toggle event trigger enabled/disabled
     * Requirements: 5.1
     */
    toggleEventTrigger: secureAdminProcedure
        .input(toggleEventTriggerSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get event trigger with gym info
                const eventTrigger = await ctx.prisma.eventTrigger.findUnique({
                    where: { id: input.triggerId },
                    include: {
                        gym: {
                            select: {
                                creatorId: true,
                                admins: {
                                    select: {
                                        id: true,
                                    }
                                }
                            }
                        }
                    }
                });

                if (!eventTrigger) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Event trigger not found",
                    });
                }

                // Check if admin has permission
                const hasPermission = eventTrigger.gym.creatorId === adminProfileId ||
                    eventTrigger.gym.admins.some(admin => admin.id === adminProfileId);

                if (!hasPermission) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have permission to modify this event trigger",
                    });
                }

                // Update enabled status
                await ctx.prisma.eventTrigger.update({
                    where: { id: input.triggerId },
                    data: { enabled: input.enabled }
                });

                return {
                    success: true,
                    message: `Event trigger ${input.enabled ? 'enabled' : 'disabled'} successfully`,
                    data: {
                        enabled: input.enabled,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to toggle event trigger",
                });
            }
        }),

    /**
     * Get available APPROVED templates for event trigger mapping
     * Requirements: 5.2
     */
    getAvailableTemplates: secureAdminProcedure
        .query(async ({ ctx }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get all APPROVED templates
                const templates = await ctx.prisma.whatsAppTemplate.findMany({
                    where: {
                        adminProfileId,
                        status: 'APPROVED',
                    },
                    select: {
                        id: true,
                        name: true,
                        category: true,
                        bodyText: true,
                        variables: true,
                    },
                    orderBy: { name: 'asc' }
                });

                return {
                    success: true,
                    data: {
                        templates,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to get available templates",
                });
            }
        }),
});
