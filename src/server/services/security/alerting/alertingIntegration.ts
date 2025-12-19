import type { SecurityAuditEvent } from '../../../types/permission';
import type { SecurityAlert } from '../monitoring/securityDashboard';
import { securityDashboard } from '../monitoring/securityDashboard';
import { securityEventStream } from '../monitoring/securityEventStream';
import { externalMonitoringIntegrations } from './externalIntegrations';
import { securityAlertingService } from './securityAlertingService';

/**
 * Integration configuration for alerting system
 */
export interface AlertingIntegrationConfig {
    enableRealTimeAlerting: boolean;
    enableExternalIntegrations: boolean;
    alertOnViolations: boolean;
    alertOnThreats: boolean;
    alertOnSuspiciousActivity: boolean;
    externalToolsForAlerts: string[];
    externalToolsForEvents: string[];
    batchSize: number;
    batchInterval: number; // milliseconds
}

/**
 * Alerting integration service
 * Connects security monitoring with alerting and external integrations
 */
export class AlertingIntegrationService {
    private config: AlertingIntegrationConfig;
    private isInitialized = false;
    private eventBatch: SecurityAuditEvent[] = [];
    private batchTimer?: NodeJS.Timeout;

    constructor(config?: Partial<AlertingIntegrationConfig>) {
        this.config = {
            enableRealTimeAlerting: true,
            enableExternalIntegrations: true,
            alertOnViolations: true,
            alertOnThreats: true,
            alertOnSuspiciousActivity: true,
            externalToolsForAlerts: ['SLACK', 'EMAIL'],
            externalToolsForEvents: ['DATADOG', 'SPLUNK'],
            batchSize: 10,
            batchInterval: 30000, // 30 seconds
            ...config
        };
    }

    /**
     * Initialize the alerting integration
     */
    async initialize(): Promise<void> {
        if (this.isInitialized) {
            return;
        }

        try {
            // Set up event listeners for real-time alerting
            if (this.config.enableRealTimeAlerting) {
                this.setupEventListeners();
            }

            // Start batch processing for external integrations
            if (this.config.enableExternalIntegrations) {
                this.startBatchProcessing();
            }

            this.isInitialized = true;
            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to initialize alerting integration service:', error);
            throw error;
        }
    }

    /**
     * Shutdown the alerting integration
     */
    async shutdown(): Promise<void> {
        if (!this.isInitialized) return;

        // Remove event listeners
        securityEventStream.removeAllListeners('security_violation');
        securityEventStream.removeAllListeners('threat_detected');
        securityEventStream.removeAllListeners('suspicious_activity');
        securityEventStream.removeAllListeners('criticalEvent');

        // Clear batch timer
        if (this.batchTimer) {
            clearInterval(this.batchTimer);
            this.batchTimer = undefined;
        }

        // Process remaining batched events
        if (this.eventBatch.length > 0) {
            await this.processBatch();
        }

        this.isInitialized = false;
        }

    /**
     * Process security event through alerting pipeline
     * @param event Security audit event
     * @param alert Optional security alert
     */
    async processSecurityEvent(event: SecurityAuditEvent, alert?: SecurityAlert): Promise<void> {
        if (!this.isInitialized) {
            return;
        }

        try {
            // Process through alerting service
            await securityAlertingService.processSecurityEvent(event, alert);

            // Add to batch for external integrations
            if (this.config.enableExternalIntegrations) {
                this.addToBatch(event);
            }

            // Send to external tools immediately for high-severity events
            if (event.severity === 'CRITICAL' || event.severity === 'HIGH') {
                await this.sendToExternalTools(event, alert);
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error processing security event in alerting integration:', error);
        }
    }

    /**
     * Send alert to external monitoring tools
     * @param alert Security alert
     * @param toolTypes Optional specific tools to send to
     */
    async sendAlertToExternalTools(
        alert: SecurityAlert,
        toolTypes?: string[]
    ): Promise<void> {
        if (!this.config.enableExternalIntegrations) return;

        const targetTools = toolTypes || this.config.externalToolsForAlerts;

        try {
            const results = await externalMonitoringIntegrations.sendAlertToExternalTools(
                alert,
                targetTools as any[]
            );

            // Log results
            for (const [toolType, result] of results.entries()) {
                if (result.success) {
                    } else {
                    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Failed to send alert to ${toolType}:`, result.error);
                }
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error sending alert to external tools:', error);
        }
    }

    /**
     * Send security metrics to external tools
     * @param metrics Security metrics
     */
    async sendMetricsToExternalTools(metrics: Record<string, number>): Promise<void> {
        if (!this.config.enableExternalIntegrations) return;

        try {
            const results = await externalMonitoringIntegrations.sendMetricsToExternalTools(
                metrics,
                ['DATADOG', 'NEWRELIC'] as any[]
            );

            // Log results
            for (const [toolType, result] of results.entries()) {
                if (result.success) {
                    } else {
                    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Failed to send metrics to ${toolType}:`, result.error);
                }
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error sending metrics to external tools:', error);
        }
    }

    /**
     * Get integration status
     * @returns Integration status information
     */
    getIntegrationStatus(): {
        isActive: boolean;
        config: AlertingIntegrationConfig;
        externalToolStatus: Map<string, any>;
        alertingRules: number;
        batchedEvents: number;
    } {
        return {
            isActive: this.isInitialized,
            config: this.config,
            externalToolStatus: externalMonitoringIntegrations.getIntegrationStatus(),
            alertingRules: securityAlertingService.getEnabledAlertRules().length,
            batchedEvents: this.eventBatch.length
        };
    }

    /**
     * Update integration configuration
     * @param newConfig Partial configuration to update
     */
    updateConfig(newConfig: Partial<AlertingIntegrationConfig>): void {
        this.config = { ...this.config, ...newConfig };

        // Restart batch processing if interval changed
        if (newConfig.batchInterval && this.batchTimer) {
            clearInterval(this.batchTimer);
            this.startBatchProcessing();
        }

        }

    /**
     * Test external tool integrations
     * @param toolType Optional specific tool to test
     * @returns Test results
     */
    async testExternalIntegrations(toolType?: string): Promise<Map<string, any>> {
        const results = new Map();

        if (toolType) {
            const result = await externalMonitoringIntegrations.testIntegration(toolType as any);
            results.set(toolType, result);
        } else {
            // Test all configured tools
            const toolsToTest = [
                ...this.config.externalToolsForAlerts,
                ...this.config.externalToolsForEvents
            ];

            for (const tool of new Set(toolsToTest)) {
                try {
                    const result = await externalMonitoringIntegrations.testIntegration(tool as any);
                    results.set(tool, result);
                } catch (error) {
                    results.set(tool, {
                        success: false,
                        error: error instanceof Error ? error.message : 'Unknown error',
                        timestamp: new Date()
                    });
                }
            }
        }

        return results;
    }

    /**
     * Get recent integration activity
     * @param limit Maximum number of records to return
     * @returns Recent integration history
     */
    getRecentActivity(limit = 50) {
        return externalMonitoringIntegrations.getIntegrationHistory(undefined, limit);
    }

    /**
     * Setup event listeners for real-time alerting
     */
    private setupEventListeners(): void {
        // Listen for security violations
        if (this.config.alertOnViolations) {
            securityEventStream.on('security_violation', async (streamEvent) => {
                await this.handleSecurityViolation(streamEvent);
            });
        }

        // Listen for threat detections
        if (this.config.alertOnThreats) {
            securityEventStream.on('threat_detected', async (streamEvent) => {
                await this.handleThreatDetection(streamEvent);
            });
        }

        // Listen for suspicious activity
        if (this.config.alertOnSuspiciousActivity) {
            securityEventStream.on('suspicious_activity', async (streamEvent) => {
                await this.handleSuspiciousActivity(streamEvent);
            });
        }

        // Listen for critical events
        securityEventStream.on('criticalEvent', async (streamEvent) => {
            await this.handleCriticalEvent(streamEvent);
        });

        }

    /**
     * Handle security violation events
     */
    private async handleSecurityViolation(streamEvent: any): Promise<void> {
        const alert = securityDashboard.createAlert({
            type: 'HIGH',
            title: 'Security Violation Detected',
            description: `Security violation: ${streamEvent.event.action} on ${streamEvent.event.resource}`,
            userId: streamEvent.event.userId,
            gymId: streamEvent.event.gymId,
            resourceId: streamEvent.event.resourceId,
            metadata: streamEvent.metadata
        });

        await this.sendAlertToExternalTools(alert);
    }

    /**
     * Handle threat detection events
     */
    private async handleThreatDetection(streamEvent: any): Promise<void> {
        const alert = securityDashboard.createAlert({
            type: 'CRITICAL',
            title: 'Security Threat Detected',
            description: `Automated threat detection: ${streamEvent.metadata.detectionRules?.join(', ')}`,
            userId: streamEvent.event.userId,
            gymId: streamEvent.event.gymId,
            resourceId: streamEvent.event.resourceId,
            metadata: streamEvent.metadata
        });

        await this.sendAlertToExternalTools(alert);
    }

    /**
     * Handle suspicious activity events
     */
    private async handleSuspiciousActivity(streamEvent: any): Promise<void> {
        const alert = securityDashboard.createAlert({
            type: 'MEDIUM',
            title: 'Suspicious Activity Detected',
            description: `Suspicious activity: ${streamEvent.metadata.detectionRules?.join(', ')}`,
            userId: streamEvent.event.userId,
            gymId: streamEvent.event.gymId,
            resourceId: streamEvent.event.resourceId,
            metadata: streamEvent.metadata
        });

        await this.sendAlertToExternalTools(alert);
    }

    /**
     * Handle critical security events
     */
    private async handleCriticalEvent(streamEvent: any): Promise<void> {
        // Immediately send to external tools for critical events
        await this.sendToExternalTools(streamEvent.event);
    }

    /**
     * Start batch processing for external integrations
     */
    private startBatchProcessing(): void {
        this.batchTimer = setInterval(async () => {
            if (this.eventBatch.length > 0) {
                await this.processBatch();
            }
        }, this.config.batchInterval);

        }

    /**
     * Add event to batch for processing
     * @param event Security audit event
     */
    private addToBatch(event: SecurityAuditEvent): void {
        this.eventBatch.push(event);

        // Process batch if it reaches the configured size
        if (this.eventBatch.length >= this.config.batchSize) {
            this.processBatch().catch(error => {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error processing event batch:', error);
            });
        }
    }

    /**
     * Process batched events
     */
    private async processBatch(): Promise<void> {
        if (this.eventBatch.length === 0) return;

        const batch = [...this.eventBatch];
        this.eventBatch = [];

        try {
            // Send batch to external tools
            if (batch.length > 0) {
                const results = await externalMonitoringIntegrations.sendEventToExternalTools(
                    batch[0]!, // Non-null assertion since we verified batch.length > 0
                    this.config.externalToolsForEvents as any[]
                );
            } else {
                return;
            }

            } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error processing event batch:', error);

            // Re-add events to batch for retry (with limit to prevent infinite growth)
            if (this.eventBatch.length < this.config.batchSize * 2) {
                this.eventBatch.unshift(...batch);
            }
        }
    }

    /**
     * Send event to external tools immediately
     * @param event Security audit event
     * @param alert Optional security alert
     */
    private async sendToExternalTools(event: SecurityAuditEvent, alert?: SecurityAlert): Promise<void> {
        try {
            // Send event to monitoring tools
            await externalMonitoringIntegrations.sendEventToExternalTools(
                event,
                this.config.externalToolsForEvents as any[]
            );

            // Send alert to alerting tools if provided
            if (alert) {
                await externalMonitoringIntegrations.sendAlertToExternalTools(
                    alert,
                    this.config.externalToolsForAlerts as any[]
                );
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error sending to external tools:', error);
        }
    }
}

// Export singleton instance
export const alertingIntegrationService = new AlertingIntegrationService();
