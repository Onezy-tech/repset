/**
 * Background Job for Template Status Sync
 * 
 * Syncs template approval status from Meta API
 * Requirements: 4.1, 4.2, 4.3, 4.4
 */

import { logger } from "@/lib/logger";
import type { PrismaClient } from "@/lib/prisma/generated/client";
import { decryptCredential } from "./credentialEncryption";
import { MetaWhatsAppApiClient } from "./metaWhatsAppApiClient";

export class TemplateSyncJob {
    private isRunning = false;
    private apiClient: MetaWhatsAppApiClient;
    private readonly SYNC_INTERVAL_MS = 60 * 60 * 1000; // 60 minutes

    constructor(private prisma: PrismaClient) {
        this.apiClient = new MetaWhatsAppApiClient();
    }

    /**
     * Start the sync job
     */
    start(): void {
        if (this.isRunning) {
            logger.warn('Template sync job already running');
            return;
        }

        this.isRunning = true;
        logger.info('Template sync job started');
        this.syncLoop();
    }

    /**
     * Stop the sync job
     */
    stop(): void {
        this.isRunning = false;
        logger.info('Template sync job stopped');
    }

    /**
     * Main sync loop
     */
    private async syncLoop(): Promise<void> {
        while (this.isRunning) {
            try {
                await this.syncAllTemplates();
            } catch (error) {
                logger.error('Error in template sync loop', { error });
            }

            // Wait before next sync
            await this.sleep(this.SYNC_INTERVAL_MS);
        }
    }

    /**
     * Sync all pending templates
     * Requirements: 4.1, 4.2, 4.3, 4.4
     */
    private async syncAllTemplates(): Promise<void> {
        logger.info('Starting template status sync');

        // Get all admin profiles with official WhatsApp configured
        const adminProfiles = await this.prisma.adminProfile.findMany({
            where: {
                whatsappMethod: 'OFFICIAL',
                officialWhatsappWABAId: { not: null },
                officialWhatsappSystemToken: { not: null },
            },
            select: {
                id: true,
                officialWhatsappWABAId: true,
                officialWhatsappSystemToken: true,
            }
        });

        let totalSynced = 0;

        for (const adminProfile of adminProfiles) {
            try {
                const synced = await this.syncAdminTemplates(adminProfile.id);
                totalSynced += synced;
            } catch (error) {
                logger.error('Error syncing templates for admin', {
                    adminProfileId: adminProfile.id,
                    error,
                });
            }
        }

        logger.info('Template status sync completed', { totalSynced });
    }

    /**
     * Sync templates for a specific admin
     */
    private async syncAdminTemplates(adminProfileId: string): Promise<number> {
        // Get admin credentials
        const adminProfile = await this.prisma.adminProfile.findUnique({
            where: { id: adminProfileId },
            select: {
                officialWhatsappWABAId: true,
                officialWhatsappSystemToken: true,
            }
        });

        if (!adminProfile?.officialWhatsappWABAId || !adminProfile?.officialWhatsappSystemToken) {
            return 0;
        }

        const wabaId = decryptCredential(adminProfile.officialWhatsappWABAId as any);
        const systemToken = decryptCredential(adminProfile.officialWhatsappSystemToken as any);

        // Get all PENDING templates for this admin
        const pendingTemplates = await this.prisma.whatsAppTemplate.findMany({
            where: {
                adminProfileId,
                status: 'PENDING',
            }
        });

        let syncedCount = 0;

        for (const template of pendingTemplates) {
            try {
                // Get status from Meta
                const statusResult = await this.apiClient.getTemplateStatus(
                    wabaId,
                    systemToken,
                    template.name
                );

                // Update if status changed
                if (statusResult.status !== template.status) {
                    await this.prisma.whatsAppTemplate.update({
                        where: { id: template.id },
                        data: {
                            status: statusResult.status,
                            rejectionReason: statusResult.rejectionReason,
                        }
                    });
                    syncedCount++;

                    logger.info('Template status updated', {
                        templateId: template.id,
                        templateName: template.name,
                        oldStatus: template.status,
                        newStatus: statusResult.status,
                    });
                }
            } catch (error) {
                logger.error('Error syncing template status', {
                    templateId: template.id,
                    templateName: template.name,
                    error,
                });
            }
        }

        return syncedCount;
    }

    /**
     * Sleep utility
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
