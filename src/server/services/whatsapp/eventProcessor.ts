/**
 * Event Processing Service
 * 
 * Processes gym events and queues WhatsApp messages
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7
 */

import type { GymEventType, PrismaClient } from "@/lib/prisma/generated/client";
import { processEventSubstitution, type EventData } from "./variableSubstitution";

export interface ProcessEventInput {
    eventType: GymEventType;
    gymId: string;
    memberId?: string;
    staffId?: string;
    paymentId?: string;
    subscriptionId?: string;
    inviteId?: string;
    recipientPhone: string;
}

export interface ProcessEventResult {
    success: boolean;
    messageId?: string;
    error?: string;
    skipped?: boolean;
    skipReason?: string;
}

/**
 * Check if membership expiry should trigger notification (72 hours before)
 * Requirements: 6.5
 */
export function shouldTriggerMembershipExpiry(expiryDate: Date): boolean {
    const now = new Date();
    const hoursUntilExpiry = (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Trigger between 72 and 71 hours before expiry
    return hoursUntilExpiry <= 72 && hoursUntilExpiry > 71;
}

/**
 * Event Processor Service
 */
export class EventProcessor {
    constructor(private prisma: PrismaClient) { }

    /**
     * Process an event and queue message if trigger exists
     * Requirements: 6.1, 6.2, 6.3, 6.4, 6.7
     */
    async processEvent(input: ProcessEventInput): Promise<ProcessEventResult> {
        try {
            // Check if official WhatsApp is configured for this gym
            const gym = await this.prisma.gym.findUnique({
                where: { id: input.gymId },
                include: {
                    creator: {
                        select: {
                            officialWhatsappWABAId: true,
                            officialWhatsappPhoneId: true,
                            officialWhatsappSystemToken: true,
                            whatsappMethod: true,
                        }
                    }
                }
            });

            if (!gym || !gym.creator) {
                return {
                    success: false,
                    error: 'Gym or creator not found',
                };
            }

            // Skip if official WhatsApp not configured
            if (gym.creator.whatsappMethod !== 'OFFICIAL' ||
                !gym.creator.officialWhatsappWABAId ||
                !gym.creator.officialWhatsappPhoneId ||
                !gym.creator.officialWhatsappSystemToken) {
                return {
                    success: true,
                    skipped: true,
                    skipReason: 'Official WhatsApp not configured for this gym',
                };
            }

            // Look up event trigger
            const eventTrigger = await this.prisma.eventTrigger.findUnique({
                where: {
                    gymId_eventType: {
                        gymId: input.gymId,
                        eventType: input.eventType,
                    }
                },
                include: {
                    template: true,
                }
            });

            if (!eventTrigger) {
                return {
                    success: true,
                    skipped: true,
                    skipReason: `No event trigger configured for ${input.eventType}`,
                };
            }

            if (!eventTrigger.enabled) {
                return {
                    success: true,
                    skipped: true,
                    skipReason: 'Event trigger is disabled',
                };
            }

            if (eventTrigger.template.status !== 'APPROVED') {
                return {
                    success: false,
                    error: 'Template is not approved',
                };
            }

            // Extract event data and substitute variables
            const eventData: EventData = {
                eventType: input.eventType,
                gymId: input.gymId,
                memberId: input.memberId,
                staffId: input.staffId,
                paymentId: input.paymentId,
                subscriptionId: input.subscriptionId,
                inviteId: input.inviteId,
            };

            const substitutionResult = await processEventSubstitution(
                this.prisma,
                eventData,
                eventTrigger.template.bodyText,
                eventTrigger.variableMapping as Record<string, string>
            );

            if (!substitutionResult.success) {
                return {
                    success: false,
                    error: substitutionResult.error,
                };
            }

            // Queue message
            const message = await this.prisma.whatsAppMessage.create({
                data: {
                    gymId: input.gymId,
                    recipientPhone: input.recipientPhone,
                    templateId: eventTrigger.templateId,
                    messageBody: substitutionResult.messageBody!,
                    variables: eventTrigger.variableMapping as any,
                    status: 'PENDING',
                }
            });

            return {
                success: true,
                messageId: message.id,
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }

    /**
     * Process membership expiry event with timing check
     * Requirements: 6.5
     */
    async processMembershipExpiry(
        gymId: string,
        memberId: string,
        expiryDate: Date,
        recipientPhone: string
    ): Promise<ProcessEventResult> {
        // Check if we should trigger notification (72 hours before)
        if (!shouldTriggerMembershipExpiry(expiryDate)) {
            return {
                success: true,
                skipped: true,
                skipReason: 'Not within 72-hour notification window',
            };
        }

        return this.processEvent({
            eventType: 'MEMBERSHIP_EXPIRY',
            gymId,
            memberId,
            recipientPhone,
        });
    }
}
