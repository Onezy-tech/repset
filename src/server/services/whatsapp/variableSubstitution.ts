/**
 * Variable Substitution Service
 * 
 * Handles substitution of event data into template variables
 * Requirements: 6.2, 6.3, 9.1, 9.2
 */

import type { GymEventType, PrismaClient } from "@/lib/prisma/generated/client";
import { validateVariableValues } from "./templateValidation";

export interface EventData {
    eventType: GymEventType;
    gymId: string;
    memberId?: string;
    staffId?: string;
    paymentId?: string;
    subscriptionId?: string;
    inviteId?: string;
}

export interface SubstitutionResult {
    success: boolean;
    messageBody?: string;
    error?: string;
    missingVariables?: string[];
}

/**
 * Extract event data from database based on event type
 * Requirements: 6.2
 */
export async function extractEventData(
    prisma: PrismaClient,
    eventData: EventData
): Promise<Record<string, string>> {
    const data: Record<string, string> = {};

    try {
        switch (eventData.eventType) {
            case 'MEMBERSHIP_EXPIRY': {
                if (!eventData.memberId) {
                    throw new Error('Member ID required for MEMBERSHIP_EXPIRY event');
                }

                // Get member and subscription details
                const member = await prisma.user.findUnique({
                    where: { id: eventData.memberId },
                    select: {
                        name: true,
                        email: true,
                        phone: true,
                    }
                });

                const gym = await prisma.gym.findUnique({
                    where: { id: eventData.gymId },
                    select: {
                        name: true,
                        phone: true,
                        email: true,
                    }
                });

                if (member) {
                    data.memberName = member.name || '';
                    data.memberEmail = member.email || '';
                    data.memberPhone = member.phone || '';
                }

                if (gym) {
                    data.gymName = gym.name || '';
                    data.gymPhone = gym.phone || '';
                    data.gymEmail = gym.email || '';
                }

                break;
            }

            case 'PAYMENT_RECEIVED': {
                if (!eventData.paymentId) {
                    throw new Error('Payment ID required for PAYMENT_RECEIVED event');
                }

                // Get payment details
                const payment = await prisma.payment.findUnique({
                    where: { id: eventData.paymentId },
                    include: {
                        user: {
                            select: {
                                name: true,
                                email: true,
                                phone: true,
                            }
                        },
                        gym: {
                            select: {
                                name: true,
                            }
                        }
                    }
                });

                if (payment && payment.user && payment.gym) {
                    data.memberName = payment.user.name || '';
                    data.memberEmail = payment.user.email || '';
                    data.memberPhone = payment.user.phone || '';
                    data.amount = payment.amount.toString();
                    data.paymentDate = payment.createdAt.toLocaleDateString();
                    data.gymName = payment.gym.name || '';
                }

                break;
            }

            case 'SUBSCRIPTION_RENEWAL': {
                if (!eventData.subscriptionId) {
                    throw new Error('Subscription ID required for SUBSCRIPTION_RENEWAL event');
                }

                // Get subscription details
                const subscription = await prisma.gymSubscription.findUnique({
                    where: { id: eventData.subscriptionId },
                    include: {
                        memberProfile: {
                            include: {
                                user: {
                                    select: {
                                        name: true,
                                        email: true,
                                        phone: true,
                                    }
                                }
                            }
                        },
                        plan: {
                            include: {
                                gym: {
                                    select: {
                                        name: true,
                                    }
                                }
                            }
                        }
                    }
                });

                if (subscription && subscription.memberProfile && subscription.memberProfile.user && subscription.plan && subscription.plan.gym) {
                    data.memberName = subscription.memberProfile.user.name || '';
                    data.memberEmail = subscription.memberProfile.user.email || '';
                    data.memberPhone = subscription.memberProfile.user.phone || '';
                    data.planName = subscription.plan.name || '';
                    data.planPrice = subscription.plan.price.toString();
                    data.renewalDate = subscription.currentPeriodEnd?.toLocaleDateString() || '';
                    data.gymName = subscription.plan.gym.name || '';
                }

                break;
            }

            case 'MEMBER_INVITATION': {
                if (!eventData.inviteId) {
                    throw new Error('Invite ID required for MEMBER_INVITATION event');
                }

                // Get member invite details
                const invite = await prisma.memberInvite.findUnique({
                    where: { id: eventData.inviteId },
                    include: {
                        gym: {
                            select: {
                                name: true,
                                phone: true,
                                email: true,
                            }
                        }
                    }
                });

                if (invite) {
                    data.inviteeName = invite.name || '';
                    data.inviteeEmail = invite.email || '';
                    data.inviteePhone = invite.phone || '';
                    data.gymName = invite.gym.name || '';
                    data.gymPhone = invite.gym.phone || '';
                    data.gymEmail = invite.gym.email || '';
                }

                break;
            }

            case 'STAFF_INVITATION': {
                if (!eventData.inviteId) {
                    throw new Error('Invite ID required for STAFF_INVITATION event');
                }

                // Get staff invite details
                const invite = await prisma.staffInvite.findUnique({
                    where: { id: eventData.inviteId },
                    include: {
                        gym: {
                            select: {
                                name: true,
                                phone: true,
                                email: true,
                            }
                        }
                    }
                });

                if (invite) {
                    data.inviteeName = invite.name || '';
                    data.inviteeEmail = invite.email || '';
                    data.inviteePhone = invite.phone || '';
                    data.gymName = invite.gym.name || '';
                    data.gymPhone = invite.gym.phone || '';
                    data.gymEmail = invite.gym.email || '';
                }

                break;
            }

            default:
                throw new Error(`Unsupported event type: ${eventData.eventType}`);
        }

        return data;
    } catch (error) {
        throw new Error(
            `Failed to extract event data: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
    }
}

/**
 * Substitute variables in template body with actual values
 * Requirements: 6.3, 9.1, 9.2
 */
export function substituteVariables(
    templateBody: string,
    variableMapping: Record<string, string>,
    eventData: Record<string, string>
): SubstitutionResult {
    try {
        // Build variables object for validation
        const variables: Record<string, string> = {};
        const requiredVariables: string[] = [];

        // Extract variable placeholders from template
        const placeholderRegex = /\{\{(\d+)\}\}/g;
        const matches = [...templateBody.matchAll(placeholderRegex)];

        for (const match of matches) {
            const variableNumber = match[1];
            if (!variableNumber) continue;

            requiredVariables.push(variableNumber);

            // Get field name from mapping
            const fieldName = variableMapping[variableNumber];
            if (!fieldName) {
                return {
                    success: false,
                    error: `No mapping found for variable {{${variableNumber}}}`,
                    missingVariables: [variableNumber],
                };
            }

            // Get value from event data
            const value = eventData[fieldName];
            if (value === undefined || value === null) {
                return {
                    success: false,
                    error: `No data found for field '${fieldName}' (variable {{${variableNumber}}})`,
                    missingVariables: [variableNumber],
                };
            }

            variables[variableNumber] = value;
        }

        // Validate variable values
        const validation = validateVariableValues(variables, requiredVariables);
        if (!validation.isValid) {
            return {
                success: false,
                error: `Variable validation failed: ${validation.errors.join(', ')}`,
                missingVariables: requiredVariables,
            };
        }

        // Perform substitution
        let messageBody = templateBody;
        for (const [variableNumber, value] of Object.entries(variables)) {
            const placeholder = `{{${variableNumber}}}`;
            messageBody = messageBody.replace(new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
        }

        return {
            success: true,
            messageBody,
        };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error during substitution',
        };
    }
}

/**
 * Process event and substitute variables in template
 * Requirements: 6.2, 6.3, 9.1, 9.2
 */
export async function processEventSubstitution(
    prisma: PrismaClient,
    eventData: EventData,
    templateBody: string,
    variableMapping: Record<string, string>
): Promise<SubstitutionResult> {
    try {
        // Extract event data from database
        const extractedData = await extractEventData(prisma, eventData);

        // Substitute variables
        return substituteVariables(templateBody, variableMapping, extractedData);
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error during event processing',
        };
    }
}
