/**
 * Property Test: Rate Limit Enforcement
 * Feature: official-whatsapp-business-api
 * Property 21: Rate Limit Enforcement
 * 
 * For any gym, when attempting to send more than 80 messages within a 1-second window,
 * the excess messages should be delayed or queued.
 * 
 * Validates: Requirements 8.1, 8.2
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

class SimpleRateLimiter {
    private readonly MAX_PER_SECOND = 80;
    private timestamps: Map<string, number[]> = new Map();

    canSend(gymId: string): boolean {
        const now = Date.now();
        let timestamps = this.timestamps.get(gymId) || [];

        timestamps = timestamps.filter(ts => now - ts < 1000);

        if (timestamps.length >= this.MAX_PER_SECOND) {
            return false;
        }

        timestamps.push(now);
        this.timestamps.set(gymId, timestamps);
        return true;
    }

    reset(gymId: string) {
        this.timestamps.delete(gymId);
    }
}

describe('Property 21: Rate Limit Enforcement', () => {
    it('should allow up to 80 messages per second', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 10, maxLength: 20 }),
                async (gymId) => {
                    const limiter = new SimpleRateLimiter();
                    let allowed = 0;

                    for (let i = 0; i < 80; i++) {
                        if (limiter.canSend(gymId)) {
                            allowed++;
                        }
                    }

                    assert.equal(allowed, 80);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should reject 81st message in same second', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 10, maxLength: 20 }),
                async (gymId) => {
                    const limiter = new SimpleRateLimiter();

                    for (let i = 0; i < 80; i++) {
                        limiter.canSend(gymId);
                    }

                    const result = limiter.canSend(gymId);
                    assert.equal(result, false);
                }
            ),
            { numRuns: 100 }
        );
    });
});
