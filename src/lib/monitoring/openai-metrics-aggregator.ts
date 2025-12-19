/**
 * OpenAI Metrics Aggregator
 * Provides periodic metrics collection, aggregation, and reporting
 */

import { logger } from '../logger';
import { openaiLogger } from './openai-logger';
import { openaiUsageTracker, type UsageMetrics } from './openai-usage-tracker';

// ============================================================================
// Metrics Aggregation Types
// ============================================================================

export interface MetricsPeriod {
    start: Date;
    end: Date;
    duration: string; // e.g., '1h', '24h', '7d'
}

export interface AggregatedMetrics {
    period: MetricsPeriod;
    usage: UsageMetrics;
    trends: {
        requestTrend: 'increasing' | 'decreasing' | 'stable';
        costTrend: 'increasing' | 'decreasing' | 'stable';
        errorTrend: 'increasing' | 'decreasing' | 'stable';
        performanceTrend: 'improving' | 'degrading' | 'stable';
    };
    alerts: Array<{
        type: 'cost' | 'usage' | 'performance' | 'error';
        severity: 'low' | 'medium' | 'high' | 'critical';
        message: string;
        value: number;
        threshold: number;
        timestamp: Date;
    }>;
    recommendations: Array<{
        type: 'optimization' | 'cost_saving' | 'performance' | 'reliability';
        priority: 'low' | 'medium' | 'high';
        message: string;
        estimatedImpact: string;
    }>;
}

export interface MetricsSnapshot {
    timestamp: Date;
    metrics: UsageMetrics;
    systemHealth: {
        errorRate: number;
        averageResponseTime: number;
        cacheHitRate: number;
        rateLimitUtilization: number;
    };
}

export interface TrendAnalysis {
    metric: string;
    currentValue: number;
    previousValue: number;
    changePercent: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    significance: 'low' | 'medium' | 'high';
}

// ============================================================================
// Metrics Aggregator Class
// ============================================================================

export class OpenAIMetricsAggregator {
    private static instance: OpenAIMetricsAggregator;
    private snapshots: MetricsSnapshot[] = [];
    private readonly maxSnapshots = 1000; // Keep last 1000 snapshots
    private aggregationInterval: NodeJS.Timeout | null = null;
    private reportingInterval: NodeJS.Timeout | null = null;

    private constructor() {
        this.startPeriodicCollection();
        this.startPeriodicReporting();
    }

    public static getInstance(): OpenAIMetricsAggregator {
        if (!OpenAIMetricsAggregator.instance) {
            OpenAIMetricsAggregator.instance = new OpenAIMetricsAggregator();
        }
        return OpenAIMetricsAggregator.instance;
    }

    /**
     * Start periodic metrics collection
     */
    private startPeriodicCollection(): void {
        // Collect metrics every 5 minutes
        this.aggregationInterval = setInterval(() => {
            this.collectSnapshot();
        }, 5 * 60 * 1000);

        // Collect initial snapshot
        this.collectSnapshot();
    }

    /**
     * Start periodic reporting
     */
    private startPeriodicReporting(): void {
        // Generate reports every hour
        this.reportingInterval = setInterval(() => {
            this.generateHourlyReport();
        }, 60 * 60 * 1000);

        // Generate daily reports at midnight
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        const msUntilMidnight = tomorrow.getTime() - now.getTime();

        setTimeout(() => {
            this.generateDailyReport();
            // Then every 24 hours
            setInterval(() => {
                this.generateDailyReport();
            }, 24 * 60 * 60 * 1000);
        }, msUntilMidnight);
    }

    /**
     * Collect current metrics snapshot
     */
    private collectSnapshot(): void {
        try {
            const now = new Date();
            const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

            const metrics = openaiUsageTracker.getUsageMetrics({ start: oneHourAgo, end: now });
            const performanceSummary = openaiUsageTracker.getPerformanceSummary();

            const snapshot: MetricsSnapshot = {
                timestamp: now,
                metrics,
                systemHealth: {
                    errorRate: performanceSummary.currentStatus.errorRate,
                    averageResponseTime: performanceSummary.currentStatus.averageResponseTime,
                    cacheHitRate: metrics.totalRequests > 0 ? (metrics.cacheHits / metrics.totalRequests) * 100 : 0,
                    rateLimitUtilization: 0, // This would need to be calculated from rate limiter
                },
            };

            this.snapshots.push(snapshot);

            // Trim snapshots if we exceed max
            if (this.snapshots.length > this.maxSnapshots) {
                this.snapshots = this.snapshots.slice(-this.maxSnapshots);
            }

            // Only log metrics if there are requests or errors to report
            if (metrics.totalRequests > 0 || snapshot.systemHealth.errorRate > 0) {
                logger.debug('Metrics snapshot collected', {
                    timestamp: snapshot.timestamp.toISOString(),
                    totalRequests: metrics.totalRequests,
                    errorRate: snapshot.systemHealth.errorRate,
                    averageResponseTime: snapshot.systemHealth.averageResponseTime,
                });
            }

        } catch (error) {
            logger.error('Failed to collect metrics snapshot', error);
        }
    }

    /**
     * Generate aggregated metrics for a specific period
     */
    generateAggregatedMetrics(period: MetricsPeriod): AggregatedMetrics {
        const usage = openaiUsageTracker.getUsageMetrics({ start: period.start, end: period.end });
        const trends = this.analyzeTrends(period);
        const alerts = this.generateAlerts(usage, period);
        const recommendations = this.generateRecommendations(usage, trends);

        return {
            period,
            usage,
            trends,
            alerts,
            recommendations,
        };
    }

    /**
     * Analyze trends for the given period
     */
    private analyzeTrends(period: MetricsPeriod): AggregatedMetrics['trends'] {
        const currentMetrics = openaiUsageTracker.getUsageMetrics({ start: period.start, end: period.end });

        // Get previous period for comparison
        const periodDuration = period.end.getTime() - period.start.getTime();
        const previousStart = new Date(period.start.getTime() - periodDuration);
        const previousEnd = period.start;
        const previousMetrics = openaiUsageTracker.getUsageMetrics({ start: previousStart, end: previousEnd });

        return {
            requestTrend: this.calculateTrend(currentMetrics.totalRequests, previousMetrics.totalRequests),
            costTrend: this.calculateTrend(currentMetrics.estimatedTotalCost, previousMetrics.estimatedTotalCost),
            errorTrend: this.calculateTrend(currentMetrics.failedRequests, previousMetrics.failedRequests),
            performanceTrend: this.calculatePerformanceTrend(currentMetrics.averageResponseTime, previousMetrics.averageResponseTime),
        };
    }

    /**
     * Calculate trend direction
     */
    private calculateTrend(current: number, previous: number): 'increasing' | 'decreasing' | 'stable' {
        if (previous === 0) return current > 0 ? 'increasing' : 'stable';

        const changePercent = ((current - previous) / previous) * 100;

        if (changePercent > 10) return 'increasing';
        if (changePercent < -10) return 'decreasing';
        return 'stable';
    }

    /**
     * Calculate performance trend (lower response time is better)
     */
    private calculatePerformanceTrend(current: number, previous: number): 'improving' | 'degrading' | 'stable' {
        if (previous === 0) return current > 0 ? 'degrading' : 'stable';

        const changePercent = ((current - previous) / previous) * 100;

        if (changePercent > 20) return 'degrading';
        if (changePercent < -20) return 'improving';
        return 'stable';
    }

    /**
     * Generate alerts based on current metrics
     */
    private generateAlerts(usage: UsageMetrics, period: MetricsPeriod): AggregatedMetrics['alerts'] {
        const alerts: AggregatedMetrics['alerts'] = [];

        // Cost alerts
        const hourlyCost = usage.costPerHour;
        if (hourlyCost > 50) {
            alerts.push({
                type: 'cost',
                severity: 'critical',
                message: `Hourly cost is extremely high: $${hourlyCost.toFixed(2)}`,
                value: hourlyCost,
                threshold: 50,
                timestamp: new Date(),
            });
        } else if (hourlyCost > 20) {
            alerts.push({
                type: 'cost',
                severity: 'high',
                message: `Hourly cost is high: $${hourlyCost.toFixed(2)}`,
                value: hourlyCost,
                threshold: 20,
                timestamp: new Date(),
            });
        }

        // Error rate alerts
        const errorRate = usage.totalRequests > 0 ? (usage.failedRequests / usage.totalRequests) * 100 : 0;
        if (errorRate > 20) {
            alerts.push({
                type: 'error',
                severity: 'critical',
                message: `Error rate is very high: ${errorRate.toFixed(1)}%`,
                value: errorRate,
                threshold: 20,
                timestamp: new Date(),
            });
        } else if (errorRate > 10) {
            alerts.push({
                type: 'error',
                severity: 'high',
                message: `Error rate is elevated: ${errorRate.toFixed(1)}%`,
                value: errorRate,
                threshold: 10,
                timestamp: new Date(),
            });
        }

        // Performance alerts
        if (usage.averageResponseTime > 10000) {
            alerts.push({
                type: 'performance',
                severity: 'high',
                message: `Average response time is very slow: ${(usage.averageResponseTime / 1000).toFixed(1)}s`,
                value: usage.averageResponseTime,
                threshold: 10000,
                timestamp: new Date(),
            });
        } else if (usage.averageResponseTime > 5000) {
            alerts.push({
                type: 'performance',
                severity: 'medium',
                message: `Average response time is slow: ${(usage.averageResponseTime / 1000).toFixed(1)}s`,
                value: usage.averageResponseTime,
                threshold: 5000,
                timestamp: new Date(),
            });
        }

        // Usage alerts
        if (usage.requestsPerHour > 1000) {
            alerts.push({
                type: 'usage',
                severity: 'medium',
                message: `Request rate is high: ${usage.requestsPerHour.toFixed(0)} requests/hour`,
                value: usage.requestsPerHour,
                threshold: 1000,
                timestamp: new Date(),
            });
        }

        return alerts;
    }

    /**
     * Generate optimization recommendations
     */
    private generateRecommendations(usage: UsageMetrics, trends: AggregatedMetrics['trends']): AggregatedMetrics['recommendations'] {
        const recommendations: AggregatedMetrics['recommendations'] = [];

        // Cache optimization
        const cacheHitRate = usage.totalRequests > 0 ? (usage.cacheHits / usage.totalRequests) * 100 : 0;
        if (cacheHitRate < 30 && usage.totalRequests > 10) {
            recommendations.push({
                type: 'performance',
                priority: 'medium',
                message: 'Low cache hit rate detected. Consider implementing more aggressive caching strategies.',
                estimatedImpact: 'Could reduce costs by 20-40% and improve response times',
            });
        }

        // Cost optimization
        if (trends.costTrend === 'increasing' && usage.estimatedTotalCost > 10) {
            recommendations.push({
                type: 'cost_saving',
                priority: 'high',
                message: 'Rising costs detected. Review model usage and consider using more cost-effective models for simpler tasks.',
                estimatedImpact: 'Could reduce costs by 30-50%',
            });
        }

        // Performance optimization
        if (usage.averageResponseTime > 3000) {
            recommendations.push({
                type: 'performance',
                priority: 'medium',
                message: 'High response times detected. Consider reducing max_tokens or using faster models for time-sensitive requests.',
                estimatedImpact: 'Could improve response times by 40-60%',
            });
        }

        // Error rate optimization
        const errorRate = usage.totalRequests > 0 ? (usage.failedRequests / usage.totalRequests) * 100 : 0;
        if (errorRate > 5) {
            recommendations.push({
                type: 'reliability',
                priority: 'high',
                message: 'Elevated error rate detected. Review error patterns and implement better retry strategies.',
                estimatedImpact: 'Could improve reliability by 50-80%',
            });
        }

        // Model optimization
        const gpt4Usage = usage.modelUsage['gpt-4']?.requests || 0;
        const totalRequests = usage.totalRequests;
        if (gpt4Usage > totalRequests * 0.5 && totalRequests > 20) {
            recommendations.push({
                type: 'cost_saving',
                priority: 'medium',
                message: 'High GPT-4 usage detected. Consider using GPT-3.5-turbo for simpler tasks.',
                estimatedImpact: 'Could reduce costs by 60-80%',
            });
        }

        return recommendations;
    }

    /**
     * Generate hourly report
     */
    private generateHourlyReport(): void {
        try {
            const now = new Date();
            const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

            const period: MetricsPeriod = {
                start: oneHourAgo,
                end: now,
                duration: '1h',
            };

            const aggregatedMetrics = this.generateAggregatedMetrics(period);

            // Log summary metrics
            openaiLogger.logUsageSummary('hourly', {
                requests: aggregatedMetrics.usage.totalRequests,
                tokens: aggregatedMetrics.usage.totalTokensUsed,
                cost: aggregatedMetrics.usage.estimatedTotalCost,
                errorRate: aggregatedMetrics.usage.totalRequests > 0
                    ? (aggregatedMetrics.usage.failedRequests / aggregatedMetrics.usage.totalRequests) * 100
                    : 0,
                averageResponseTime: aggregatedMetrics.usage.averageResponseTime,
                topModels: Object.entries(aggregatedMetrics.usage.modelUsage)
                    .map(([model, usage]) => ({ model, usage: usage.requests }))
                    .sort((a, b) => b.usage - a.usage)
                    .slice(0, 3),
            });

            // Log alerts
            aggregatedMetrics.alerts.forEach(alert => {
                openaiLogger.logCostAlert(alert.type, alert.value, alert.threshold);
            });

        } catch (error) {
            logger.error('Failed to generate hourly report', error);
        }
    }

    /**
     * Generate daily report
     */
    private generateDailyReport(): void {
        try {
            const now = new Date();
            const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

            const period: MetricsPeriod = {
                start: oneDayAgo,
                end: now,
                duration: '24h',
            };

            const aggregatedMetrics = this.generateAggregatedMetrics(period);

            // Log comprehensive daily summary
            logger.info('OpenAI daily usage report', {
                period: period.duration,
                usage: {
                    totalRequests: aggregatedMetrics.usage.totalRequests,
                    successfulRequests: aggregatedMetrics.usage.successfulRequests,
                    failedRequests: aggregatedMetrics.usage.failedRequests,
                    totalTokens: aggregatedMetrics.usage.totalTokensUsed,
                    totalCost: Math.round(aggregatedMetrics.usage.estimatedTotalCost * 100) / 100,
                    averageResponseTime: Math.round(aggregatedMetrics.usage.averageResponseTime),
                    cacheHitRate: aggregatedMetrics.usage.totalRequests > 0
                        ? Math.round((aggregatedMetrics.usage.cacheHits / aggregatedMetrics.usage.totalRequests) * 100)
                        : 0,
                },
                trends: aggregatedMetrics.trends,
                alerts: aggregatedMetrics.alerts.length,
                recommendations: aggregatedMetrics.recommendations.length,
                modelBreakdown: aggregatedMetrics.usage.modelUsage,
            });

        } catch (error) {
            logger.error('Failed to generate daily report', error);
        }
    }

    /**
     * Get recent snapshots for analysis
     */
    getRecentSnapshots(count = 12): MetricsSnapshot[] {
        return this.snapshots.slice(-count);
    }

    /**
     * Get trend analysis for a specific metric
     */
    getTrendAnalysis(metric: keyof UsageMetrics, periods = 12): TrendAnalysis[] {
        const recentSnapshots = this.getRecentSnapshots(periods);
        const trends: TrendAnalysis[] = [];

        for (let i = 1; i < recentSnapshots.length; i++) {
            const current = recentSnapshots[i];
            const previous = recentSnapshots[i - 1];

            if (!current || !previous) continue;

            const currentValue = current.metrics[metric] as number;
            const previousValue = previous.metrics[metric] as number;

            if (typeof currentValue === 'number' && typeof previousValue === 'number') {
                const changePercent = previousValue !== 0 ? ((currentValue - previousValue) / previousValue) * 100 : 0;

                trends.push({
                    metric,
                    currentValue,
                    previousValue,
                    changePercent,
                    trend: this.calculateTrend(currentValue, previousValue),
                    significance: Math.abs(changePercent) > 50 ? 'high' : Math.abs(changePercent) > 20 ? 'medium' : 'low',
                });
            }
        }

        return trends;
    }

    /**
     * Stop periodic collection and reporting
     */
    stop(): void {
        if (this.aggregationInterval) {
            clearInterval(this.aggregationInterval);
            this.aggregationInterval = null;
        }
        if (this.reportingInterval) {
            clearInterval(this.reportingInterval);
            this.reportingInterval = null;
        }
        logger.info('OpenAI metrics aggregator stopped');
    }

    /**
     * Clear all collected snapshots
     */
    clearSnapshots(): void {
        this.snapshots = [];
        logger.info('OpenAI metrics snapshots cleared');
    }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const openaiMetricsAggregator = OpenAIMetricsAggregator.getInstance();
