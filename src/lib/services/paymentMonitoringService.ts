/**
 * Payment Monitoring and Alerting Service
 * Provides comprehensive monitoring for payment failures and system health
 * Requirements: 1.3, 4.3, 5.4, 7.4 - Error logging and monitoring for payment failures
 */

import { logger } from '../logger';
import { ErrorCategory, ErrorMonitor, ErrorSeverity, PaymentError } from '../utils/errorHandling';
import { razorpayService } from './razorpay';
import { DegradationMode, razorpayDegradationService } from './razorpayDegradationService';

export interface PaymentMetrics {
    totalPayments: number;
    successfulPayments: number;
    failedPayments: number;
    successRate: number;
    averageProcessingTime: number;
    errorsByCategory: Record<ErrorCategory, number>;
    errorsBySeverity: Record<ErrorSeverity, number>;
}

export interface SystemHealthMetrics {
    razorpayService: {
        healthy: boolean;
        circuitBreakerState: string;
        errorRate: number;
        lastSuccessfulCall: Date | null;
    };
    webhookProcessing: {
        healthy: boolean;
        pendingRetries: number;
        failedWebhooks: number;
        averageProcessingTime: number;
    };
    degradationService: {
        mode: DegradationMode;
        fallbacksUsed: number;
        lastModeChange: Date | null;
    };
}

export interface PaymentAlertRule {
    id: string;
    name: string;
    condition: (metrics: PaymentMetrics) => boolean;
    severity: ErrorSeverity;
    cooldownMs: number;
    lastTriggered?: Date;
    enabled: boolean;
    type: 'payment';
}

export interface SystemAlertRule {
    id: string;
    name: string;
    condition: (health: SystemHealthMetrics) => boolean;
    severity: ErrorSeverity;
    cooldownMs: number;
    lastTriggered?: Date;
    enabled: boolean;
    type: 'system';
}

export type AlertRule = PaymentAlertRule | SystemAlertRule;

/**
 * Payment Monitoring Service
 * Monitors payment system health and triggers alerts
 */
export class PaymentMonitoringService {
    private errorMonitor: ErrorMonitor;
    private metrics: PaymentMetrics;
    private systemHealth: SystemHealthMetrics;
    private alertRules: Map<string, AlertRule> = new Map();
    private monitoringIntervalMs = 60000; // 1 minute
    private metricsHistory: Array<{ timestamp: Date; metrics: PaymentMetrics }> = [];
    private maxHistorySize = 1440; // 24 hours of minute-by-minute data

    constructor() {
        this.errorMonitor = ErrorMonitor.getInstance();
        this.metrics = this.initializeMetrics();
        this.systemHealth = this.initializeSystemHealth();
        this.setupDefaultAlertRules();
        this.startMonitoring();
    }

    /**
     * Initialize payment metrics
     */
    private initializeMetrics(): PaymentMetrics {
        return {
            totalPayments: 0,
            successfulPayments: 0,
            failedPayments: 0,
            successRate: 100,
            averageProcessingTime: 0,
            errorsByCategory: Object.values(ErrorCategory).reduce(
                (acc, category) => ({ ...acc, [category]: 0 }),
                {} as Record<ErrorCategory, number>
            ),
            errorsBySeverity: Object.values(ErrorSeverity).reduce(
                (acc, severity) => ({ ...acc, [severity]: 0 }),
                {} as Record<ErrorSeverity, number>
            ),
        };
    }

    /**
     * Initialize system health metrics
     */
    private initializeSystemHealth(): SystemHealthMetrics {
        return {
            razorpayService: {
                healthy: true,
                circuitBreakerState: 'CLOSED',
                errorRate: 0,
                lastSuccessfulCall: null,
            },
            webhookProcessing: {
                healthy: true,
                pendingRetries: 0,
                failedWebhooks: 0,
                averageProcessingTime: 0,
            },
            degradationService: {
                mode: DegradationMode.NORMAL,
                fallbacksUsed: 0,
                lastModeChange: null,
            },
        };
    }

    /**
     * Setup default alert rules
     */
    private setupDefaultAlertRules(): void {
        const defaultRules: AlertRule[] = [
            {
                id: 'high-error-rate',
                name: 'High Payment Error Rate',
                condition: (metrics: PaymentMetrics) => metrics.successRate < 90,
                severity: ErrorSeverity.HIGH,
                cooldownMs: 300000, // 5 minutes
                enabled: true,
                type: 'payment',
            },
            {
                id: 'critical-error-rate',
                name: 'Critical Payment Error Rate',
                condition: (metrics: PaymentMetrics) => metrics.successRate < 75,
                severity: ErrorSeverity.CRITICAL,
                cooldownMs: 180000, // 3 minutes
                enabled: true,
                type: 'payment',
            },
            {
                id: 'circuit-breaker-open',
                name: 'Razorpay Circuit Breaker Open',
                condition: (health: SystemHealthMetrics) =>
                    health.razorpayService.circuitBreakerState === 'OPEN',
                severity: ErrorSeverity.HIGH,
                cooldownMs: 600000, // 10 minutes
                enabled: true,
                type: 'system',
            },
            {
                id: 'service-degraded',
                name: 'Service in Degraded Mode',
                condition: (health: SystemHealthMetrics) =>
                    health.degradationService.mode !== DegradationMode.NORMAL,
                severity: ErrorSeverity.MEDIUM,
                cooldownMs: 900000, // 15 minutes
                enabled: true,
                type: 'system',
            },
            {
                id: 'high-webhook-failures',
                name: 'High Webhook Failure Rate',
                condition: (health: SystemHealthMetrics) =>
                    health.webhookProcessing.failedWebhooks > 10,
                severity: ErrorSeverity.MEDIUM,
                cooldownMs: 300000, // 5 minutes
                enabled: true,
                type: 'system',
            },
        ];

        defaultRules.forEach(rule => {
            this.alertRules.set(rule.id, rule);
        });

        logger.info('Default alert rules configured', {
            ruleCount: defaultRules.length,
        });
    }

    /**
     * Record a payment attempt
     */
    recordPaymentAttempt(success: boolean, processingTimeMs: number, error?: PaymentError): void {
        this.metrics.totalPayments++;

        if (success) {
            this.metrics.successfulPayments++;
        } else {
            this.metrics.failedPayments++;

            if (error) {
                this.metrics.errorsByCategory[error.category]++;
                this.metrics.errorsBySeverity[error.severity]++;
            }
        }

        // Update success rate
        this.metrics.successRate = (this.metrics.successfulPayments / this.metrics.totalPayments) * 100;

        // Update average processing time (simple moving average)
        this.metrics.averageProcessingTime =
            (this.metrics.averageProcessingTime + processingTimeMs) / 2;

        logger.debug('Payment attempt recorded', {
            success,
            processingTimeMs,
            totalPayments: this.metrics.totalPayments,
            successRate: this.metrics.successRate,
        });
    }

    /**
     * Update system health metrics
     */
    updateSystemHealth(): void {
        // Update Razorpay service health
        const razorpayHealth = razorpayService.getHealthStatus();
        this.systemHealth.razorpayService = {
            healthy: razorpayHealth.healthy,
            circuitBreakerState: razorpayHealth.circuitBreaker.state,
            errorRate: this.calculateErrorRate(),
            lastSuccessfulCall: this.getLastSuccessfulCall(),
        };

        // Update degradation service health
        const degradationStatus = razorpayDegradationService.getDegradationStatus();
        this.systemHealth.degradationService = {
            mode: degradationStatus.mode,
            fallbacksUsed: this.getFallbacksUsed(),
            lastModeChange: this.getLastModeChange(),
        };

        // Update webhook processing health
        this.systemHealth.webhookProcessing = {
            healthy: this.isWebhookProcessingHealthy(),
            pendingRetries: this.getPendingWebhookRetries(),
            failedWebhooks: this.getFailedWebhooks(),
            averageProcessingTime: this.getAverageWebhookProcessingTime(),
        };
    }

    /**
     * Check alert rules and trigger alerts if necessary
     */
    private checkAlertRules(): void {
        const now = new Date();

        for (const [ruleId, rule] of this.alertRules.entries()) {
            if (!rule.enabled) continue;

            // Check cooldown
            if (rule.lastTriggered &&
                (now.getTime() - rule.lastTriggered.getTime()) < rule.cooldownMs) {
                continue;
            }

            let shouldTrigger = false;

            try {
                // Check if rule condition is met based on rule type
                if (rule.type === 'payment') {
                    shouldTrigger = (rule as PaymentAlertRule).condition(this.metrics);
                } else if (rule.type === 'system') {
                    shouldTrigger = (rule as SystemAlertRule).condition(this.systemHealth);
                }

                if (shouldTrigger) {
                    this.triggerAlert(rule);
                    rule.lastTriggered = now;
                }
            } catch (error) {
                logger.error('Error checking alert rule', {
                    ruleId,
                    ruleName: rule.name,
                    error: error instanceof Error ? error.message : String(error),
                });
            }
        }
    }

    /**
     * Trigger an alert
     */
    private triggerAlert(rule: AlertRule): void {
        const alertPayload = {
            ruleId: rule.id,
            ruleName: rule.name,
            severity: rule.severity,
            timestamp: new Date(),
            metrics: this.metrics,
            systemHealth: this.systemHealth,
        };

        logger.error(`ALERT TRIGGERED: ${rule.name}`, undefined, alertPayload);

        // In production, you would:
        // - Send to monitoring systems (DataDog, New Relic, etc.)
        // - Send notifications (Slack, PagerDuty, email, etc.)
        // - Update dashboards
        // - Store alert history

        this.recordAlert(rule, alertPayload);
    }

    /**
     * Record alert for history tracking
     */
    private recordAlert(rule: AlertRule, payload: any): void {
        // In production, store alert in database or monitoring system
        logger.info('Alert recorded', {
            ruleId: rule.id,
            severity: rule.severity,
            timestamp: payload.timestamp,
        });
    }

    /**
     * Start monitoring loop
     */
    private startMonitoring(): void {
        setInterval(() => {
            this.updateSystemHealth();
            this.checkAlertRules();
            this.updateMetricsHistory();
            this.cleanupOldMetrics();
        }, this.monitoringIntervalMs);

        logger.info('Payment monitoring started', {
            intervalMs: this.monitoringIntervalMs,
        });
    }

    /**
     * Update metrics history
     */
    private updateMetricsHistory(): void {
        this.metricsHistory.push({
            timestamp: new Date(),
            metrics: { ...this.metrics },
        });

        // Keep only recent history
        if (this.metricsHistory.length > this.maxHistorySize) {
            this.metricsHistory = this.metricsHistory.slice(-this.maxHistorySize);
        }
    }

    /**
     * Clean up old metrics
     */
    private cleanupOldMetrics(): void {
        // Reset daily counters at midnight
        const now = new Date();
        if (now.getHours() === 0 && now.getMinutes() === 0) {
            this.resetDailyMetrics();
        }

        // Clean up error monitor metrics
        this.errorMonitor.clearOldMetrics();
    }

    /**
     * Reset daily metrics
     */
    private resetDailyMetrics(): void {
        logger.info('Resetting daily metrics');
        this.metrics = this.initializeMetrics();
    }

    /**
     * Get current metrics
     */
    getMetrics(): PaymentMetrics {
        return { ...this.metrics };
    }

    /**
     * Get system health
     */
    getSystemHealth(): SystemHealthMetrics {
        this.updateSystemHealth();
        return { ...this.systemHealth };
    }

    /**
     * Get metrics history
     */
    getMetricsHistory(hours: number = 24): Array<{ timestamp: Date; metrics: PaymentMetrics }> {
        const cutoff = new Date(Date.now() - (hours * 60 * 60 * 1000));
        return this.metricsHistory.filter(entry => entry.timestamp >= cutoff);
    }

    /**
     * Add custom alert rule
     */
    addAlertRule(rule: AlertRule): void {
        this.alertRules.set(rule.id, rule);
        logger.info('Custom alert rule added', {
            ruleId: rule.id,
            ruleName: rule.name,
        });
    }

    /**
     * Remove alert rule
     */
    removeAlertRule(ruleId: string): void {
        this.alertRules.delete(ruleId);
        logger.info('Alert rule removed', { ruleId });
    }

    /**
     * Enable/disable alert rule
     */
    toggleAlertRule(ruleId: string, enabled: boolean): void {
        const rule = this.alertRules.get(ruleId);
        if (rule) {
            rule.enabled = enabled;
            logger.info('Alert rule toggled', { ruleId, enabled });
        }
    }

    // Helper methods for system health calculations
    private calculateErrorRate(): number {
        if (this.metrics.totalPayments === 0) return 0;
        return (this.metrics.failedPayments / this.metrics.totalPayments) * 100;
    }

    private getLastSuccessfulCall(): Date | null {
        // In production, this would track actual successful API calls
        return this.metrics.successfulPayments > 0 ? new Date() : null;
    }

    private getFallbacksUsed(): number {
        // In production, this would track actual fallback usage
        return 0;
    }

    private getLastModeChange(): Date | null {
        // In production, this would track actual mode changes
        return null;
    }

    private isWebhookProcessingHealthy(): boolean {
        // In production, this would check actual webhook processing health
        return true;
    }

    private getPendingWebhookRetries(): number {
        // In production, this would check actual pending retries
        return 0;
    }

    private getFailedWebhooks(): number {
        // In production, this would check actual failed webhooks
        return 0;
    }

    private getAverageWebhookProcessingTime(): number {
        // In production, this would calculate actual processing times
        return 0;
    }
}

// Export singleton instance
export const paymentMonitoringService = new PaymentMonitoringService();