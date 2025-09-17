/**
 * tRPC Rate Limiting Middleware
 * Implements requirement 10.1 - Add API rate limiting for payment endpoints
 */

import { logger } from "@/lib/logger";
import { TRPCError } from "@trpc/server";

interface RateLimitEntry {
    count: number;
    resetTime: number;
}

interface RateLimitConfig {
    windowMs: number;
    maxRequests: number;
    keyGenerator?: (userId: string, procedure: string) => string;
}

/**
 * In-memory rate limit store for tRPC procedures
 */
class TRPCRateLimitStore {
    private store: Map<string, RateLimitEntry> = new Map();
    private cleanupInterval: NodeJS.Timeout;

    constructor() {
        // Clean up expired entries every 5 minutes
        this.cleanupInterval = setInterval(() => {
            this.cleanup();
        }, 5 * 60 * 1000);
    }

    get(key: string): RateLimitEntry | null {
        const entry = this.store.get(key);
        if (!entry || Date.now() > entry.resetTime) {
            return null;
        }
        return entry;
    }

    set(key: string, count: number, resetTime: number): void {
        this.store.set(key, { count, resetTime });
    }

    increment(key: string, windowMs: number): RateLimitEntry {
        const now = Date.now();
        const entry = this.get(key);

        if (!entry) {
            const resetTime = now + windowMs;
            this.set(key, 1, resetTime);
            return { count: 1, resetTime };
        }

        entry.count++;
        this.set(key, entry.count, entry.resetTime);
        return entry;
    }

    private cleanup(): void {
        const now = Date.now();
        for (const [key, entry] of this.store.entries()) {
            if (entry.resetTime <= now) {
                this.store.delete(key);
            }
        }
    }

    destroy(): void {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }
    }
}

// Global rate limit store for tRPC
const tRPCRateLimitStore = new TRPCRateLimitStore();

/**
 * Create rate limiting middleware for tRPC procedures
 */
export function createTRPCRateLimiter(config: RateLimitConfig) {
    const {
        windowMs,
        maxRequests,
        keyGenerator = (userId, procedure) => `${userId}:${procedure}`
    } = config;

    return function rateLimitMiddleware(opts: {
        ctx: { user?: { id: string } };
        path: string;
        type: string;
    }) {
        return async function (next: () => Promise<any>) {
            try {
                // Skip rate limiting if no user context
                if (!opts.ctx.user?.id) {
                    return await next();
                }

                const key = keyGenerator(opts.ctx.user.id, opts.path);
                const { count, resetTime } = tRPCRateLimitStore.increment(key, windowMs);

                // Check if rate limit exceeded
                if (count > maxRequests) {
                    const retryAfter = Math.ceil((resetTime - Date.now()) / 1000);

                    logger.warn("tRPC rate limit exceeded", {
                        userId: opts.ctx.user.id,
                        procedure: opts.path,
                        count,
                        maxRequests,
                        retryAfter
                    });

                    throw new TRPCError({
                        code: "TOO_MANY_REQUESTS",
                        message: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
                        cause: {
                            retryAfter,
                            limit: maxRequests,
                            windowMs
                        }
                    });
                }

                // Log rate limit info for monitoring
                logger.debug("tRPC rate limit check", {
                    userId: opts.ctx.user.id,
                    procedure: opts.path,
                    count,
                    remaining: maxRequests - count,
                    maxRequests
                });

                return await next();

            } catch (error) {
                // If it's already a rate limit error, re-throw it
                if (error instanceof TRPCError && error.code === "TOO_MANY_REQUESTS") {
                    throw error;
                }

                logger.error("tRPC rate limiting error", {
                    error: error instanceof Error ? error.message : error,
                    procedure: opts.path,
                    userId: opts.ctx.user?.id
                });

                // If rate limiting fails, allow the request to proceed
                return await next();
            }
        };
    };
}

/**
 * Predefined rate limiters for different procedure types
 */

// Payment procedures - very restrictive
export const paymentProcedureRateLimiter = createTRPCRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5, // 5 payment operations per 15 minutes
    keyGenerator: (userId, procedure) => `payment:${userId}:${procedure}`
});

// Subscription procedures - moderately restrictive
export const subscriptionProcedureRateLimiter = createTRPCRateLimiter({
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 10, // 10 subscription operations per 5 minutes
    keyGenerator: (userId, procedure) => `subscription:${userId}:${procedure}`
});

// General API procedures - less restrictive
export const generalProcedureRateLimiter = createTRPCRateLimiter({
    windowMs: 1 * 60 * 1000, // 1 minute
    maxRequests: 30, // 30 operations per minute
    keyGenerator: (userId, procedure) => `general:${userId}:${procedure}`
});

/**
 * Rate limiter specifically for sensitive payment endpoints
 */
export const sensitivePaymentRateLimiter = createTRPCRateLimiter({
    windowMs: 30 * 60 * 1000, // 30 minutes
    maxRequests: 3, // Only 3 sensitive operations per 30 minutes
    keyGenerator: (userId, procedure) => `sensitive:${userId}:${procedure}`
});

/**
 * Cleanup function for graceful shutdown
 */
export function cleanupTRPCRateLimiter(): void {
    tRPCRateLimitStore.destroy();
}

/**
 * Utility to determine which rate limiter to use based on procedure name
 */
export function getRateLimiterForProcedure(procedureName: string) {
    // Payment-related procedures
    if (procedureName.includes('payment') ||
        procedureName.includes('processPayment') ||
        procedureName.includes('verifyPayment') ||
        procedureName.includes('createPaymentOrder')) {
        return paymentProcedureRateLimiter;
    }

    // Sensitive subscription procedures
    if (procedureName.includes('createRazorpaySubscription') ||
        procedureName.includes('cancelSubscription') ||
        procedureName.includes('upgradeSubscription') ||
        procedureName.includes('downgradeSubscription')) {
        return sensitivePaymentRateLimiter;
    }

    // General subscription procedures
    if (procedureName.includes('subscription') ||
        procedureName.includes('trial')) {
        return subscriptionProcedureRateLimiter;
    }

    // Default rate limiter for other procedures
    return generalProcedureRateLimiter;
}