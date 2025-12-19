/**
 * Infrastructure Health Monitor
 * 
 * Comprehensive monitoring service for Redis and CSP health tracking.
 * Provides health status reporting, metrics collection, and alerting
 * for infrastructure services.
 */

import { CSPViolationEvent, cspViolationHandler } from '../../../lib/csp/csp-violation-handler';
import { logError } from '../../../lib/errors/enhanced-logger';
import {
    infrastructureCspViolationHandler,
    infrastructureRedisErrorHandler
} from '../../../lib/errors/infrastructure-error-handlers';
import { CacheHealthStatus, EnhancedCacheService, getEnhancedCacheService } from '../cache/enhancedCacheService';
import { RedisConnectionManager, RedisHealthStatus, getRedisManager } from '../cache/redisManager';

/**
 * CSP health status interface
 */
export interface CSPHealthStatus {
    isHealthy: boolean;
    violationCount: number;
    razorpayViolations: number;
    lastViolation?: Date;
    criticalViolations: number;
    lastHealthCheck: Date;
}

/**
 * Infrastructure alert interface
 */
export interface InfrastructureAlert {
    id: string;
    type: 'redis_connection' | 'csp_violation' | 'configuration_error' | 'performance_degradation';
    severity: 'low' | 'medium' | 'high' | 'critical';
    message: string;
    timestamp: Date;
    resolved: boolean;
    resolvedAt?: Date;
    metadata?: Record<string, any>;
}

/**
 * Infrastructure health status interface
 */
export interface InfrastructureHealth {
    redis: RedisHealthStatus;
    cache: CacheHealthStatus;
    csp: CSPHealthStatus;
    overall: 'healthy' | 'degraded' | 'unhealthy';
    lastChecked: Date;
    uptime: number;
    alerts: InfrastructureAlert[];
    metrics: InfrastructureMetrics;
}

/**
 * Infrastructure metrics interface
 */
export interface InfrastructureMetrics {
    redisConnectionAttempts: number;
    redisConnectionFailures: number;
    cacheHitRate: number;
    cacheMissRate: number;
    cspViolationsPerHour: number;
    averageResponseTime: number;
    errorRate: number;
    lastMetricsReset: Date;
}
/**

 * Infrastructure Health Monitor
 * 
 * Monitors Redis connection health, CSP violations, and overall infrastructure status.
 * Provides comprehensive health reporting, metrics collection, and alerting capabilities.
 */
export class InfrastructureMonitor {
    private redisManager: RedisConnectionManager;
    private cacheService: EnhancedCacheService;
    private alerts: InfrastructureAlert[] = [];
    private metrics: InfrastructureMetrics;
    private startTime: Date;
    private healthCheckInterval?: NodeJS.Timeout;
    private metricsInterval?: NodeJS.Timeout;
    private readonly logger = console;

    constructor(
        redisManager?: RedisConnectionManager,
        cacheService?: EnhancedCacheService
    ) {
        this.redisManager = redisManager || getRedisManager();
        this.cacheService = cacheService || getEnhancedCacheService();
        this.startTime = new Date();

        // Initialize metrics
        this.metrics = {
            redisConnectionAttempts: 0,
            redisConnectionFailures: 0,
            cacheHitRate: 0,
            cacheMissRate: 0,
            cspViolationsPerHour: 0,
            averageResponseTime: 0,
            errorRate: 0,
            lastMetricsReset: new Date()
        };

        // Register error handler callbacks
        this.registerErrorHandlerCallbacks();
    }

    /**
     * Start infrastructure monitoring with periodic health checks
     */
    startMonitoring(healthCheckInterval: number = 30000, metricsInterval: number = 60000): void {
        this.logger.info('🔍 Starting infrastructure monitoring...', {
            healthCheckInterval,
            metricsInterval
        });

        // Start periodic health checks
        this.healthCheckInterval = setInterval(async () => {
            try {
                await this.performHealthCheck();
            } catch (error) {
                this.logger.error('Health check failed:', error);
            }
        }, healthCheckInterval);

        // Start periodic metrics collection
        this.metricsInterval = setInterval(() => {
            try {
                this.updateMetrics();
            } catch (error) {
                this.logger.error('Metrics update failed:', error);
            }
        }, metricsInterval);

        // Perform initial health check
        this.performHealthCheck().catch(error => {
            this.logger.error('Initial health check failed:', error);
        });

        this.logger.info('✅ Infrastructure monitoring started');
    }

    /**
     * Stop infrastructure monitoring
     */
    stopMonitoring(): void {
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
            this.healthCheckInterval = undefined;
        }

        if (this.metricsInterval) {
            clearInterval(this.metricsInterval);
            this.metricsInterval = undefined;
        }

        this.logger.info('🛑 Infrastructure monitoring stopped');
    }

    /**
     * Monitor Redis connection health
     */
    async monitorRedisHealth(): Promise<RedisHealthStatus> {
        try {
            this.metrics.redisConnectionAttempts++;

            // Ensure Redis connection is initialized before checking health
            if (!this.redisManager.isRedisConnected()) {
                await this.redisManager.initializeConnection();
            }

            const healthStatus = await this.redisManager.getHealthStatus();

            if (!healthStatus.connected) {
                this.metrics.redisConnectionFailures++;

                // Create alert for Redis connection failure
                this.createAlert({
                    type: 'redis_connection',
                    severity: 'high',
                    message: `Redis connection failed: ${healthStatus.connectionError || 'Unknown error'}`,
                    metadata: {
                        connectionType: healthStatus.connectionType,
                        lastConnectionAttempt: healthStatus.lastConnectionAttempt
                    }
                });
            } else {
                // Resolve any existing Redis connection alerts
                this.resolveAlerts('redis_connection');
            }

            return healthStatus;
        } catch (error) {
            this.metrics.redisConnectionFailures++;

            const errorMessage = error instanceof Error ? error.message : 'Redis health check failed';

            logError(error instanceof Error ? error : new Error(errorMessage), {
                type: 'REDIS_HEALTH_CHECK_ERROR',
                timestamp: new Date().toISOString(),
                severity: 'HIGH'
            });

            this.createAlert({
                type: 'redis_connection',
                severity: 'critical',
                message: `Redis health monitoring failed: ${errorMessage}`,
                metadata: { error: errorMessage }
            });

            return {
                connected: false,
                lastConnectionAttempt: new Date(),
                connectionError: errorMessage,
                connectionType: 'none'
            };
        }
    }

    /**
     * Monitor CSP health and violations
     */
    monitorCSPHealth(): CSPHealthStatus {
        try {
            const cspStats = cspViolationHandler.getStats();
            const now = new Date();
            const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

            // Calculate violations per hour
            const recentViolations = cspStats.lastViolation && cspStats.lastViolation > oneHourAgo ?
                cspStats.totalViolations : 0;

            // Update metrics
            this.metrics.cspViolationsPerHour = recentViolations;

            // Determine health status
            const isHealthy = cspStats.totalViolations === 0 ||
                (cspStats.razorpayViolations === 0 && recentViolations < 10);

            // Create alerts for critical CSP violations
            if (cspStats.razorpayViolations > 0) {
                this.createAlert({
                    type: 'csp_violation',
                    severity: 'high',
                    message: `Razorpay CSP violations detected (${cspStats.razorpayViolations} violations)`,
                    metadata: {
                        razorpayViolations: cspStats.razorpayViolations,
                        totalViolations: cspStats.totalViolations,
                        lastViolation: cspStats.lastViolation
                    }
                });
            }

            if (recentViolations > 20) {
                this.createAlert({
                    type: 'csp_violation',
                    severity: 'medium',
                    message: `High CSP violation rate: ${recentViolations} violations in the last hour`,
                    metadata: {
                        violationsPerHour: recentViolations,
                        totalViolations: cspStats.totalViolations
                    }
                });
            }

            return {
                isHealthy,
                violationCount: cspStats.totalViolations,
                razorpayViolations: cspStats.razorpayViolations,
                lastViolation: cspStats.lastViolation,
                criticalViolations: recentViolations,
                lastHealthCheck: now
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'CSP health check failed';

            logError(error instanceof Error ? error : new Error(errorMessage), {
                type: 'CSP_HEALTH_CHECK_ERROR',
                timestamp: new Date().toISOString(),
                severity: 'MEDIUM'
            });

            return {
                isHealthy: false,
                violationCount: 0,
                razorpayViolations: 0,
                criticalViolations: 0,
                lastHealthCheck: new Date()
            };
        }
    }

    /**
     * Check overall infrastructure health
     */
    async checkInfrastructureHealth(): Promise<InfrastructureHealth> {
        const now = new Date();

        try {
            // Monitor individual components
            const redisHealth = await this.monitorRedisHealth();
            const cacheHealth = await this.cacheService.getCacheHealthStatus();
            const cspHealth = this.monitorCSPHealth();

            // Calculate overall health status
            const overall = this.calculateOverallHealth(redisHealth, cacheHealth, cspHealth);

            // Calculate uptime
            const uptime = Math.floor((now.getTime() - this.startTime.getTime()) / 1000);

            // Get active alerts
            const activeAlerts = this.getActiveAlerts();

            return {
                redis: redisHealth,
                cache: cacheHealth,
                csp: cspHealth,
                overall,
                lastChecked: now,
                uptime,
                alerts: activeAlerts,
                metrics: { ...this.metrics }
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Infrastructure health check failed';

            logError(error instanceof Error ? error : new Error(errorMessage), {
                type: 'INFRASTRUCTURE_HEALTH_CHECK_ERROR',
                timestamp: new Date().toISOString(),
                severity: 'HIGH'
            });

            // Return degraded health status
            return {
                redis: {
                    connected: false,
                    lastConnectionAttempt: now,
                    connectionError: 'Health check failed',
                    connectionType: 'none'
                },
                cache: {
                    isHealthy: false,
                    redisConnected: false,
                    fallbackMode: true,
                    lastHealthCheck: now,
                    errorRate: 1,
                    averageLatency: 0
                },
                csp: {
                    isHealthy: false,
                    violationCount: 0,
                    razorpayViolations: 0,
                    criticalViolations: 0,
                    lastHealthCheck: now
                },
                overall: 'unhealthy',
                lastChecked: now,
                uptime: Math.floor((now.getTime() - this.startTime.getTime()) / 1000),
                alerts: this.getActiveAlerts(),
                metrics: { ...this.metrics }
            };
        }
    }

    /**
     * Log CSP violation with monitoring context
     */
    logCSPViolation(violation: CSPViolationEvent): void {
        try {
            // Use infrastructure CSP violation handler
            infrastructureCspViolationHandler.handleViolation(violation);

            // Log with monitoring context
            this.logger.warn('🚨 CSP Violation Detected', {
                type: 'CSP_VIOLATION_MONITORING',
                blockedURI: violation.blockedURI,
                violatedDirective: violation.violatedDirective,
                timestamp: violation.timestamp,
                monitoring: {
                    totalViolations: cspViolationHandler.getStats().totalViolations,
                    razorpayViolations: cspViolationHandler.getStats().razorpayViolations
                }
            });

            // Update metrics
            this.updateCSPMetrics();

        } catch (error) {
            this.logger.error('Failed to log CSP violation:', error);
        }
    }

    /**
     * Get health metrics for monitoring dashboards
     */
    getHealthMetrics(): InfrastructureMetrics & {
        healthScore: number;
        activeAlertCount: number;
        criticalAlertCount: number;
        uptime: number;
    } {
        const activeAlerts = this.getActiveAlerts();
        const criticalAlerts = activeAlerts.filter(alert => alert.severity === 'critical');

        // Calculate health score (0-100)
        let healthScore = 100;

        // Deduct points for Redis issues
        if (this.metrics.redisConnectionFailures > 0) {
            healthScore -= Math.min(30, this.metrics.redisConnectionFailures * 5);
        }

        // Deduct points for CSP violations
        if (this.metrics.cspViolationsPerHour > 0) {
            healthScore -= Math.min(20, this.metrics.cspViolationsPerHour * 2);
        }

        // Deduct points for cache performance
        if (this.metrics.cacheHitRate < 0.8) {
            healthScore -= (0.8 - this.metrics.cacheHitRate) * 25;
        }

        // Deduct points for active alerts
        healthScore -= activeAlerts.length * 5;
        healthScore -= criticalAlerts.length * 15;

        healthScore = Math.max(0, Math.min(100, healthScore));

        return {
            ...this.metrics,
            healthScore,
            activeAlertCount: activeAlerts.length,
            criticalAlertCount: criticalAlerts.length,
            uptime: Math.floor((new Date().getTime() - this.startTime.getTime()) / 1000)
        };
    }

    /**
     * Create infrastructure alert
     */
    private createAlert(alertData: Omit<InfrastructureAlert, 'id' | 'timestamp' | 'resolved'>): void {
        // Check if similar alert already exists
        const existingAlert = this.alerts.find(alert =>
            alert.type === alertData.type &&
            alert.message === alertData.message &&
            !alert.resolved
        );

        if (existingAlert) {
            // Update existing alert timestamp
            existingAlert.timestamp = new Date();
            return;
        }

        const alert: InfrastructureAlert = {
            id: this.generateAlertId(),
            timestamp: new Date(),
            resolved: false,
            ...alertData
        };

        this.alerts.push(alert);

        // Log alert creation
        this.logger.warn(`🚨 Infrastructure Alert Created: ${alert.message}`, {
            alertId: alert.id,
            type: alert.type,
            severity: alert.severity,
            metadata: alert.metadata
        });

        // Keep only last 100 alerts to prevent memory issues
        if (this.alerts.length > 100) {
            this.alerts = this.alerts.slice(-100);
        }
    }

    /**
     * Resolve alerts of specific type
     */
    private resolveAlerts(type: InfrastructureAlert['type']): void {
        const now = new Date();
        let resolvedCount = 0;

        this.alerts.forEach(alert => {
            if (alert.type === type && !alert.resolved) {
                alert.resolved = true;
                alert.resolvedAt = now;
                resolvedCount++;
            }
        });

        if (resolvedCount > 0) {
            this.logger.info(`✅ Resolved ${resolvedCount} ${type} alerts`);
        }
    }

    /**
     * Get active (unresolved) alerts
     */
    private getActiveAlerts(): InfrastructureAlert[] {
        return this.alerts.filter(alert => !alert.resolved);
    }

    /**
     * Calculate overall health status
     */
    private calculateOverallHealth(
        redisHealth: RedisHealthStatus,
        cacheHealth: CacheHealthStatus,
        cspHealth: CSPHealthStatus
    ): 'healthy' | 'degraded' | 'unhealthy' {
        const criticalAlerts = this.getActiveAlerts().filter(alert => alert.severity === 'critical');

        // Unhealthy if critical alerts exist
        if (criticalAlerts.length > 0) {
            return 'unhealthy';
        }

        // Unhealthy if Redis is down and CSP has critical violations
        if (!redisHealth.connected && cspHealth.razorpayViolations > 0) {
            return 'unhealthy';
        }

        // Degraded if Redis is down or CSP has violations
        if (!redisHealth.connected || !cspHealth.isHealthy || !cacheHealth.isHealthy) {
            return 'degraded';
        }

        return 'healthy';
    }

    /**
     * Perform periodic health check
     */
    private async performHealthCheck(): Promise<void> {
        const health = await this.checkInfrastructureHealth();

        // Log health status periodically
        this.logger.info('🏥 Infrastructure Health Check', {
            overall: health.overall,
            redis: health.redis.connected,
            cache: health.cache.isHealthy,
            csp: health.csp.isHealthy,
            activeAlerts: health.alerts.length,
            uptime: health.uptime
        });

        // Create performance degradation alerts
        if (health.overall === 'degraded' || health.overall === 'unhealthy') {
            this.createAlert({
                type: 'performance_degradation',
                severity: health.overall === 'unhealthy' ? 'critical' : 'medium',
                message: `Infrastructure health is ${health.overall}`,
                metadata: {
                    redisConnected: health.redis.connected,
                    cacheHealthy: health.cache.isHealthy,
                    cspHealthy: health.csp.isHealthy,
                    activeAlerts: health.alerts.length
                }
            });
        } else {
            // Resolve performance degradation alerts when healthy
            this.resolveAlerts('performance_degradation');
        }
    }

    /**
     * Update infrastructure metrics
     */
    private updateMetrics(): void {
        try {
            // Update cache metrics
            const cacheStats = this.cacheService.getCacheStats();
            if (cacheStats.totalOperations > 0) {
                this.metrics.cacheHitRate = cacheStats.hitRate;
                this.metrics.cacheMissRate = 1 - cacheStats.hitRate;
            }

            // Update CSP metrics
            this.updateCSPMetrics();

            // Calculate error rate
            const totalOperations = this.metrics.redisConnectionAttempts + cacheStats.totalOperations;
            const totalErrors = this.metrics.redisConnectionFailures + cacheStats.errorCount;

            if (totalOperations > 0) {
                this.metrics.errorRate = totalErrors / totalOperations;
            }

        } catch (error) {
            this.logger.error('Failed to update metrics:', error);
        }
    }

    /**
     * Update CSP-related metrics
     */
    private updateCSPMetrics(): void {
        const cspStats = cspViolationHandler.getStats();
        const now = new Date();
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

        // Calculate violations in the last hour
        if (cspStats.lastViolation && cspStats.lastViolation > oneHourAgo) {
            this.metrics.cspViolationsPerHour = cspStats.totalViolations;
        } else {
            this.metrics.cspViolationsPerHour = 0;
        }
    }

    /**
     * Register callbacks with error handlers
     */
    private registerErrorHandlerCallbacks(): void {
        // Register Redis error callback
        infrastructureRedisErrorHandler.registerFallbackCallback((operation, error) => {
            this.createAlert({
                type: 'redis_connection',
                severity: 'medium',
                message: `Redis operation failed: ${operation}`,
                metadata: {
                    operation,
                    error: error.message
                }
            });
        });

        // Register CSP violation callback
        infrastructureCspViolationHandler.registerNotificationCallback((message, details) => {
            this.createAlert({
                type: 'csp_violation',
                severity: 'high',
                message,
                metadata: details
            });
        });
    }

    /**
     * Generate unique alert ID
     */
    private generateAlertId(): string {
        return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Reset metrics (useful for testing or periodic resets)
     */
    resetMetrics(): void {
        this.metrics = {
            redisConnectionAttempts: 0,
            redisConnectionFailures: 0,
            cacheHitRate: 0,
            cacheMissRate: 0,
            cspViolationsPerHour: 0,
            averageResponseTime: 0,
            errorRate: 0,
            lastMetricsReset: new Date()
        };

        this.logger.info('📊 Infrastructure metrics reset');
    }

    /**
     * Get infrastructure status summary for health check endpoints
     */
    async getStatusSummary(): Promise<{
        status: 'healthy' | 'degraded' | 'unhealthy';
        timestamp: string;
        services: {
            redis: boolean;
            cache: boolean;
            csp: boolean;
        };
        alerts: number;
        uptime: number;
    }> {
        const health = await this.checkInfrastructureHealth();

        return {
            status: health.overall,
            timestamp: health.lastChecked.toISOString(),
            services: {
                redis: health.redis.connected,
                cache: health.cache.isHealthy,
                csp: health.csp.isHealthy
            },
            alerts: health.alerts.length,
            uptime: health.uptime
        };
    }
}

// Singleton instance
let infrastructureMonitorInstance: InfrastructureMonitor | null = null;

/**
 * Get singleton instance of infrastructure monitor
 */
export function getInfrastructureMonitor(
    redisManager?: RedisConnectionManager,
    cacheService?: EnhancedCacheService
): InfrastructureMonitor {
    if (!infrastructureMonitorInstance) {
        infrastructureMonitorInstance = new InfrastructureMonitor(redisManager, cacheService);
    }
    return infrastructureMonitorInstance;
}

/**
 * Initialize infrastructure monitoring
 */
export async function initializeInfrastructureMonitoring(
    redisManager?: RedisConnectionManager,
    cacheService?: EnhancedCacheService,
    startMonitoring: boolean = true
): Promise<InfrastructureMonitor> {
    const monitor = getInfrastructureMonitor(redisManager, cacheService);

    if (startMonitoring) {
        monitor.startMonitoring();
    }

    return monitor;
}

/**
 * Cleanup infrastructure monitoring
 */
export async function cleanupInfrastructureMonitoring(): Promise<void> {
    if (infrastructureMonitorInstance) {
        infrastructureMonitorInstance.stopMonitoring();
        infrastructureMonitorInstance = null;
    }
}
