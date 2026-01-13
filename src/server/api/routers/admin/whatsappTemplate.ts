/**
 * WhatsApp Template Management tRPC Router
 * 
 * Provides admin procedures for WhatsApp template management
 * Requirements: 3.1, 3.4, 3.5, 3.6, 4.2, 14.1, 14.2, 14.3, 14.4, 15.1, 15.2
 */

import type { TemplateCategory } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { decryptCredential } from "../../../services/whatsapp/credentialEncryption";
import { MetaWhatsAppApiClient } from "../../../services/whatsapp/metaWhatsAppApiClient";
import { validateTemplate } from "../../../services/whatsapp/templateValidation";
import { router, secureAdminProcedure } from "../../trpc";

// Input validation schemas
const createTemplateSchema = z.object({
    name: z.string().min(1).max(512),
    category: z.enum(['UTILITY', 'MARKETING', 'AUTHENTICATION']),
    language: z.string().default('en'),
    bodyText: z.string().min(1),
    variables: z.array(z.string()).default([]),
});

const editTemplateSchema = z.object({
    templateId: z.string(),
    name: z.string().min(1).max(512),
    bodyText: z.string().min(1),
    variables: z.array(z.string()).default([]),
});

const deleteTemplateSchema = z.object({
    templateId: z.string(),
});

const duplicateTemplateSchema = z.object({
    templateId: z.string(),
    newName: z.string().min(1).max(512),
});

const batchCreateTemplatesSchema = z.object({
    templates: z.array(createTemplateSchema),
});

const syncTemplateStatusSchema = z.object({
    templateId: z.string().optional(),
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
 * Helper function to get decrypted credentials
 */
async function getDecryptedCredentials(adminProfileId: string, prisma: any) {
    const adminProfile = await prisma.adminProfile.findUnique({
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
            message: "Official WhatsApp credentials not found. Please configure credentials first.",
        });
    }

    return {
        wabaId: decryptCredential(adminProfile.officialWhatsappWABAId as any),
        phoneId: decryptCredential(adminProfile.officialWhatsappPhoneId as any),
        systemToken: decryptCredential(adminProfile.officialWhatsappSystemToken as any),
    };
}

export const whatsappTemplateRouter = router({
    /**
     * Create a new WhatsApp template
     * Requirements: 3.1, 3.4, 3.5
     */
    createTemplate: secureAdminProcedure
        .input(createTemplateSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Validate template content
                const validation = validateTemplate({
                    name: input.name,
                    category: input.category as TemplateCategory,
                    bodyText: input.bodyText,
                    variables: input.variables,
                });

                if (!validation.isValid) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Template validation failed: ${validation.errors.join(', ')}`,
                    });
                }

                // Get credentials
                const credentials = await getDecryptedCredentials(adminProfileId, ctx.prisma);

                // Create template via Meta API
                const apiClient = new MetaWhatsAppApiClient();
                const metaResult = await apiClient.createTemplate(
                    credentials.wabaId,
                    credentials.systemToken,
                    {
                        name: input.name,
                        category: input.category as 'UTILITY' | 'MARKETING' | 'AUTHENTICATION',
                        language: input.language,
                        bodyText: input.bodyText,
                        variables: input.variables,
                    }
                );

                if (!metaResult.success) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Failed to create template in Meta: ${metaResult.error}`,
                    });
                }

                // Create template in database
                const template = await ctx.prisma.whatsAppTemplate.create({
                    data: {
                        adminProfileId,
                        name: input.name,
                        category: input.category as TemplateCategory,
                        language: input.language,
                        bodyText: input.bodyText,
                        variables: input.variables,
                        metaTemplateId: metaResult.templateId,
                        status: 'PENDING',
                    }
                });

                return {
                    success: true,
                    message: "Template created successfully and submitted to Meta for approval",
                    data: {
                        templateId: template.id,
                        name: template.name,
                        status: template.status,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to create template",
                });
            }
        }),

    /**
     * List all templates for the admin
     * Requirements: 3.6
     */
    listTemplates: secureAdminProcedure
        .query(async ({ ctx }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                const templates = await ctx.prisma.whatsAppTemplate.findMany({
                    where: { adminProfileId },
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        name: true,
                        category: true,
                        language: true,
                        bodyText: true,
                        variables: true,
                        status: true,
                        rejectionReason: true,
                        createdAt: true,
                        updatedAt: true,
                        _count: {
                            select: {
                                eventTriggers: true,
                            }
                        }
                    }
                });

                return {
                    success: true,
                    data: {
                        templates: templates.map(t => ({
                            ...t,
                            isMapped: t._count.eventTriggers > 0,
                        })),
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to list templates",
                });
            }
        }),

    /**
     * Sync template status from Meta API
     * Requirements: 4.2
     */
    syncTemplateStatus: secureAdminProcedure
        .input(syncTemplateStatusSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);
                const credentials = await getDecryptedCredentials(adminProfileId, ctx.prisma);

                // Get templates to sync
                const templates = await ctx.prisma.whatsAppTemplate.findMany({
                    where: {
                        adminProfileId,
                        ...(input.templateId ? { id: input.templateId } : { status: 'PENDING' }),
                    },
                    select: {
                        id: true,
                        name: true,
                        status: true,
                    }
                });

                if (templates.length === 0) {
                    return {
                        success: true,
                        message: "No templates to sync",
                        data: { syncedCount: 0 }
                    };
                }

                const apiClient = new MetaWhatsAppApiClient();
                let syncedCount = 0;
                const errors: string[] = [];

                // Sync each template
                for (const template of templates) {
                    try {
                        const statusResult = await apiClient.getTemplateStatus(
                            credentials.wabaId,
                            credentials.systemToken,
                            template.name
                        );

                        // Update database if status changed
                        if (statusResult.status !== template.status) {
                            await ctx.prisma.whatsAppTemplate.update({
                                where: { id: template.id },
                                data: {
                                    status: statusResult.status,
                                    rejectionReason: statusResult.rejectionReason,
                                }
                            });
                            syncedCount++;
                        }
                    } catch (error) {
                        errors.push(`Failed to sync template ${template.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
                    }
                }

                return {
                    success: true,
                    message: `Synced ${syncedCount} template(s)`,
                    data: {
                        syncedCount,
                        errors: errors.length > 0 ? errors : undefined,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to sync template status",
                });
            }
        }),

    /**
     * Edit a template (creates new template)
     * Requirements: 14.2
     */
    editTemplate: secureAdminProcedure
        .input(editTemplateSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get original template
                const originalTemplate = await ctx.prisma.whatsAppTemplate.findUnique({
                    where: { id: input.templateId },
                    select: {
                        adminProfileId: true,
                        category: true,
                        language: true,
                    }
                });

                if (!originalTemplate) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Template not found",
                    });
                }

                if (originalTemplate.adminProfileId !== adminProfileId) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have permission to edit this template",
                    });
                }

                // Validate new template content
                const validation = validateTemplate({
                    name: input.name,
                    category: originalTemplate.category,
                    bodyText: input.bodyText,
                    variables: input.variables,
                });

                if (!validation.isValid) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Template validation failed: ${validation.errors.join(', ')}`,
                    });
                }

                // Get credentials
                const credentials = await getDecryptedCredentials(adminProfileId, ctx.prisma);

                // Create new template via Meta API
                const apiClient = new MetaWhatsAppApiClient();
                const metaResult = await apiClient.createTemplate(
                    credentials.wabaId,
                    credentials.systemToken,
                    {
                        name: input.name,
                        category: originalTemplate.category as 'UTILITY' | 'MARKETING' | 'AUTHENTICATION',
                        language: originalTemplate.language,
                        bodyText: input.bodyText,
                        variables: input.variables,
                    }
                );

                if (!metaResult.success) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Failed to create new template in Meta: ${metaResult.error}`,
                    });
                }

                // Create new template in database
                const newTemplate = await ctx.prisma.whatsAppTemplate.create({
                    data: {
                        adminProfileId,
                        name: input.name,
                        category: originalTemplate.category,
                        language: originalTemplate.language,
                        bodyText: input.bodyText,
                        variables: input.variables,
                        metaTemplateId: metaResult.templateId,
                        status: 'PENDING',
                    }
                });

                return {
                    success: true,
                    message: "New template created successfully. Original template remains unchanged.",
                    data: {
                        templateId: newTemplate.id,
                        name: newTemplate.name,
                        status: newTemplate.status,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to edit template",
                });
            }
        }),

    /**
     * Delete a template
     * Requirements: 14.3
     */
    deleteTemplate: secureAdminProcedure
        .input(deleteTemplateSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get template with event trigger count
                const template = await ctx.prisma.whatsAppTemplate.findUnique({
                    where: { id: input.templateId },
                    select: {
                        adminProfileId: true,
                        name: true,
                        _count: {
                            select: {
                                eventTriggers: true,
                            }
                        }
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
                        message: "You don't have permission to delete this template",
                    });
                }

                // Get credentials
                const credentials = await getDecryptedCredentials(adminProfileId, ctx.prisma);

                // Delete from Meta API
                const apiClient = new MetaWhatsAppApiClient();
                const metaResult = await apiClient.deleteTemplate(
                    credentials.wabaId,
                    credentials.systemToken,
                    template.name
                );

                // Delete from database (cascade will handle event triggers)
                await ctx.prisma.whatsAppTemplate.delete({
                    where: { id: input.templateId }
                });

                return {
                    success: true,
                    message: `Template deleted successfully${template._count.eventTriggers > 0 ? ` and unmapped from ${template._count.eventTriggers} event trigger(s)` : ''}`,
                    data: {
                        metaDeleted: metaResult.success,
                        metaError: metaResult.error,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to delete template",
                });
            }
        }),

    /**
     * Duplicate a template
     * Requirements: 14.4
     */
    duplicateTemplate: secureAdminProcedure
        .input(duplicateTemplateSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);

                // Get original template
                const originalTemplate = await ctx.prisma.whatsAppTemplate.findUnique({
                    where: { id: input.templateId },
                    select: {
                        adminProfileId: true,
                        category: true,
                        language: true,
                        bodyText: true,
                        variables: true,
                    }
                });

                if (!originalTemplate) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Template not found",
                    });
                }

                if (originalTemplate.adminProfileId !== adminProfileId) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You don't have permission to duplicate this template",
                    });
                }

                // Validate new template name
                const validation = validateTemplate({
                    name: input.newName,
                    category: originalTemplate.category,
                    bodyText: originalTemplate.bodyText,
                    variables: originalTemplate.variables as string[],
                });

                if (!validation.isValid) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Template validation failed: ${validation.errors.join(', ')}`,
                    });
                }

                // Get credentials
                const credentials = await getDecryptedCredentials(adminProfileId, ctx.prisma);

                // Create duplicate via Meta API
                const apiClient = new MetaWhatsAppApiClient();
                const metaResult = await apiClient.createTemplate(
                    credentials.wabaId,
                    credentials.systemToken,
                    {
                        name: input.newName,
                        category: originalTemplate.category as 'UTILITY' | 'MARKETING' | 'AUTHENTICATION',
                        language: originalTemplate.language,
                        bodyText: originalTemplate.bodyText,
                        variables: originalTemplate.variables as string[],
                    }
                );

                if (!metaResult.success) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Failed to create duplicate template in Meta: ${metaResult.error}`,
                    });
                }

                // Create duplicate in database
                const duplicateTemplate = await ctx.prisma.whatsAppTemplate.create({
                    data: {
                        adminProfileId,
                        name: input.newName,
                        category: originalTemplate.category,
                        language: originalTemplate.language,
                        bodyText: originalTemplate.bodyText,
                        variables: originalTemplate.variables as string[],
                        metaTemplateId: metaResult.templateId,
                        status: 'PENDING',
                    }
                });

                return {
                    success: true,
                    message: "Template duplicated successfully",
                    data: {
                        templateId: duplicateTemplate.id,
                        name: duplicateTemplate.name,
                        status: duplicateTemplate.status,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to duplicate template",
                });
            }
        }),

    /**
     * Batch create templates
     * Requirements: 15.1, 15.2
     */
    batchCreateTemplates: secureAdminProcedure
        .input(batchCreateTemplatesSchema)
        .mutation(async ({ ctx, input }) => {
            try {
                const adminProfileId = await getAdminProfileId(ctx.user!.id, ctx.prisma);
                const credentials = await getDecryptedCredentials(adminProfileId, ctx.prisma);

                const results: Array<{
                    name: string;
                    success: boolean;
                    templateId?: string;
                    error?: string;
                }> = [];

                const apiClient = new MetaWhatsAppApiClient();

                // Process each template independently
                for (const templateInput of input.templates) {
                    try {
                        // Validate template
                        const validation = validateTemplate({
                            name: templateInput.name,
                            category: templateInput.category as TemplateCategory,
                            bodyText: templateInput.bodyText,
                            variables: templateInput.variables,
                        });

                        if (!validation.isValid) {
                            results.push({
                                name: templateInput.name,
                                success: false,
                                error: validation.errors.join(', '),
                            });
                            continue;
                        }

                        // Create via Meta API
                        const metaResult = await apiClient.createTemplate(
                            credentials.wabaId,
                            credentials.systemToken,
                            {
                                name: templateInput.name,
                                category: templateInput.category as 'UTILITY' | 'MARKETING' | 'AUTHENTICATION',
                                language: templateInput.language,
                                bodyText: templateInput.bodyText,
                                variables: templateInput.variables,
                            }
                        );

                        if (!metaResult.success) {
                            results.push({
                                name: templateInput.name,
                                success: false,
                                error: metaResult.error,
                            });
                            continue;
                        }

                        // Create in database
                        const template = await ctx.prisma.whatsAppTemplate.create({
                            data: {
                                adminProfileId,
                                name: templateInput.name,
                                category: templateInput.category as TemplateCategory,
                                language: templateInput.language,
                                bodyText: templateInput.bodyText,
                                variables: templateInput.variables,
                                metaTemplateId: metaResult.templateId,
                                status: 'PENDING',
                            }
                        });

                        results.push({
                            name: templateInput.name,
                            success: true,
                            templateId: template.id,
                        });
                    } catch (error) {
                        results.push({
                            name: templateInput.name,
                            success: false,
                            error: error instanceof Error ? error.message : 'Unknown error',
                        });
                    }
                }

                const successCount = results.filter(r => r.success).length;
                const failureCount = results.filter(r => !r.success).length;

                return {
                    success: true,
                    message: `Batch creation complete: ${successCount} succeeded, ${failureCount} failed`,
                    data: {
                        results,
                        successCount,
                        failureCount,
                    }
                };
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: error instanceof Error ? error.message : "Failed to batch create templates",
                });
            }
        }),
});
