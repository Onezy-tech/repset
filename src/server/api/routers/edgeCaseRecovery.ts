/**
 * Edge Case Recovery tRPC Router
 * API endpoints for edge case handling and recovery operations
 * Requirements: 10.1, 10.2, 10.3, 10.4
 */

import { logger } from "@/lib/logger";
import { z } from "zod";
import { browserClosureDetection } from "../../../lib/utils/browserClosureDetection";
import { dataConsistencyService } from "../../services/platform/dataConsistencyService";
import { edgeCaseRecoveryService } from "../../services/platform/edgeCaseRecoveryService";
import { adminProcedure, protectedProcedure, router } from "../trpc";

export const edgeCaseRecoveryRouter = router({
    // ============================================================================
    // BROWSER CLOSURE HANDLING
    // ============================================================================

    /**
     * Start payment session monitoring
     */
    startPaymentSession: protectedProcedure
        .input(z.object({
            paymentId: z.string().optional(),
            orderId: z.string().optional(),
            subscriptionId: z.string().optional(),
        }))
        .mutation(async ({ ctx, input }) => {
            try {
                const sessionId = browserClosureDetection.startSession({
                    sessionId: `session_${Date.now()}_${ctx.user.id}`,
                    userId: ctx.user.id,
                    paymentId: input.paymentId,
                    orderId: input.orderId,
                    subscriptionId: input.subscriptionId,
                });

                return {
                    success: true,
                    sessionId,
                    heartbeatInterval: 30000, // 30 seconds
                };
            } catch (error) {
                logger.error("Failed to start payment session", {
                    error: error instanceof Error ? error.message : error,
                    userId: ctx.user.id,
                });

                return {
                    success: false,
                    error: "Failed to start payment session monitoring",
                };
            }
        }),

    /**
     * Update session activity (heartbeat)
     */
    updateSessionActivity: protectedProcedure
        .input(z.object({
            sessionId: z.string(),
            paymentId: z.string().optional(),
            orderId: z.string().optional(),
            browserClosing: z.boolean().optional(),
        }))
        .mutation(async ({ ctx, input }) => {
            try {
                if (input.browserClosing) {
                    // Handle browser closure
                    const session = browserClosureDetection.getSession(input.sessionId);
                    if (session) {
                        await edgeCaseRecoveryService.handleBrowserClosure({
                            userId: ctx.user.id,
                            sessionId: input.sessionId,
                            paymentId: input.paymentId || session.paymentId,
                            orderId: input.orderId || session.orderId,
                            subscriptionId: session.subscriptionId,
                            timestamp: new Date(),
                            userAgent: undefined, // Request headers not available in current context
                            ipAddress: undefined, // IP address not available in current context
                        });
                    }
                } else {
                    // Regular heartbeat update
                    browserClosureDetection.updateActivity(input.sessionId, {
                        paymentId: input.paymentId,
                        orderId: input.orderId,
                    });
                }

                return { success: true };
            } catch (error) {
                logger.error("Failed to update session activity", {
                    error: error instanceof Error ? error.message : error,
                    sessionId: input.sessionId,
                });

                return {
                    success: false,
                    error: "Failed to update session activity",
                };
            }
        }),

    /**
     * Complete payment session
     */
    completePaymentSession: protectedProcedure
        .input(z.object({
            sessionId: z.string(),
        }))
        .mutation(async ({ input }) => {
            try {
                const success = browserClosureDetection.completeSession(input.sessionId);
                return { success };
            } catch (error) {
                logger.error("Failed to complete payment session", {
                    error: error instanceof Error ? error.message : error,
                    sessionId: input.sessionId,
                });

                return {
                    success: false,
                    error: "Failed to complete payment session",
                };
            }
        }),

    // ============================================================================
    // SUBSCRIPTION ACTIVATION RETRY
    // ============================================================================

    /**
     * Retry subscription activation
     */
    retrySubscriptionActivation: protectedProcedure
        .input(z.object({
            subscriptionId: z.string(),
        }))
        .mutation(async ({ ctx, input }) => {
            try {
                // Verify user owns this subscription
                const subscription = await ctx.prisma.platformSubscription.findFirst({
                    where: {
                        id: input.subscriptionId,
                        adminProfile: {
                            userId: ctx.user.id,
                        },
                    },
                });

                if (!subscription) {
                    return {
                        success: false,
                        error: "Subscription not found or access denied",
                    };
                }

                const activationContext = {
                    platformSubscriptionId: input.subscriptionId,
                    razorpaySubscriptionId: subscription.razorpaySubscriptionId || undefined,
                    attemptCount: 0,
                    maxAttempts: 5,
                };

                const success = await edgeCaseRecoveryService.retrySubscriptionActivation(activationContext);

                return {
                    success,
                    message: success
                        ? "Subscription activation retry initiated"
                        : "Failed to retry subscription activation",
                };
            } catch (error) {
                logger.error("Failed to retry subscription activation", {
                    error: error instanceof Error ? error.message : error,
                    subscriptionId: input.subscriptionId,
                });

                return {
                    success: false,
                    error: "Failed to retry subscription activation",
                };
            }
        }),

    // ============================================================================
    // DATA CONSISTENCY CHECKS (ADMIN ONLY)
    // ============================================================================

    /**
     * Perform data consistency check
     */
    performConsistencyCheck: adminProcedure
        .mutation(async () => {
            try {
                const result = await dataConsistencyService.performConsistencyCheck();
                return {
                    success: true,
                    result,
                };
            } catch (error) {
                logger.error("Failed to perform consistency check", {
                    error: error instanceof Error ? error.message : error,
                });

                return {
                    success: false,
                    error: "Failed to perform consistency check",
                };
            }
        }),

    /**
     * Get consistency check history
     */
    getConsistencyCheckHistory: adminProcedure
        .input(z.object({
            limit: z.number().min(1).max(100).default(10),
            offset: z.number().min(0).default(0),
        }))
        .query(async ({ input }) => {
            try {
                // This would typically fetch from a consistency check log table
                // For now, return empty array as placeholder
                return {
                    success: true,
                    checks: [],
                    total: 0,
                };
            } catch (error) {
                logger.error("Failed to get consistency check history", {
                    error: error instanceof Error ? error.message : error,
                });

                return {
                    success: false,
                    error: "Failed to get consistency check history",
                };
            }
        }),

    // ============================================================================
    // PAYMENT RECONCILIATION (ADMIN ONLY)
    // ============================================================================

    /**
     * Perform payment reconciliation
     */
    performPaymentReconciliation: adminProcedure
        .mutation(async () => {
            try {
                const result = await edgeCaseRecoveryService.performPaymentReconciliation();
                return {
                    success: true,
                    result,
                };
            } catch (error) {
                logger.error("Failed to perform payment reconciliation", {
                    error: error instanceof Error ? error.message : error,
                });

                return {
                    success: false,
                    error: "Failed to perform payment reconciliation",
                };
            }
        }),

    /**
     * Get session statistics
     */
    getSessionStatistics: adminProcedure
        .query(async () => {
            try {
                const stats = browserClosureDetection.getStatistics();
                const activeSessions = browserClosureDetection.getActiveSessions();
                const abandonedSessions = browserClosureDetection.getAbandonedSessions();

                return {
                    success: true,
                    statistics: stats,
                    activeSessions: activeSessions.map(s => ({
                        sessionId: s.sessionId,
                        userId: s.userId,
                        startTime: s.startTime,
                        lastActivity: s.lastActivity,
                        status: s.status,
                    })),
                    abandonedSessions: abandonedSessions.map(s => ({
                        sessionId: s.sessionId,
                        userId: s.userId,
                        startTime: s.startTime,
                        lastActivity: s.lastActivity,
                        paymentId: s.paymentId,
                    })),
                };
            } catch (error) {
                logger.error("Failed to get session statistics", {
                    error: error instanceof Error ? error.message : error,
                });

                return {
                    success: false,
                    error: "Failed to get session statistics",
                };
            }
        }),

    /**
     * Force cleanup abandoned sessions
     */
    cleanupAbandonedSessions: adminProcedure
        .mutation(async () => {
            try {
                const abandonedSessions = browserClosureDetection.getAbandonedSessions();

                for (const session of abandonedSessions) {
                    await edgeCaseRecoveryService.handleBrowserClosure({
                        userId: session.userId,
                        sessionId: session.sessionId,
                        paymentId: session.paymentId,
                        orderId: session.orderId,
                        subscriptionId: session.subscriptionId,
                        timestamp: new Date(),
                    });
                }

                return {
                    success: true,
                    cleanedSessions: abandonedSessions.length,
                };
            } catch (error) {
                logger.error("Failed to cleanup abandoned sessions", {
                    error: error instanceof Error ? error.message : error,
                });

                return {
                    success: false,
                    error: "Failed to cleanup abandoned sessions",
                };
            }
        }),
});