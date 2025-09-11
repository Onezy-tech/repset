/**
 * Tests for OpenAI Usage Tracker
 */

import { beforeEach, describe, expect, it } from 'vitest';
import type { UsageEvent } from '../openai-usage-tracker';
import { OpenAIUsageTracker } from '../openai-usage-tracker';

describe('OpenAIUsageTracker', () => {
    let tracker: OpenAIUsageTracker;

    beforeEach(() => {
        tracker = new OpenAIUsageTracker();
    });

    it('should record usage events', () => {
        const event: Omit<UsageEvent, 'id' | 'timestamp' | 'estimatedCost'> = {
            requestId: 'test-request-1',
            userId: 'user-123',
            model: 'gpt-3.5-turbo',
            success: true,
            responseTime: 1500,
            tokensUsed: {
                promptTokens: 100,
                completionTokens: 50,
                totalTokens: 150,
            },
            fromCache: false,
            rateLimited: false,
        };

        tracker.recordUsage(event);

        const metrics = tracker.getUsageMetrics();
        expect(metrics.totalRequests).toBe(1);
        expect(metrics.successfulRequests).toBe(1);
        expect(metrics.totalTokensUsed).toBe(150);
        expect(metrics.estimatedTotalCost).toBeGreaterThan(0);
    });

    it('should calculate cost correctly', () => {
        const cost = tracker.calculateCost('gpt-3.5-turbo', {
            promptTokens: 1000,
            completionTokens: 500,
            totalTokens: 1500,
        });

        // GPT-3.5-turbo: $0.0015 per 1K prompt tokens, $0.002 per 1K completion tokens
        const expectedCost = (1000 / 1000) * 0.0015 + (500 / 1000) * 0.002;
        expect(cost).toBeCloseTo(expectedCost, 6);
    });

    it('should track model usage breakdown', () => {
        // Record usage for different models
        tracker.recordUsage({
            requestId: 'req-1',
            model: 'gpt-3.5-turbo',
            success: true,
            responseTime: 1000,
            tokensUsed: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
            fromCache: false,
            rateLimited: false,
        });

        tracker.recordUsage({
            requestId: 'req-2',
            model: 'gpt-4',
            success: true,
            responseTime: 2000,
            tokensUsed: { promptTokens: 200, completionTokens: 100, totalTokens: 300 },
            fromCache: false,
            rateLimited: false,
        });

        const metrics = tracker.getUsageMetrics();
        expect(metrics.modelUsage['gpt-3.5-turbo']).toBeDefined();
        expect(metrics.modelUsage['gpt-4']).toBeDefined();
        expect(metrics.modelUsage['gpt-3.5-turbo']!.requests).toBe(1);
        expect(metrics.modelUsage['gpt-4']!.requests).toBe(1);
    });

    it('should filter metrics by time range', () => {
        const now = new Date();
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

        // Record an event (should be included)
        tracker.recordUsage({
            requestId: 'recent-req',
            model: 'gpt-3.5-turbo',
            success: true,
            responseTime: 1000,
            tokensUsed: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
            fromCache: false,
            rateLimited: false,
        });

        const recentMetrics = tracker.getUsageMetrics({ start: oneHourAgo, end: now });
        expect(recentMetrics.totalRequests).toBe(1);

        const olderMetrics = tracker.getUsageMetrics({ start: twoHoursAgo, end: oneHourAgo });
        expect(olderMetrics.totalRequests).toBe(0);
    });

    it('should track error events', () => {
        tracker.recordUsage({
            requestId: 'error-req',
            model: 'gpt-3.5-turbo',
            success: false,
            responseTime: 500,
            tokensUsed: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
            fromCache: false,
            rateLimited: true,
            errorType: 'rate_limit',
        });

        const metrics = tracker.getUsageMetrics();
        expect(metrics.totalRequests).toBe(1);
        expect(metrics.failedRequests).toBe(1);
        expect(metrics.rateLimitHits).toBe(1);

        const errors = tracker.getRecentErrors(10);
        expect(errors).toHaveLength(1);
        expect(errors[0]!.errorType).toBe('rate_limit');
    });

    it('should provide performance summary', () => {
        // Record some usage events
        for (let i = 0; i < 5; i++) {
            tracker.recordUsage({
                requestId: `req-${i}`,
                model: 'gpt-3.5-turbo',
                success: i < 4, // 4 successful, 1 failed
                responseTime: 1000 + i * 100,
                tokensUsed: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
                fromCache: false,
                rateLimited: false,
                ...(i === 4 && { errorType: 'timeout' }),
            });
        }

        const summary = tracker.getPerformanceSummary();
        expect(summary.last24Hours.totalRequests).toBe(5);
        expect(summary.last24Hours.successfulRequests).toBe(4);
        expect(summary.last24Hours.failedRequests).toBe(1);
        expect(summary.currentStatus.errorRate).toBe(20); // 1 out of 5 = 20%
    });

    it('should clear usage data', () => {
        tracker.recordUsage({
            requestId: 'test-req',
            model: 'gpt-3.5-turbo',
            success: true,
            responseTime: 1000,
            tokensUsed: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
            fromCache: false,
            rateLimited: false,
        });

        expect(tracker.getUsageMetrics().totalRequests).toBe(1);

        tracker.clearUsageData();
        expect(tracker.getUsageMetrics().totalRequests).toBe(0);
    });
});