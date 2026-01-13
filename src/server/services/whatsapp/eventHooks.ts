/**
 * Event Hooks Integration
 * 
 * Provides helper functions to trigger WhatsApp notifications from various parts of the application
 * Requirements: 5.5, 6.1, 6.5
 * 
 * Usage:
 * Import these functions in your payment, subscription, and invitation code
 * and call them after successful operations.
 */

import type { PrismaClient } from "@/lib/prisma/generated/client";
import { EventProcessor } from "./eventProcessor";

/**
 * Trigger WhatsApp notification for payment received
 * 
 * Call this after a payment is successfully processed
 * 
 * @example
 * ```typescript
 * // In your payment processing code
 * await triggerPaymentReceivedNotification(prisma, {
 *   gymId: payment.gymId,
 *   paymentId: payment.id,
 *   recipientPhone: member.phone,
 * });
 * ```
 */
export async function triggerPaymentReceivedNotification(
    prisma: PrismaClient,
    params: {
        gymId: string;
        paymentId: string;
        recipientPhone: string;
    }
) {
    const processor = new EventProcessor(prisma);
    return processor.processEvent({
        eventType: 'PAYMENT_RECEIVED',
        gymId: params.gymId,
        paymentId: params.paymentId,
        recipientPhone: params.recipientPhone,
    });
}

/**
 * Trigger WhatsApp notification for subscription renewal
 * 
 * Call this after a subscription is successfully renewed
 * 
 * @example
 * ```typescript
 * // In your subscription renewal code
 * await triggerSubscriptionRenewalNotification(prisma, {
 *   gymId: subscription.gymId,
 *   subscriptionId: subscription.id,
 *   memberId: subscription.memberId,
 *   recipientPhone: member.phone,
 * });
 * ```
 */
export async function triggerSubscriptionRenewalNotification(
    prisma: PrismaClient,
    params: {
        gymId: string;
        subscriptionId: string;
        memberId: string;
        recipientPhone: string;
    }
) {
    const processor = new EventProcessor(prisma);
    return processor.processEvent({
        eventType: 'SUBSCRIPTION_RENEWAL',
        gymId: params.gymId,
        subscriptionId: params.subscriptionId,
        memberId: params.memberId,
        recipientPhone: params.recipientPhone,
    });
}

/**
 * Trigger WhatsApp notification for membership expiry (72 hours before)
 * 
 * Call this from a cron job that checks for expiring memberships
 * 
 * @example
 * ```typescript
 * // In your membership expiry check cron job
 * const expiringMemberships = await prisma.membership.findMany({
 *   where: {
 *     expiryDate: {
 *       gte: new Date(Date.now() + 71 * 60 * 60 * 1000),
 *       lte: new Date(Date.now() + 72 * 60 * 60 * 1000),
 *     }
 *   }
 * });
 * 
 * for (const membership of expiringMemberships) {
 *   await triggerMembershipExpiryNotification(prisma, {
 *     gymId: membership.gymId,
 *     memberId: membership.memberId,
 *     expiryDate: membership.expiryDate,
 *     recipientPhone: membership.member.phone,
 *   });
 * }
 * ```
 */
export async function triggerMembershipExpiryNotification(
    prisma: PrismaClient,
    params: {
        gymId: string;
        memberId: string;
        expiryDate: Date;
        recipientPhone: string;
    }
) {
    const processor = new EventProcessor(prisma);
    return processor.processMembershipExpiry(
        params.gymId,
        params.memberId,
        params.expiryDate,
        params.recipientPhone
    );
}

/**
 * Trigger WhatsApp notification for member invitation
 * 
 * Call this after a member invitation is sent
 * 
 * @example
 * ```typescript
 * // In your member invitation code
 * await triggerMemberInvitationNotification(prisma, {
 *   gymId: gym.id,
 *   inviteId: invite.id,
 *   recipientPhone: invite.phone,
 * });
 * ```
 */
export async function triggerMemberInvitationNotification(
    prisma: PrismaClient,
    params: {
        gymId: string;
        inviteId: string;
        recipientPhone: string;
    }
) {
    const processor = new EventProcessor(prisma);
    return processor.processEvent({
        eventType: 'MEMBER_INVITATION',
        gymId: params.gymId,
        inviteId: params.inviteId,
        recipientPhone: params.recipientPhone,
    });
}

/**
 * Trigger WhatsApp notification for staff invitation
 * 
 * Call this after a staff invitation is sent
 * 
 * @example
 * ```typescript
 * // In your staff invitation code
 * await triggerStaffInvitationNotification(prisma, {
 *   gymId: gym.id,
 *   inviteId: invite.id,
 *   recipientPhone: invite.phone,
 * });
 * ```
 */
export async function triggerStaffInvitationNotification(
    prisma: PrismaClient,
    params: {
        gymId: string;
        inviteId: string;
        recipientPhone: string;
    }
) {
    const processor = new EventProcessor(prisma);
    return processor.processEvent({
        eventType: 'STAFF_INVITATION',
        gymId: params.gymId,
        inviteId: params.inviteId,
        recipientPhone: params.recipientPhone,
    });
}

/**
 * Batch trigger notifications for multiple events
 * 
 * Useful for processing multiple events at once (e.g., bulk payment processing)
 * 
 * @example
 * ```typescript
 * await batchTriggerNotifications(prisma, [
 *   {
 *     eventType: 'PAYMENT_RECEIVED',
 *     gymId: 'gym1',
 *     paymentId: 'payment1',
 *     recipientPhone: '+919876543210',
 *   },
 *   {
 *     eventType: 'PAYMENT_RECEIVED',
 *     gymId: 'gym1',
 *     paymentId: 'payment2',
 *     recipientPhone: '+919876543211',
 *   },
 * ]);
 * ```
 */
export async function batchTriggerNotifications(
    prisma: PrismaClient,
    events: Array<{
        eventType: 'PAYMENT_RECEIVED' | 'SUBSCRIPTION_RENEWAL' | 'MEMBERSHIP_EXPIRY' | 'MEMBER_INVITATION' | 'STAFF_INVITATION';
        gymId: string;
        recipientPhone: string;
        paymentId?: string;
        subscriptionId?: string;
        memberId?: string;
        inviteId?: string;
        expiryDate?: Date;
    }>
) {
    const processor = new EventProcessor(prisma);
    const results = [];

    for (const event of events) {
        if (event.eventType === 'MEMBERSHIP_EXPIRY' && event.expiryDate && event.memberId) {
            results.push(
                await processor.processMembershipExpiry(
                    event.gymId,
                    event.memberId,
                    event.expiryDate,
                    event.recipientPhone
                )
            );
        } else {
            results.push(
                await processor.processEvent({
                    eventType: event.eventType,
                    gymId: event.gymId,
                    recipientPhone: event.recipientPhone,
                    paymentId: event.paymentId,
                    subscriptionId: event.subscriptionId,
                    memberId: event.memberId,
                    inviteId: event.inviteId,
                })
            );
        }
    }

    return results;
}
