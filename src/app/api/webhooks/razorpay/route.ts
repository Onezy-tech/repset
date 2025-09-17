/**
 * Razorpay Webhook Handler
 * Processes webhook events from Razorpay for subscription and payment updates
 * Implements requirements 5.1, 5.2, 5.3, 5.4, 10.1, 10.2, 10.3, 10.4
 */

import { withWebhookErrorHandling } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { RazorpayWebhookEvent, RazorpayWebhookEventType } from "@/lib/services/razorpay";
import { WebhookProcessingStatus, webhookAuditService } from "@/server/services/platform/webhookAuditService";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../db";
import { webhookRateLimiter } from "../../../../lib/middleware/rateLimiter";
import { createAuditLogger } from "../../../../lib/security/auditLogger";
import { razorpayWebhookSecurity } from "../../../../lib/security/webhookSecurity";
import { webhookProcessorService } from "../../../../server/services/platform";

// Configure the route segment to handle raw body
export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * POST handler for Razorpay webhook events
 * Verifies webhook signature and processes events with enhanced security
 */
export const POST = withWebhookErrorHandling(async (req: NextRequest) => {
    const startTime = Date.now();
    const auditLogger = createAuditLogger(prisma);
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';

    try {
        // Apply rate limiting (Requirement 10.1)
        const rateLimitResponse = await webhookRateLimiter(req, async () => {
            return NextResponse.json({ success: true });
        });

        if (rateLimitResponse.status === 429) {
            // Log rate limit violation
            await auditLogger.logSecurityEvent({
                action: 'WEBHOOK_RATE_LIMIT_EXCEEDED',
                resource: 'WEBHOOK',
                result: 'DENIED',
                reason: 'Rate limit exceeded',
                ipAddress: ip,
                userAgent,
                severity: 'MEDIUM'
            });

            return rateLimitResponse;
        }

        // Read raw body and headers
        const body = await req.text();
        const signature = req.headers.get("x-razorpay-signature");
        const timestamp = req.headers.get("x-razorpay-timestamp");

        if (!signature) {
            logger.warn("Missing Razorpay webhook signature", {
                headers: Object.fromEntries(req.headers.entries())
            });

            await auditLogger.logSecurityEvent({
                action: 'WEBHOOK_MISSING_SIGNATURE',
                resource: 'WEBHOOK',
                result: 'DENIED',
                reason: 'Missing webhook signature',
                ipAddress: ip,
                userAgent,
                severity: 'HIGH'
            });

            return NextResponse.json(
                { success: false, error: "Missing webhook signature" },
                { status: 400 }
            );
        }

        // Enhanced signature verification (Requirements 5.1, 10.2, 10.3)
        const signatureValidation = razorpayWebhookSecurity.verifySignature(body, signature, timestamp || undefined);

        if (!signatureValidation.isValid) {
            logger.error("Invalid Razorpay webhook signature", {
                signatureProvided: !!signature,
                bodyLength: body.length,
                error: signatureValidation.error
            });

            // Track suspicious activity
            const isSuspicious = razorpayWebhookSecurity.trackSuspiciousActivity(ip, 'INVALID_SIGNATURE');

            // Log security event for audit
            await auditLogger.logSecurityEvent({
                action: 'WEBHOOK_INVALID_SIGNATURE',
                resource: 'WEBHOOK',
                result: 'DENIED',
                reason: signatureValidation.error,
                ipAddress: ip,
                userAgent,
                severity: isSuspicious ? 'CRITICAL' : 'HIGH',
                metadata: {
                    signatureProvided: !!signature,
                    bodyLength: body.length,
                    suspiciousActivity: isSuspicious
                }
            });

            // Log to webhook audit service for backward compatibility
            await webhookAuditService.logSecurityEvent({
                event: "INVALID_SIGNATURE",
                source: "razorpay",
                details: {
                    signatureProvided: !!signature,
                    bodyLength: body.length,
                    ip,
                    suspiciousActivity: isSuspicious
                }
            });

            return NextResponse.json(
                { success: false, error: "Invalid webhook signature" },
                { status: 401 }
            );
        }

        // Parse webhook event
        let webhookEvent: RazorpayWebhookEvent;
        try {
            webhookEvent = JSON.parse(body);
        } catch (parseError) {
            logger.error("Failed to parse Razorpay webhook body", {
                error: parseError,
                bodyLength: body.length
            });

            await auditLogger.logSecurityEvent({
                action: 'WEBHOOK_PARSE_ERROR',
                resource: 'WEBHOOK',
                result: 'FAILURE',
                reason: 'Invalid webhook payload',
                ipAddress: ip,
                userAgent,
                severity: 'MEDIUM',
                metadata: {
                    bodyLength: body.length,
                    parseError: parseError instanceof Error ? parseError.message : String(parseError)
                }
            });

            return NextResponse.json(
                { success: false, error: "Invalid webhook payload" },
                { status: 400 }
            );
        }

        // Validate payload structure (Requirement 10.2)
        const requiredFields = ['event', 'account_id', 'entity'];
        const payloadValidation = razorpayWebhookSecurity.validatePayload(webhookEvent, requiredFields);

        if (!payloadValidation.isValid) {
            logger.error("Invalid webhook payload structure", {
                error: payloadValidation.error,
                eventType: webhookEvent.event
            });

            await auditLogger.logSecurityEvent({
                action: 'WEBHOOK_INVALID_PAYLOAD',
                resource: 'WEBHOOK',
                result: 'DENIED',
                reason: payloadValidation.error,
                ipAddress: ip,
                userAgent,
                severity: 'MEDIUM',
                metadata: {
                    eventType: webhookEvent.event,
                    availableFields: Object.keys(webhookEvent)
                }
            });

            return NextResponse.json(
                { success: false, error: payloadValidation.error },
                { status: 400 }
            );
        }

        // Log webhook event for audit (Requirement 5.4)
        const auditLogId = await webhookAuditService.logWebhookEvent({
            source: "razorpay",
            eventType: webhookEvent.event,
            payload: webhookEvent,
            signature,
            processingStatus: WebhookProcessingStatus.PROCESSING,
            ip
        });

        // Enhanced audit logging
        const entityId = webhookEvent.payload.payment?.entity?.id ||
            webhookEvent.payload.subscription?.entity?.id ||
            webhookEvent.payload.order?.entity?.id;

        const enhancedAuditId = await auditLogger.logWebhookEvent({
            source: "razorpay",
            eventType: webhookEvent.event,
            eventId: entityId,
            processingResult: 'SUCCESS',
            ipAddress: ip,
            metadata: {
                accountId: webhookEvent.account_id,
                entityType: webhookEvent.entity,
                timestamp: signatureValidation.timestamp
            }
        });

        logger.info("Processing Razorpay webhook event", {
            eventType: webhookEvent.event,
            accountId: webhookEvent.account_id,
            auditLogId,
            enhancedAuditId
        });

        // Process the webhook event based on type (Requirements 5.2, 5.3)
        const result = await processWebhookEvent(webhookEvent);

        // Update audit logs with success
        await webhookAuditService.updateWebhookEventStatus(auditLogId, {
            processingStatus: WebhookProcessingStatus.SUCCESS,
            result,
            processingTimeMs: Date.now() - startTime
        });

        await auditLogger.logWebhookEvent({
            source: "razorpay",
            eventType: webhookEvent.event,
            eventId: entityId,
            processingResult: 'SUCCESS',
            processingTimeMs: Date.now() - startTime,
            ipAddress: ip,
            metadata: {
                result,
                auditLogId
            }
        });

        logger.info("Razorpay webhook processed successfully", {
            eventType: webhookEvent.event,
            auditLogId,
            enhancedAuditId,
            processingTimeMs: Date.now() - startTime
        });

        return NextResponse.json({
            success: true,
            eventType: webhookEvent.event,
            auditLogId,
            processingTimeMs: Date.now() - startTime
        });

    } catch (error) {
        const processingTimeMs = Date.now() - startTime;

        logger.error("Failed to process Razorpay webhook", {
            error: error instanceof Error ? error.message : error,
            processingTimeMs
        });

        // Enhanced error logging
        try {
            await auditLogger.logWebhookEvent({
                source: "razorpay",
                eventType: "PROCESSING_ERROR",
                processingResult: 'FAILURE',
                processingTimeMs,
                error: error instanceof Error ? error.message : String(error),
                ipAddress: ip,
                metadata: {
                    userAgent
                }
            });

            // Backward compatibility logging
            await webhookAuditService.logWebhookProcessingError({
                source: "razorpay",
                error: error instanceof Error ? error.message : String(error),
                processingTimeMs
            });
        } catch (auditError) {
            logger.error("Failed to log webhook processing error", { auditError });
        }

        // Re-throw to let the error handler deal with it
        throw error;
    }
});

/**
 * Process webhook event based on event type
 * Implements event processing for subscription status changes (Requirement 5.2)
 * and payment success/failure handlers (Requirement 5.3)
 */
async function processWebhookEvent(event: RazorpayWebhookEvent): Promise<any> {
    switch (event.event) {
        // Subscription Events (Requirement 5.2)
        case RazorpayWebhookEventType.SUBSCRIPTION_ACTIVATED:
            return await webhookProcessorService.handleSubscriptionActivated(event);

        case RazorpayWebhookEventType.SUBSCRIPTION_CHARGED:
            return await webhookProcessorService.handleSubscriptionCharged(event);

        case RazorpayWebhookEventType.SUBSCRIPTION_COMPLETED:
            return await webhookProcessorService.handleSubscriptionCompleted(event);

        case RazorpayWebhookEventType.SUBSCRIPTION_UPDATED:
            return await webhookProcessorService.handleSubscriptionUpdated(event);

        case RazorpayWebhookEventType.SUBSCRIPTION_PAUSED:
            return await webhookProcessorService.handleSubscriptionPaused(event);

        case RazorpayWebhookEventType.SUBSCRIPTION_RESUMED:
            return await webhookProcessorService.handleSubscriptionResumed(event);

        case RazorpayWebhookEventType.SUBSCRIPTION_CANCELLED:
            return await webhookProcessorService.handleSubscriptionCancelled(event);

        case RazorpayWebhookEventType.SUBSCRIPTION_PENDING:
            return await webhookProcessorService.handleSubscriptionPending(event);

        case RazorpayWebhookEventType.SUBSCRIPTION_HALTED:
            return await webhookProcessorService.handleSubscriptionHalted(event);

        // Payment Events (Requirement 5.3)
        case RazorpayWebhookEventType.PAYMENT_AUTHORIZED:
            return await webhookProcessorService.handlePaymentAuthorized(event);

        case RazorpayWebhookEventType.PAYMENT_CAPTURED:
            return await webhookProcessorService.handlePaymentCaptured(event);

        case RazorpayWebhookEventType.PAYMENT_FAILED:
            return await webhookProcessorService.handlePaymentFailed(event);

        case RazorpayWebhookEventType.ORDER_PAID:
            return await webhookProcessorService.handleOrderPaid(event);

        default:
            logger.info("Unhandled Razorpay webhook event type", {
                eventType: event.event,
                accountId: event.account_id
            });

            return {
                handled: false,
                eventType: event.event,
                message: "Event type not handled"
            };
    }
}