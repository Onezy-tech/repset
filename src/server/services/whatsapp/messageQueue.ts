/**
 * Message Queue Service
 * 
 * Manages WhatsApp message queue and status updates
 * Requirements: 7.1, 7.5, 7.6
 */

import type { MessageStatus, PrismaClient } from "@/lib/prisma/generated/client";

export interface QueueMessageInput {
    gymId: string;
    recipientPhone: string;
    templateId?: string;
    messageBody: string;
    variables?: Record<string, string>;
}

export interface QueuedMessage {
    id: string;
    gymId: string;
    recipientPhone: string;
    templateId?: string;
    messageBody: string;
    variables?: Record<string, string>;
    status: MessageStatus;
    retryCount: number;
    scheduledAt: Date;
}

/**
 * Message Queue Service
 */
export class MessageQueueService {
    constructor(private prisma: PrismaClient) { }

    /**
     * Queue a message for sending
     * Requirements: 7.1
     */
    async queueMessage(input: QueueMessageInput): Promise<{ success: boolean; messageId: string }> {
        const message = await this.prisma.whatsAppMessage.create({
            data: {
                gymId: input.gymId,
                recipientPhone: input.recipientPhone,
                templateId: input.templateId,
                messageBody: input.messageBody,
                variables: input.variables || {},
                status: 'PENDING',
                retryCount: 0,
            }
        });

        return {
            success: true,
            messageId: message.id,
        };
    }

    /**
     * Get next pending messages to process
     * Requirements: 7.1
     */
    async getNextMessages(limit: number = 10): Promise<QueuedMessage[]> {
        const messages = await this.prisma.whatsAppMessage.findMany({
            where: {
                status: 'PENDING',
                scheduledAt: {
                    lte: new Date(),
                }
            },
            orderBy: {
                scheduledAt: 'asc',
            },
            take: limit,
        });

        return messages.map(msg => ({
            id: msg.id,
            gymId: msg.gymId,
            recipientPhone: msg.recipientPhone,
            templateId: msg.templateId || undefined,
            messageBody: msg.messageBody,
            variables: (msg.variables as Record<string, string>) || undefined,
            status: msg.status,
            retryCount: msg.retryCount,
            scheduledAt: msg.scheduledAt,
        }));
    }

    /**
     * Update message status
     * Requirements: 7.5, 7.6
     */
    async updateMessageStatus(
        messageId: string,
        status: MessageStatus,
        options?: {
            metaMessageId?: string;
            errorMessage?: string;
            incrementRetry?: boolean;
        }
    ): Promise<void> {
        const updateData: any = {
            status,
            updatedAt: new Date(),
        };

        if (options?.metaMessageId) {
            updateData.metaMessageId = options.metaMessageId;
        }

        if (options?.errorMessage) {
            updateData.errorMessage = options.errorMessage;
        }

        if (options?.incrementRetry) {
            updateData.retryCount = {
                increment: 1,
            };
        }

        if (status === 'SENT') {
            updateData.sentAt = new Date();
        } else if (status === 'DELIVERED') {
            updateData.deliveredAt = new Date();
        } else if (status === 'READ') {
            updateData.readAt = new Date();
        }

        await this.prisma.whatsAppMessage.update({
            where: { id: messageId },
            data: updateData,
        });
    }

    /**
     * Schedule message retry with exponential backoff
     * Requirements: 7.7
     */
    async scheduleRetry(messageId: string, retryCount: number): Promise<void> {
        // Exponential backoff: 1s, 2s, 4s, 8s, etc.
        const delaySeconds = Math.pow(2, retryCount);
        const scheduledAt = new Date(Date.now() + delaySeconds * 1000);

        await this.prisma.whatsAppMessage.update({
            where: { id: messageId },
            data: {
                status: 'PENDING',
                scheduledAt,
                retryCount: {
                    increment: 1,
                },
            }
        });
    }

    /**
     * Get message by ID
     */
    async getMessage(messageId: string): Promise<QueuedMessage | null> {
        const message = await this.prisma.whatsAppMessage.findUnique({
            where: { id: messageId },
        });

        if (!message) return null;

        return {
            id: message.id,
            gymId: message.gymId,
            recipientPhone: message.recipientPhone,
            templateId: message.templateId || undefined,
            messageBody: message.messageBody,
            variables: (message.variables as Record<string, string>) || undefined,
            status: message.status,
            retryCount: message.retryCount,
            scheduledAt: message.scheduledAt,
        };
    }
}
