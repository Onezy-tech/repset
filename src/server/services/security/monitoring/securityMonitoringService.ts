import type { SecurityAuditEvent } from '../../../types/permission';
import { securityAuditor } from '../securityAuditor';
import { securityDashboard } from './securityDashboard';
import { securityEventStream } from './securityEventStream';
import { threatDetectionEngine } from './threatDetection';

/**
 * Configuration for security monitoring
 */
export interface SecurityMonitoringConfig {
    enableRealTimeMonitoring: boolean;
    enableThreatDetection: boolean;
    enableAutomaticAlerting: boolean;
    threatDetectionRules: string[]; // Rule IDs to enable
    alertThresholds: {
        criticalEventThreshold: number;
        highRiskScoreThreshold: number;
        violationRateThreshold: number;
    };
    retentionPeriod: number; // Days to retain monitoring data
}

/**
 * Comprehensive security monitoring service
 * Integrates all security monitoring components for real-time threat detection and alerting
 */
export class SecurityMonitoringService {
    private config: SecurityMonitoringConfig;
    private isInitialized = false;
    private monitoringInterval?: NodeJS.Timeout;

    constructor(config?: Partial<SecurityMonitoringConfig>) {
        this.config = {
            enableRealTimeMonitoring: true,
            enableThreatDetection: true,
            enableAutomaticAlerting: true,
            threatDetectionRules: [
                'multiple_failed_attempts',
                'admin_escalation_attempt',
                'cross_gym_access',
                'rapid_requests',
                'suspicious_ip'
            ],
            alertThresholds: {
                criticalEventThreshold: 5,
                highRiskScoreThreshold: 80,
                violationRateThreshold: 0.3
            },
            retentionPeriod: 90,
            ...config
        };
    }

    /**
     * Initialize the security monitoring system
     */
    async initialize(): Promise<void> {
        if (this.isInitialized) {
            console.warn('Security monitoring service is already initialized');
            return;
        }

        try {
            console.log('Initializing security monitoring service...');

            // Configure threat detection rules
            this.configureThreatDetection();

            // Start real-time monitoring if enabled
            if (this.config.enableRealTimeMonitoring) {
                this.startRealTimeMonitoring();
            }

            // Start periodic monitoring tasks
            this.startPeriodicTasks();

            this.isInitialized = true;
            console.log('Security monitoring service initialized successfully');
        } catch (error) {
            console.error('Failed to initialize security monitoring service:', error);
            throw error;
        }
    }

    /**
     * Shutdown the security monitoring system
     */
    async shutdown(): Promise<void> {
        if (!this.isInitialized) return;

        console.log('Shutting down security monitoring service...');

        // Stop real-time monitoring
        securityEventStream.stopProcessing();

        // Clear monitoring interval
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = undefined;
        }

        this.isInitialized = false;
        console.log('Security monitoring service shut down');
    }

    /**
     * Process a security event through the monitoring pipeline
     * @param event Security audit event to process
     */
    async processSecurityEvent(event: SecurityAuditEvent): Promise<void> {
        if (!this.isInitialized) {
            console.warn('Security monitoring service not initialized, skipping event processing');
            return;
        }

        try {
            // Log the event
            if (event.result === 'DENIED') {
                await securityAuditor.logSecurityViolation(event);
                securityEventStream.emitViolation(event);
            } else {
                await securityAuditor.logAccess(event);
                securityEventStream.emitSecurityEvent(event, 'ACCESS_GRANTED');
            }

            // Run threat detection if enabled
            if (this.config.enableThreatDetection) {
                await threatDetectionEngine.analyzeEvent(event);
            }

            // Check for automatic alerting conditions
            if (this.config.enableAutomaticAlerting) {
                await this.checkAlertingConditions(event);
            }
        } catch (error) {
            console.error('Error processing security event:', error);
            // Don't throw - monitoring should not break the main application flow
        }
    }

    /**
     * Get comprehensive security status
     * @returns Current security monitoring status
     */
    async getSecurityStatus(): Promise<{
        isActive: boolean;
        config: SecurityMonitoringConfig;
        metrics: any;
        recentAlerts: any[];
        threatDetectionStatus: {
            activeRules: number;
            recentDetections: number;
        };
    }> {
        const metrics = await securityDashboard.getDashboardMetrics(24);
        const recentAlerts = securityDashboard.getActiveAlerts(10);
        const threatRules = threatDetectionEngine.getEnabledRules();

        return {
            isActive: this.isInitialized,
            config: this.config,
            metrics,
            recentAlerts,
            threatDetectionStatus: {
                activeRules: threatRules.length,
                recentDetections: securityEventStream.getEventsByType('THREAT_DETECTED', 10).length
            }
        };
    }

    /**
     * Update monitoring configuration
     * @param newConfig Partial configuration to update
     */
    updateConfig(newConfig: Partial<SecurityMonitoringConfig>): void {
        this.config = { ...this.config, ...newConfig };

        // Reconfigure threat detection rules
        this.configureThreatDetection();

        console.log('Security monitoring configuration updated');
    }

    /**
     * Get security dashboard metrics
     * @param timeRange Time range in hours
     * @returns Dashboard metrics
     */
    async getDashboardMetrics(timeRange = 24) {
        return await securityDashboard.getDashboardMetrics(timeRange);
    }

    /**
     * Get security events with filtering
     * @param filters Event filters
     * @returns Filtered security events
     */
    async getSecurityEvents(filters: any) {
        return await securityDashboard.getSecurityEvents(filters);
    }

    /**
     * Create a manual security alert
     * @param alert Alert details
     * @returns Created alert
     */
    createAlert(alert: any) {
        return securityDashboard.createAlert(alert);
    }

    /**
     * Resolve a security alert
     * @param alertId Alert ID
     * @param resolvedBy User who resolved the alert
     * @returns Updated alert
     */
    resolveAlert(alertId: string, resolvedBy: string) {
        return securityDashboard.resolveAlert(alertId, resolvedBy);
    }

    /**
     * Configure threat detection rules based on config
     */
    private configureThreatDetection(): void {
        const allRules = threatDetectionEngine.getRules();

        // Enable/disable rules based on configuration
        allRules.forEach(rule => {
            const shouldEnable = this.config.threatDetectionRules.includes(rule.id);
            threatDetectionEngine.setRuleEnabled(rule.id, shouldEnable);
        });
    }

    /**
     * Start real-time monitoring
     */
    private startRealTimeMonitoring(): void {
        securityEventStream.startProcessing();
        console.log('Real-time security monitoring started');
    }

    /**
     * Start periodic monitoring tasks
     */
    private startPeriodicTasks(): void {
        // Run monitoring tasks every 5 minutes
        this.monitoringInterval = setInterval(async () => {
            try {
                await this.runPeriodicChecks();
            } catch (error) {
                console.error('Error in periodic security monitoring:', error);
            }
        }, 5 * 60 * 1000); // 5 minutes

        console.log('Periodic security monitoring tasks started');
    }

    /**
     * Run periodic security checks
     */
    private async runPeriodicChecks(): Promise<void> {
        // Check for patterns that might not be caught in real-time
        const recentEvents = securityEventStream.getRecentEvents(100);

        // Check violation rate
        const violations = recentEvents.filter(e => e.event.result === 'DENIED');
        const violationRate = violations.length / Math.max(recentEvents.length, 1);

        if (violationRate > this.config.alertThresholds.violationRateThreshold) {
            securityDashboard.createAlert({
                type: 'HIGH',
                title: 'High Security Violation Rate',
                description: `Security violation rate is ${Math.round(violationRate * 100)}% (threshold: ${Math.round(this.config.alertThresholds.violationRateThreshold * 100)}%)`,
                metadata: {
                    violationRate,
                    threshold: this.config.alertThresholds.violationRateThreshold,
                    recentViolations: violations.length,
                    totalEvents: recentEvents.length
                }
            });
        }

        // Check for critical event clusters
        const criticalEvents = recentEvents.filter(e => e.event.severity === 'CRITICAL');
        if (criticalEvents.length >= this.config.alertThresholds.criticalEventThreshold) {
            securityDashboard.createAlert({
                type: 'CRITICAL',
                title: 'Critical Security Event Cluster',
                description: `${criticalEvents.length} critical security events detected in recent activity`,
                metadata: {
                    criticalEventCount: criticalEvents.length,
                    threshold: this.config.alertThresholds.criticalEventThreshold
                }
            });
        }
    }

    /**
     * Check conditions for automatic alerting
     * @param event Security audit event
     */
    private async checkAlertingConditions(event: SecurityAuditEvent): Promise<void> {
        // Check for immediate high-risk conditions
        if (event.severity === 'CRITICAL' && event.result === 'DENIED') {
            securityDashboard.createAlert({
                type: 'CRITICAL',
                title: 'Critical Security Violation',
                description: `Critical security violation: ${event.action} on ${event.resource}`,
                userId: event.userId,
                gymId: event.gymId,
                resourceId: event.resourceId,
                metadata: {
                    event: {
                        action: event.action,
                        resource: event.resource,
                        reason: event.reason,
                        ipAddress: event.ipAddress
                    }
                }
            });
        }

        // Check for admin resource access attempts
        if (event.result === 'DENIED' &&
            (event.resource.toLowerCase().includes('admin') || event.action.toLowerCase().includes('admin'))) {
            securityDashboard.createAlert({
                type: 'HIGH',
                title: 'Unauthorized Admin Access Attempt',
                description: `Attempt to access admin resource: ${event.resource}`,
                userId: event.userId,
                gymId: event.gymId,
                resourceId: event.resourceId,
                metadata: {
                    event: {
                        action: event.action,
                        resource: event.resource,
                        reason: event.reason,
                        ipAddress: event.ipAddress
                    }
                }
            });
        }
    }
}

// Export singleton instance
export const securityMonitoringService = new SecurityMonitoringService();