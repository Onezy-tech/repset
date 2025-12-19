/**
 * OpenAI Usage Tracking and Monitoring
 * Provides comprehensive usage tracking, cost monitoring, and performance metrics
 */

import type { OpenAIModel, TokenUsage } from '../../types/openai';
import { logger } from '../logger';

// ============================================================================
// Usage Tracking Types
// ============================================================================

export interface UsageMetrics {
    // Request metrics
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    cacheHits: number;

    // Token and cost metrics
    totalTokensUsed: number;
    totalPromptTokens: number;
    totalCompletionTokens: number;
    estimatedTotalCost: number;

    // Performance metrics
    averageResponseTime: number;
    minResponseTime: number;
    maxResponseTime: number;

    // Rate limiting metrics
    rateLimitHits: number;

    // Model usage breakdown
    modelUsage: Record<string, {
        requests: number;
        tokens: number;
        cost: number;
    }>;

    // Time-based metrics
    requestsPerHour: number;
    tokensPerHour: number;
    costPerHour: number;
}

export interface UsageEvent {
    id: string;
    timestamp: Date;
    requestId: string;
    userId?: string;
    model: OpenAIModel;
    success: boolean;
    responseTime: number;
    tokensUsed: TokenUsage;
    estimatedCost: number;
    fromCache: boolean;
    errorType?: string;
    rateLimited: boolean;
}

export interface CostBreakdown {
    model: OpenAIModel;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    promptCost: number;
    completionCost: number;
    totalCost: number;
}

export interface AlertThresholds {
    maxHourlyCost: number;
    maxDailyCost: number;
    maxTokensPerHour: number;
    maxRequestsPerHour: number;
    maxErrorRate: number; // percentage
    maxAverageResponseTime: number; // milliseconds
}

// ============================================================================
// Model Pricing Configuration
// ============================================================================

const MODEL_PRICING: Record<OpenAIModel, { prompt: number; completion: number }> = {
    'gpt-3.5-turbo': { prompt: 0.0015, completion: 0.002 }, // per 1K tokens
    'gpt-4': { prompt: 0.03, completion: 0.06 },
    'gpt-4-turbo': { prompt: 0.01, completion: 0.03 },
    'gpt-4o-mini': { prompt: 0.00015, completion: 0.0006 },
    'gpt-4o': { prompt: 0.005, completion: 0.015 },
};

// ============================================================================
// Usage Tracker Class
// ============================================================================

export class OpenAIUsageTracker {
    private events: UsageEvent[] = [];
    private readonly maxEvents = 10000; // Keep last 10k events in memory
    private readonly alertThresholds: AlertThresholds;
    private lastAlertTime = new Map<string, number>();
    private readonly alertCooldown = 300000; // 5 minutes between same alert types

    constructor(alertThresholds?: Partial<AlertThresholds>) {
        this.alertThresholds = {
            maxHourlyCost: 10.0, // $10/hour
            maxDailyCost: 100.0, // $100/day
            maxTokensPerHour: 100000,
            maxRequestsPerHour: 1000,
            maxErrorRate: 10, // 10%
            maxAverageResponseTime: 5000, // 5 seconds
            ...alertThresholds,
        };

        // Clean up old events every 10 minutes
        setInterval(() => this.cleanupOldEvents(), 600000);
    }

    /**
     * Record a usage event
     */
    recordUsage(event: Omit<UsageEvent, 'id' | 'timestamp' | 'estimatedCost'>): void {
        const estimatedCost = this.calculateCost(event.model, event.tokensUsed);

        const usageEvent: UsageEvent = {
            ...event,
            id: this.generateEventId(),
            timestamp: new Date(),
            estimatedCost,
        };

        this.events.push(usageEvent);

        // Trim events if we exceed max
        if (this.events.length > this.maxEvents) {
            this.events = this.events.slice(-this.maxEvents);
        }

        // Log usage without sensitive data
        this.logUsageEvent(usageEvent);

        // Check for alerts
        this.checkAlerts();
    }

    /**
     * Calculate estimated cost for a request
     */
    calculateCost(model: OpenAIModel, usage: TokenUsage): number {
        const pricing = MODEL_PRICING[model];
        if (!pricing) {
            logger.warn(`Unknown model pricing for ${model}, using GPT-3.5-turbo pricing`);
            return this.calculateCost('gpt-3.5-turbo', usage);
        }

        const promptCost = (usage.promptTokens / 1000) * pricing.prompt;
        const completionCost = (usage.completionTokens / 1000) * pricing.completion;

        return promptCost + completionCost;
    }

    /**
     * Get cost breakdown for a specific request
     */
    getCostBreakdown(model: OpenAIModel, usage: TokenUsage): CostBreakdown {
        const pricing = MODEL_PRICING[model] || MODEL_PRICING['gpt-3.5-turbo'];

        const promptCost = (usage.promptTokens / 1000) * pricing.prompt;
        const completionCost = (usage.completionTokens / 1000) * pricing.completion;

        return {
            model,
            promptTokens: usage.promptTokens,
            completionTokens: usage.completionTokens,
            totalTokens: usage.totalTokens,
            promptCost,
            completionCost,
            totalCost: promptCost + completionCost,
        };
    }

    /**
     * Get comprehensive usage metrics
     */
    getUsageMetrics(timeRange?: { start: Date; end: Date }): UsageMetrics {
        const relevantEvents = this.filterEventsByTimeRange(timeRange);

        if (relevantEvents.length === 0) {
            return this.getEmptyMetrics();
        }

        const responseTimes = relevantEvents.map(e => e.responseTime);
        const modelUsage: Record<string, { requests: number; tokens: number; cost: number }> = {};

        // Calculate model usage breakdown
        relevantEvents.forEach(event => {
            if (!modelUsage[event.model]) {
                modelUsage[event.model] = { requests: 0, tokens: 0, cost: 0 };
            }
            modelUsage[event.model]!.requests++;
            modelUsage[event.model]!.tokens += event.tokensUsed.totalTokens;
            modelUsage[event.model]!.cost += event.estimatedCost;
        });

        // Calculate time-based metrics
        const timeRangeHours = timeRange
            ? (timeRange.end.getTime() - timeRange.start.getTime()) / (1000 * 60 * 60)
            : 1; // Default to 1 hour if no range specified

        const totalTokens = relevantEvents.reduce((sum, e) => sum + e.tokensUsed.totalTokens, 0);
        const totalCost = relevantEvents.reduce((sum, e) => sum + e.estimatedCost, 0);

        return {
            totalRequests: relevantEvents.length,
            successfulRequests: relevantEvents.filter(e => e.success).length,
            failedRequests: relevantEvents.filter(e => !e.success).length,
            cacheHits: relevantEvents.filter(e => e.fromCache).length,

            totalTokensUsed: totalTokens,
            totalPromptTokens: relevantEvents.reduce((sum, e) => sum + e.tokensUsed.promptTokens, 0),
            totalCompletionTokens: relevantEvents.reduce((sum, e) => sum + e.tokensUsed.completionTokens, 0),
            estimatedTotalCost: totalCost,

            averageResponseTime: responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length,
            minResponseTime: Math.min(...responseTimes),
            maxResponseTime: Math.max(...responseTimes),

            rateLimitHits: relevantEvents.filter(e => e.rateLimited).length,

            modelUsage,

            requestsPerHour: relevantEvents.length / timeRangeHours,
            tokensPerHour: totalTokens / timeRangeHours,
            costPerHour: totalCost / timeRangeHours,
        };
    }

    /**
     * Get usage metrics for a specific user
     */
    getUserUsageMetrics(userId: string, timeRange?: { start: Date; end: Date }): UsageMetrics {
        const userEvents = this.events.filter(e => e.userId === userId);
        const relevantEvents = timeRange
            ? userEvents.filter(e => e.timestamp >= timeRange.start && e.timestamp <= timeRange.end)
            : userEvents;

        return this.calculateMetricsFromEvents(relevantEvents, timeRange);
    }

    /**
     * Get recent error events for debugging
     */
    getRecentErrors(limit = 50): UsageEvent[] {
        return this.events
            .filter(e => !e.success)
            .slice(-limit)
            .reverse(); // Most recent first
    }

    /**
     * Get performance summary for monitoring dashboard
     */
    getPerformanceSummary(): {
        last24Hours: UsageMetrics;
        lastHour: UsageMetrics;
        currentStatus: {
            errorRate: number;
            averageResponseTime: number;
            requestsPerMinute: number;
            estimatedHourlyCost: number;
        };
    } {
        const now = new Date();
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const oneMinuteAgo = new Date(now.getTime() - 60 * 1000);

        const last24Hours = this.getUsageMetrics({ start: twentyFourHoursAgo, end: now });
        const lastHour = this.getUsageMetrics({ start: oneHourAgo, end: now });
        const lastMinute = this.getUsageMetrics({ start: oneMinuteAgo, end: now });

        return {
            last24Hours,
            lastHour,
            currentStatus: {
                errorRate: lastHour.totalRequests > 0
                    ? (lastHour.failedRequests / lastHour.totalRequests) * 100
                    : 0,
                averageResponseTime: lastHour.averageResponseTime || 0,
                requestsPerMinute: lastMinute.totalRequests,
                estimatedHourlyCost: lastHour.costPerHour,
            },
        };
    }

    /**
     * Export usage data for external analysis
     */
    exportUsageData(timeRange?: { start: Date; end: Date }): UsageEvent[] {
        const events = this.filterEventsByTimeRange(timeRange);

        // Remove sensitive data before export
        return events.map(event => ({
            ...event,
            userId: event.userId ? '[REDACTED]' : undefined,
            requestId: '[REDACTED]',
        }));
    }

    /**
     * Clear all usage data (for testing or privacy compliance)
     */
    clearUsageData(): void {
        this.events = [];
        logger.info('OpenAI usage data cleared');
    }

    // ============================================================================
    // Private Methods
    // ============================================================================

    private generateEventId(): string {
        return `usage_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    }

    private filterEventsByTimeRange(timeRange?: { start: Date; end: Date }): UsageEvent[] {
        if (!timeRange) {
            return this.events;
        }

        return this.events.filter(
            event => event.timestamp >= timeRange.start && event.timestamp <= timeRange.end
        );
    }

    private calculateMetricsFromEvents(events: UsageEvent[], timeRange?: { start: Date; end: Date }): UsageMetrics {
        if (events.length === 0) {
            return this.getEmptyMetrics();
        }

        const responseTimes = events.map(e => e.responseTime);
        const modelUsage: Record<string, { requests: number; tokens: number; cost: number }> = {};

        events.forEach(event => {
            if (!modelUsage[event.model]) {
                modelUsage[event.model] = { requests: 0, tokens: 0, cost: 0 };
            }
            modelUsage[event.model]!.requests++;
            modelUsage[event.model]!.tokens += event.tokensUsed.totalTokens;
            modelUsage[event.model]!.cost += event.estimatedCost;
        });

        const timeRangeHours = timeRange
            ? (timeRange.end.getTime() - timeRange.start.getTime()) / (1000 * 60 * 60)
            : 1;

        const totalTokens = events.reduce((sum, e) => sum + e.tokensUsed.totalTokens, 0);
        const totalCost = events.reduce((sum, e) => sum + e.estimatedCost, 0);

        return {
            totalRequests: events.length,
            successfulRequests: events.filter(e => e.success).length,
            failedRequests: events.filter(e => !e.success).length,
            cacheHits: events.filter(e => e.fromCache).length,

            totalTokensUsed: totalTokens,
            totalPromptTokens: events.reduce((sum, e) => sum + e.tokensUsed.promptTokens, 0),
            totalCompletionTokens: events.reduce((sum, e) => sum + e.tokensUsed.completionTokens, 0),
            estimatedTotalCost: totalCost,

            averageResponseTime: responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length,
            minResponseTime: Math.min(...responseTimes),
            maxResponseTime: Math.max(...responseTimes),

            rateLimitHits: events.filter(e => e.rateLimited).length,

            modelUsage,

            requestsPerHour: events.length / timeRangeHours,
            tokensPerHour: totalTokens / timeRangeHours,
            costPerHour: totalCost / timeRangeHours,
        };
    }

    private getEmptyMetrics(): UsageMetrics {
        return {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            cacheHits: 0,
            totalTokensUsed: 0,
            totalPromptTokens: 0,
            totalCompletionTokens: 0,
            estimatedTotalCost: 0,
            averageResponseTime: 0,
            minResponseTime: 0,
            maxResponseTime: 0,
            rateLimitHits: 0,
            modelUsage: {},
            requestsPerHour: 0,
            tokensPerHour: 0,
            costPerHour: 0,
        };
    }

    private logUsageEvent(event: UsageEvent): void {
        // Log usage without sensitive information
        const logData = {
            requestId: event.requestId,
            model: event.model,
            success: event.success,
            responseTime: event.responseTime,
            tokensUsed: event.tokensUsed.totalTokens,
            estimatedCost: Math.round(event.estimatedCost * 10000) / 10000, // Round to 4 decimal places
            fromCache: event.fromCache,
            rateLimited: event.rateLimited,
            ...(event.errorType && { errorType: event.errorType }),
            ...(event.userId && { hasUserId: true }), // Don't log actual user ID
        };

        if (event.success) {
            logger.info('OpenAI usage recorded', logData);
        } else {
            logger.warn('OpenAI usage recorded (failed)', logData);
        }
    }

    private checkAlerts(): void {
        const now = Date.now();
        const oneHourAgo = new Date(now - 60 * 60 * 1000);
        const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);

        const hourlyMetrics = this.getUsageMetrics({ start: oneHourAgo, end: new Date(now) });
        const dailyMetrics = this.getUsageMetrics({ start: oneDayAgo, end: new Date(now) });

        // Check cost alerts
        this.checkCostAlert('hourly_cost', hourlyMetrics.costPerHour, this.alertThresholds.maxHourlyCost);
        this.checkCostAlert('daily_cost', dailyMetrics.estimatedTotalCost, this.alertThresholds.maxDailyCost);

        // Check usage alerts
        this.checkUsageAlert('hourly_tokens', hourlyMetrics.tokensPerHour, this.alertThresholds.maxTokensPerHour);
        this.checkUsageAlert('hourly_requests', hourlyMetrics.requestsPerHour, this.alertThresholds.maxRequestsPerHour);

        // Check performance alerts
        const errorRate = hourlyMetrics.totalRequests > 0
            ? (hourlyMetrics.failedRequests / hourlyMetrics.totalRequests) * 100
            : 0;
        this.checkPerformanceAlert('error_rate', errorRate, this.alertThresholds.maxErrorRate);
        this.checkPerformanceAlert('response_time', hourlyMetrics.averageResponseTime, this.alertThresholds.maxAverageResponseTime);
    }

    private checkCostAlert(alertType: string, currentValue: number, threshold: number): void {
        if (currentValue > threshold && this.shouldSendAlert(alertType)) {
            logger.warn(`OpenAI cost alert: ${alertType}`, {
                currentValue: Math.round(currentValue * 100) / 100,
                threshold,
                alertType,
            });
            this.lastAlertTime.set(alertType, Date.now());
        }
    }

    private checkUsageAlert(alertType: string, currentValue: number, threshold: number): void {
        if (currentValue > threshold && this.shouldSendAlert(alertType)) {
            logger.warn(`OpenAI usage alert: ${alertType}`, {
                currentValue: Math.round(currentValue),
                threshold,
                alertType,
            });
            this.lastAlertTime.set(alertType, Date.now());
        }
    }

    private checkPerformanceAlert(alertType: string, currentValue: number, threshold: number): void {
        if (currentValue > threshold && this.shouldSendAlert(alertType)) {
            logger.warn(`OpenAI performance alert: ${alertType}`, {
                currentValue: Math.round(currentValue * 100) / 100,
                threshold,
                alertType,
            });
            this.lastAlertTime.set(alertType, Date.now());
        }
    }

    private shouldSendAlert(alertType: string): boolean {
        const lastAlert = this.lastAlertTime.get(alertType);
        return !lastAlert || (Date.now() - lastAlert) > this.alertCooldown;
    }

    private cleanupOldEvents(): void {
        const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000); // Keep 24 hours
        const initialCount = this.events.length;

        this.events = this.events.filter(event => event.timestamp > cutoffTime);

        const removedCount = initialCount - this.events.length;
        if (removedCount > 0) {
            logger.debug(`Cleaned up ${removedCount} old OpenAI usage events`);
        }
    }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const openaiUsageTracker = new OpenAIUsageTracker();
