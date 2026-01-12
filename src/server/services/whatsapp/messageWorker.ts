/**
 * Background Worker for Message Queue
 * 
 * Processes queued WhatsApp messages with rate limiting and retry logic
 * Requirements: 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 8.3
 */

import { logger } from "@/lib/logger";
import type { PrismaClient } from "@/lib/prisma/generated/client";
import { decryptCredential } from "./credentialEncryption";
import { MessageQueueService } from "./messageQueue";
import { MetaWhatsAppApiClient } from "./metaWhatsAppApiClient";
import { RateLimiter } from "./rateLimiter";

export class MessageWorker {
    private isRunning = false;
    private queueService: MessageQueueService;
    private rateLimiter: RateLimiter;
    private apiClient: MetaWhatsAppApiClient;
    private readonly MAX_RETRIES = 3;
    private readonly POLL_INTERVAL_MS = 1000;

    constructor(private prisma: PrismaClient) {
        this.queueService = new MessageQueueService(prisma);
        this.rateLimiter = new RateLimiter();
        this.apiClient = new MetaWhatsAppApiClient();
    }

    /**
     * Start the worker
     */
    start(): void {
        if (this.isRunning) {
            logger.warn('Message worker already running');
            return;
        }

        this.isRunning = true;
        logger.info('Message worker started');
        this.processLoop();
    }

    /**
     * Stop the worker
     */
    stop(): void {
        this.isRunning = false;
        logger.info('Message worker stopped');
    }

    /**
     * Main processing loop
     */
    private async processLoop(): Promise<void> {
        while (this.isRunning) {
            try {
                await this.processMessages();
            } catch (error) {
                logger.error('Error in message worker loop', { error });
            }

            // Wait before next poll
            await this.sleep(this.POLL_INTERVAL_MS);
        }
    }

    /**
     * Process pending messages
     * Requirements: 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 8.3
     */
    private async processMessages(): Promise<void> {
        // Get next batch of messages
        const messages = await this.queueService.getNextMessages(10);

        for (const message of messages) {
            try {
                // Check rate limit
                const rateLimitResult = this.rateLimiter.canSend(message.gymId);
                if (!rateLimitResult.allowed) {
                    logger.debug('Rate limit exceeded, skipping message', {
                        messageId: message.id,
                        gymId: message.gymId,
                        retryAfter: rateLimitResult.retryAfter,
                    });
                    continue;
                }

                // Get gym credentials
                const credentials = await this.getGymCredentials(message.gymId);
                if (!credentials) {
                    await this.queueService.updateMessageStatus(message.id, 'FAILED', {
                        errorMessage: 'Gym credentials not found',
                    });
                    continue;
                }

                // Update status to SENDING
                await this.queueService.updateMessageStatus(message.id, 'SENDING');

                // Send message
                const result = await this.apiClient.sendTemplateMessage(
                    credentials.phoneId,
                    credentials.systemToken,
                    message.recipientPhone,
                    message.templateId || 'default',
                    'en',
                    message.variables
                );

                if (result.success) {
                    // Mark as sent
                    await this.queueService.updateMessageStatus(message.id, 'SENT', {
                        metaMessageId: result.phone, // Meta returns phone in success
                    });

                    logger.info('Message sent successfully', {
                        messageId: message.id,
                        recipientPhone: message.recipientPhone,
                    });
                } else {
                    // Handle failure
                    await this.handleFailure(message.id, message.retryCount, result.error || 'Unknown error');
                }
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                await this.handleFailure(message.id, message.retryCount, errorMessage);
            }
        }
    }

    /**
     * Handle message sending failure
     * Requirements: 7.7, 8.3
     */
    private async handleFailure(
        messageId: string,
        retryCount: number,
        errorMessage: string
    ): Promise<void> {
        // Check if it's a 429 error (rate limit)
        const is429Error = errorMessage.includes('429') || errorMessage.includes('Too Many Requests');

        if (retryCount < this.MAX_RETRIES) {
            // Schedule retry with exponential backoff
            await this.queueService.scheduleRetry(messageId, retryCount);

            logger.warn('Message failed, scheduled for retry', {
                messageId,
                retryCount: retryCount + 1,
                errorMessage,
                is429Error,
            });
        } else {
            // Max retries exceeded, mark as failed
            await this.queueService.updateMessageStatus(messageId, 'FAILED', {
                errorMessage: `Max retries exceeded: ${errorMessage}`,
            });

            logger.error('Message failed permanently', {
                messageId,
                errorMessage,
            });
        }
    }

    /**
     * Get decrypted credentials for a gym
     * Requirements: 7.3, 7.4
     */
    private async getGymCredentials(gymId: string): Promise<{
        wabaId: string;
        phoneId: string;
        systemToken: string;
    } | null> {
        const gym = await this.prisma.gym.findUnique({
            where: { id: gymId },
            include: {
                creator: {
                    select: {
                        officialWhatsappWABAId: true,
                        officialWhatsappPhoneId: true,
                        officialWhatsappSystemToken: true,
                    }
                }
            }
        });

        if (!gym || !gym.creator ||
            !gym.creator.officialWhatsappWABAId ||
            !gym.creator.officialWhatsappPhoneId ||
            !gym.creator.officialWhatsappSystemToken) {
            return null;
        }

        return {
            wabaId: decryptCredential(gym.creator.officialWhatsappWABAId as any),
            phoneId: decryptCredential(gym.creator.officialWhatsappPhoneId as any),
            systemToken: decryptCredential(gym.creator.officialWhatsappSystemToken as any),
        };
    }

    /**
     * Sleep utility
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
