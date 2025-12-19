/**
 * Rate Limiting Middleware for Payment Endpoints
 * Implements requirement 10.1 - Add API rate limiting for payment endpoints
 */

import { logger } from "@/lib/logger";
import { NextRequest, NextResponse } from "next/server";

interface RateLimitConfig {
    windowMs: number; // Time window in milliseconds
    maxRequests: number; // Maximum requests per window
    keyGenerator?: (req: NextRequest) => string; // Custom key generator
    skipSuccessfulRequests?: boolean; // Don't count successful requests
    skipFailedRequests?: boolean; // Don't count failed requests
}

interface RateLimitStore {
    [key: string]: {
        count: number;
        resetTime: number;
    };
}

/**
 * In-memory rate limit store
 * In production, you might want to use Redis for distributed rate limiting
 */
class MemoryRateLimitStore {
    private store: RateLimitStore = {};
    private cleanupInterval: NodeJS.Timeout;

    constructor() {
        // Clean up expired entries every 5 minutes
        this.cleanupInterval = setInterval(() => {
            this.cleanup();
        }, 5 * 60 * 1000);
    }

    get(key: string): { count: number; resetTime: number } | null {
        const entry = this.store[key];
        if (!entry || Date.now() > entry.resetTime) {
            return null;
        }
        return entry;
    }

    set(key: string, count: number, resetTime: number): void {
        this.store[key] = { count, resetTime };
    }

    increment(key: string, windowMs: number): { count: number; resetTime: number } {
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
        for (const key in this.store) {
            const entry = this.store[key];
            if (entry && entry.resetTime <= now) {
                delete this.store[key];
            }
        }
    }

    destroy(): void {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }
    }
}

// Global rate limit store instance
const rateLimitStore = new MemoryRateLimitStore();

/**
 * Default key generator - uses IP address and user ID if available
 */
function defaultKeyGenerator(req: NextRequest): string {
    const ip = req.headers.get('x-forwarded-for') ||
        req.headers.get('x-real-ip') ||
        'unknown';

    // Try to get user ID from headers (set by auth middleware)
    const userId = req.headers.get('x-user-id') || 'anonymous';

    return `${ip}:${userId}`;
}

/**
 * Rate limiting middleware factory
 */
export function createRateLimiter(config: RateLimitConfig) {
    const {
        windowMs,
        maxRequests,
        keyGenerator = defaultKeyGenerator,
        skipSuccessfulRequests = false,
        skipFailedRequests = false
    } = config;

    return async function rateLimitMiddleware(
        req: NextRequest,
        next: () => Promise<NextResponse>
    ): Promise<NextResponse> {
        try {
            const key = keyGenerator(req);
            const { count, resetTime } = rateLimitStore.increment(key, windowMs);

            // Check if rate limit exceeded
            if (count > maxRequests) {
                const retryAfter = Math.ceil((resetTime - Date.now()) / 1000);

                logger.warn("Rate limit exceeded", {
                    key,
                    count,
                    maxRequests,
                    retryAfter,
                    path: req.nextUrl.pathname,
                    method: req.method,
                    ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
                });

                return NextResponse.json(
                    {
                        success: false,
                        error: "Rate limit exceeded",
                        message: `Too many requests. Try again in ${retryAfter} seconds.`,
                        retryAfter
                    },
                    {
                        status: 429,
                        headers: {
                            'X-RateLimit-Limit': maxRequests.toString(),
                            'X-RateLimit-Remaining': '0',
                            'X-RateLimit-Reset': resetTime.toString(),
                            'Retry-After': retryAfter.toString()
                        }
                    }
                );
            }

            // Execute the request
            const response = await next();

            // Add rate limit headers to response
            const remaining = Math.max(0, maxRequests - count);
            response.headers.set('X-RateLimit-Limit', maxRequests.toString());
            response.headers.set('X-RateLimit-Remaining', remaining.toString());
            response.headers.set('X-RateLimit-Reset', resetTime.toString());

            // Log rate limit info for monitoring
            logger.debug("Rate limit check", {
                key,
                count,
                remaining,
                maxRequests,
                path: req.nextUrl.pathname,
                method: req.method
            });

            return response;

        } catch (error) {
            logger.error("Rate limiting error", {
                error: error instanceof Error ? error.message : error,
                path: req.nextUrl.pathname,
                method: req.method
            });

            // If rate limiting fails, allow the request to proceed
            // This ensures availability over strict rate limiting
            return await next();
        }
    };
}

/**
 * Predefined rate limiters for different endpoint types
 */
export const paymentRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 10, // 10 payment requests per 15 minutes per user/IP
    keyGenerator: (req) => {
        // More restrictive for payment endpoints
        const ip = req.headers.get('x-forwarded-for') ||
            req.headers.get('x-real-ip') ||
            'unknown';
        const userId = req.headers.get('x-user-id') || 'anonymous';
        return `payment:${ip}:${userId}`;
    }
});

export const subscriptionRateLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 20, // 20 subscription operations per 5 minutes
    keyGenerator: (req) => {
        const ip = req.headers.get('x-forwarded-for') ||
            req.headers.get('x-real-ip') ||
            'unknown';
        const userId = req.headers.get('x-user-id') || 'anonymous';
        return `subscription:${ip}:${userId}`;
    }
});

export const webhookRateLimiter = createRateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100, // 100 webhook events per minute (generous for legitimate traffic)
    keyGenerator: (req) => {
        // Rate limit by source IP for webhooks
        const ip = req.headers.get('x-forwarded-for') ||
            req.headers.get('x-real-ip') ||
            'unknown';
        return `webhook:${ip}`;
    }
});

/**
 * Cleanup function for graceful shutdown
 */
export function cleanupRateLimiter(): void {
    rateLimitStore.destroy();
}
