/**
 * Rate Limiting Service
 * 
 * Enforces Meta's rate limits for WhatsApp messages
 * Requirements: 8.1, 8.2, 8.4, 8.5
 */

import { logger } from "@/lib/logger";

export interface RateLimitResult {
    allowed: boolean;
    retryAfter?: number; // milliseconds
}

/**
 * Rate Limiter for WhatsApp messages
 * Enforces 80 messages per second per gym
 */
export class RateLimiter {
    private readonly MAX_MESSAGES_PER_SECOND = 80;
    private readonly WINDOW_MS = 1000;

    // Track message timestamps per gym
    private messageTimestamps: Map<string, number[]> = new Map();

    // Track rate limit violations for logging
    private violations: Map<string, number> = new Map();

    /**
     * Check if a message can be sent
     * Requirements: 8.1, 8.2
     */
    canSend(gymId: string): RateLimitResult {
        const now = Date.now();

        // Get timestamps for this gym
        let timestamps = this.messageTimestamps.get(gymId) || [];

        // Remove timestamps outside the window
        timestamps = timestamps.filter(ts => now - ts < this.WINDOW_MS);

        // Check if limit exceeded
        if (timestamps.length >= this.MAX_MESSAGES_PER_SECOND) {
            // Log violation
            this.logViolation(gymId, timestamps.length);

            // Calculate retry after (time until oldest timestamp expires)
            const oldestTimestamp = timestamps[0]!;
            const retryAfter = this.WINDOW_MS - (now - oldestTimestamp);

            return {
                allowed: false,
                retryAfter: Math.max(retryAfter, 0),
            };
        }

        // Add current timestamp
        timestamps.push(now);
        this.messageTimestamps.set(gymId, timestamps);

        return {
            allowed: true,
        };
    }

    /**
     * Track message sending for rate limiting
     * Requirements: 8.4
     */
    trackMessage(gymId: string): void {
        const now = Date.now();
        let timestamps = this.messageTimestamps.get(gymId) || [];

        // Remove old timestamps
        timestamps = timestamps.filter(ts => now - ts < this.WINDOW_MS);

        // Add new timestamp
        timestamps.push(now);
        this.messageTimestamps.set(gymId, timestamps);
    }

    /**
     * Log rate limit violation
     * Requirements: 8.5
     */
    private logViolation(gymId: string, attemptedCount: number): void {
        const violationCount = (this.violations.get(gymId) || 0) + 1;
        this.violations.set(gymId, violationCount);

        logger.warn('Rate limit exceeded', {
            gymId,
            attemptedCount,
            maxAllowed: this.MAX_MESSAGES_PER_SECOND,
            violationCount,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Get current rate for a gym
     */
    getCurrentRate(gymId: string): number {
        const now = Date.now();
        const timestamps = this.messageTimestamps.get(gymId) || [];

        // Count messages in current window
        return timestamps.filter(ts => now - ts < this.WINDOW_MS).length;
    }

    /**
     * Get remaining quota for a gym
     */
    getRemainingQuota(gymId: string): number {
        const currentRate = this.getCurrentRate(gymId);
        return Math.max(0, this.MAX_MESSAGES_PER_SECOND - currentRate);
    }

    /**
     * Clean up old data (call periodically)
     */
    cleanup(): void {
        const now = Date.now();

        for (const [gymId, timestamps] of this.messageTimestamps.entries()) {
            const recentTimestamps = timestamps.filter(ts => now - ts < this.WINDOW_MS);

            if (recentTimestamps.length === 0) {
                this.messageTimestamps.delete(gymId);
            } else {
                this.messageTimestamps.set(gymId, recentTimestamps);
            }
        }
    }

    /**
     * Reset rate limit for a gym (for testing)
     */
    reset(gymId: string): void {
        this.messageTimestamps.delete(gymId);
        this.violations.delete(gymId);
    }
}

// Singleton instance
export const rateLimiter = new RateLimiter();

// Cleanup every minute
setInterval(() => {
    rateLimiter.cleanup();
}, 60000);
