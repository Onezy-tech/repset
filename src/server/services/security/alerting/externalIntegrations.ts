import type { SecurityAuditEvent } from '../../../types/permission';
import type { SecurityAlert } from '../monitoring/securityDashboard';

/**
 * External monitoring tool configuration
 */
export interface ExternalToolConfig {
    type: 'DATADOG' | 'SPLUNK' | 'ELASTIC' | 'NEWRELIC' | 'PAGERDUTY' | 'SLACK' | 'TEAMS';
    enabled: boolean;
    apiKey?: string;
    endpoint?: string;
    channel?: string;
    webhookUrl?: string;
    customHeaders?: Record<string, string>;
    retryAttempts: number;
    timeout: number; // milliseconds
}

/**
 * Integration result interface
 */
export interface IntegrationResult {
    success: boolean;
    statusCode?: number;
    response?: any;
    error?: string;
    timestamp: Date;
}

/**
 * External monitoring integrations service
 * Handles integration with external security monitoring and alerting tools
 */
export class ExternalMonitoringIntegrations {
    private configs: Map<string, ExternalToolConfig> = new Map();
    private integrationHistory: Array<{
        toolType: string;
        event: 'ALERT' | 'EVENT' | 'METRIC';
        result: IntegrationResult;
    }> = [];

    constructor() {
        this.initializeDefaultConfigs();
    }

    /**
     * Configure external tool integration
     * @param toolType Type of external tool
     * @param config Tool configuration
     */
    configureIntegration(toolType: ExternalToolConfig['type'], config: ExternalToolConfig): void {
        this.configs.set(toolType, config);
    }

    /**
     * Send security alert to external tools
     * @param alert Security alert to send
     * @param toolTypes Optional specific tools to send to
     */
    async sendAlertToExternalTools(
        alert: SecurityAlert,
        toolTypes?: ExternalToolConfig['type'][]
    ): Promise<Map<string, IntegrationResult>> {
        const results = new Map<string, IntegrationResult>();
        const targetTools = toolTypes || Array.from(this.configs.keys()) as ExternalToolConfig['type'][];

        for (const toolType of targetTools) {
            const config = this.configs.get(toolType);
            if (!config || !config.enabled) continue;

            try {
                const result = await this.sendAlertToTool(toolType, alert, config);
                results.set(toolType, result);

                this.integrationHistory.push({
                    toolType,
                    event: 'ALERT',
                    result
                });
            } catch (error) {
                const errorResult: IntegrationResult = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    timestamp: new Date()
                };
                results.set(toolType, errorResult);

                this.integrationHistory.push({
                    toolType,
                    event: 'ALERT',
                    result: errorResult
                });
            }
        }

        return results;
    }

    /**
     * Send security event to external tools for monitoring
     * @param event Security audit event
     * @param toolTypes Optional specific tools to send to
     */
    async sendEventToExternalTools(
        event: SecurityAuditEvent,
        toolTypes?: ExternalToolConfig['type'][]
    ): Promise<Map<string, IntegrationResult>> {
        const results = new Map<string, IntegrationResult>();
        const targetTools = toolTypes || Array.from(this.configs.keys()) as ExternalToolConfig['type'][];

        for (const toolType of targetTools) {
            const config = this.configs.get(toolType);
            if (!config || !config.enabled) continue;

            try {
                const result = await this.sendEventToTool(toolType, event, config);
                results.set(toolType, result);

                this.integrationHistory.push({
                    toolType,
                    event: 'EVENT',
                    result
                });
            } catch (error) {
                const errorResult: IntegrationResult = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    timestamp: new Date()
                };
                results.set(toolType, errorResult);
            }
        }

        return results;
    }

    /**
     * Send security metrics to external tools
     * @param metrics Security metrics object
     * @param toolTypes Optional specific tools to send to
     */
    async sendMetricsToExternalTools(
        metrics: Record<string, number>,
        toolTypes?: ExternalToolConfig['type'][]
    ): Promise<Map<string, IntegrationResult>> {
        const results = new Map<string, IntegrationResult>();
        const targetTools = toolTypes || Array.from(this.configs.keys()) as ExternalToolConfig['type'][];

        for (const toolType of targetTools) {
            const config = this.configs.get(toolType);
            if (!config || !config.enabled) continue;

            try {
                const result = await this.sendMetricsToTool(toolType, metrics, config);
                results.set(toolType, result);

                this.integrationHistory.push({
                    toolType,
                    event: 'METRIC',
                    result
                });
            } catch (error) {
                const errorResult: IntegrationResult = {
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                    timestamp: new Date()
                };
                results.set(toolType, errorResult);
            }
        }

        return results;
    }

    /**
     * Test integration with external tool
     * @param toolType Type of tool to test
     * @returns Test result
     */
    async testIntegration(toolType: ExternalToolConfig['type']): Promise<IntegrationResult> {
        const config = this.configs.get(toolType);
        if (!config) {
            return {
                success: false,
                error: `No configuration found for ${toolType}`,
                timestamp: new Date()
            };
        }

        const testAlert: SecurityAlert = {
            id: 'test-alert',
            type: 'LOW',
            title: 'Integration Test Alert',
            description: 'This is a test alert to verify integration',
            timestamp: new Date(),
            isResolved: false,
            metadata: { test: true }
        };

        return await this.sendAlertToTool(toolType, testAlert, config);
    }

    /**
     * Get integration status for all configured tools
     * @returns Map of tool statuses
     */
    getIntegrationStatus(): Map<string, {
        enabled: boolean;
        lastSuccess?: Date;
        lastError?: string;
        successRate: number;
    }> {
        const status = new Map();

        for (const [toolType, config] of this.configs.entries()) {
            const toolHistory = this.integrationHistory
                .filter(h => h.toolType === toolType)
                .slice(-10); // Last 10 attempts

            const successCount = toolHistory.filter(h => h.result.success).length;
            const successRate = toolHistory.length > 0 ? successCount / toolHistory.length : 0;

            const lastSuccess = toolHistory
                .filter(h => h.result.success)
                .pop()?.result.timestamp;

            const lastError = toolHistory
                .filter(h => !h.result.success)
                .pop()?.result.error;

            status.set(toolType, {
                enabled: config.enabled,
                lastSuccess,
                lastError,
                successRate
            });
        }

        return status;
    }

    /**
     * Get integration history
     * @param toolType Optional tool type filter
     * @param limit Maximum number of records to return
     * @returns Integration history
     */
    getIntegrationHistory(toolType?: string, limit = 100) {
        let history = this.integrationHistory;

        if (toolType) {
            history = history.filter(h => h.toolType === toolType);
        }

        return history
            .sort((a, b) => b.result.timestamp.getTime() - a.result.timestamp.getTime())
            .slice(0, limit);
    }

    /**
     * Send alert to specific external tool
     * @param toolType Type of external tool
     * @param alert Security alert
     * @param config Tool configuration
     * @returns Integration result
     */
    private async sendAlertToTool(
        toolType: ExternalToolConfig['type'],
        alert: SecurityAlert,
        config: ExternalToolConfig
    ): Promise<IntegrationResult> {
        switch (toolType) {
            case 'DATADOG':
                return await this.sendToDatadog(alert, config);

            case 'SPLUNK':
                return await this.sendToSplunk(alert, config);

            case 'ELASTIC':
                return await this.sendToElastic(alert, config);

            case 'NEWRELIC':
                return await this.sendToNewRelic(alert, config);

            case 'PAGERDUTY':
                return await this.sendToPagerDuty(alert, config);

            case 'SLACK':
                return await this.sendToSlack(alert, config);

            case 'TEAMS':
                return await this.sendToTeams(alert, config);

            default:
                throw new Error(`Unsupported tool type: ${toolType}`);
        }
    }

    /**
     * Send event to specific external tool
     * @param toolType Type of external tool
     * @param event Security audit event
     * @param config Tool configuration
     * @returns Integration result
     */
    private async sendEventToTool(
        toolType: ExternalToolConfig['type'],
        event: SecurityAuditEvent,
        config: ExternalToolConfig
    ): Promise<IntegrationResult> {
        // Convert event to appropriate format for each tool
        const eventData = this.formatEventForTool(toolType, event);

        switch (toolType) {
            case 'DATADOG':
                return await this.sendEventToDatadog(eventData, config);

            case 'SPLUNK':
                return await this.sendEventToSplunk(eventData, config);

            case 'ELASTIC':
                return await this.sendEventToElastic(eventData, config);

            default:
                // Other tools might not support raw event ingestion
                return {
                    success: false,
                    error: `Event ingestion not supported for ${toolType}`,
                    timestamp: new Date()
                };
        }
    }

    /**
     * Send metrics to specific external tool
     * @param toolType Type of external tool
     * @param metrics Security metrics
     * @param config Tool configuration
     * @returns Integration result
     */
    private async sendMetricsToTool(
        toolType: ExternalToolConfig['type'],
        metrics: Record<string, number>,
        config: ExternalToolConfig
    ): Promise<IntegrationResult> {
        switch (toolType) {
            case 'DATADOG':
                return await this.sendMetricsToDatadog(metrics, config);

            case 'NEWRELIC':
                return await this.sendMetricsToNewRelic(metrics, config);

            default:
                return {
                    success: false,
                    error: `Metrics ingestion not supported for ${toolType}`,
                    timestamp: new Date()
                };
        }
    }

    /**
     * Send alert to Datadog (placeholder implementation)
     */
    private async sendToDatadog(alert: SecurityAlert, config: ExternalToolConfig): Promise<IntegrationResult> {
        // Datadog Events API integration would go here
        console.log('Sending alert to Datadog:', alert.title);

        return {
            success: true,
            statusCode: 200,
            response: { event_id: 'dd_event_123' },
            timestamp: new Date()
        };
    }

    /**
     * Send alert to Splunk (placeholder implementation)
     */
    private async sendToSplunk(alert: SecurityAlert, config: ExternalToolConfig): Promise<IntegrationResult> {
        // Splunk HTTP Event Collector integration would go here
        console.log('Sending alert to Splunk:', alert.title);

        return {
            success: true,
            statusCode: 200,
            response: { text: 'Success', code: 0 },
            timestamp: new Date()
        };
    }

    /**
     * Send alert to Elasticsearch (placeholder implementation)
     */
    private async sendToElastic(alert: SecurityAlert, config: ExternalToolConfig): Promise<IntegrationResult> {
        // Elasticsearch integration would go here
        console.log('Sending alert to Elasticsearch:', alert.title);

        return {
            success: true,
            statusCode: 201,
            response: { _id: 'elastic_doc_123', result: 'created' },
            timestamp: new Date()
        };
    }

    /**
     * Send alert to New Relic (placeholder implementation)
     */
    private async sendToNewRelic(alert: SecurityAlert, config: ExternalToolConfig): Promise<IntegrationResult> {
        // New Relic Events API integration would go here
        console.log('Sending alert to New Relic:', alert.title);

        return {
            success: true,
            statusCode: 200,
            response: { success: true },
            timestamp: new Date()
        };
    }

    /**
     * Send alert to PagerDuty (placeholder implementation)
     */
    private async sendToPagerDuty(alert: SecurityAlert, config: ExternalToolConfig): Promise<IntegrationResult> {
        // PagerDuty Events API integration would go here
        console.log('Sending alert to PagerDuty:', alert.title);

        return {
            success: true,
            statusCode: 202,
            response: { status: 'success', incident_key: 'pd_incident_123' },
            timestamp: new Date()
        };
    }

    /**
     * Send alert to Slack (placeholder implementation)
     */
    private async sendToSlack(alert: SecurityAlert, config: ExternalToolConfig): Promise<IntegrationResult> {
        // Slack Webhook integration would go here
        console.log('Sending alert to Slack:', alert.title);

        return {
            success: true,
            statusCode: 200,
            response: 'ok',
            timestamp: new Date()
        };
    }

    /**
     * Send alert to Microsoft Teams (placeholder implementation)
     */
    private async sendToTeams(alert: SecurityAlert, config: ExternalToolConfig): Promise<IntegrationResult> {
        // Microsoft Teams Webhook integration would go here
        console.log('Sending alert to Teams:', alert.title);

        return {
            success: true,
            statusCode: 200,
            response: '1',
            timestamp: new Date()
        };
    }

    /**
     * Send event to Datadog (placeholder implementation)
     */
    private async sendEventToDatadog(eventData: any, config: ExternalToolConfig): Promise<IntegrationResult> {
        console.log('Sending event to Datadog');
        return { success: true, statusCode: 200, timestamp: new Date() };
    }

    /**
     * Send event to Splunk (placeholder implementation)
     */
    private async sendEventToSplunk(eventData: any, config: ExternalToolConfig): Promise<IntegrationResult> {
        console.log('Sending event to Splunk');
        return { success: true, statusCode: 200, timestamp: new Date() };
    }

    /**
     * Send event to Elasticsearch (placeholder implementation)
     */
    private async sendEventToElastic(eventData: any, config: ExternalToolConfig): Promise<IntegrationResult> {
        console.log('Sending event to Elasticsearch');
        return { success: true, statusCode: 201, timestamp: new Date() };
    }

    /**
     * Send metrics to Datadog (placeholder implementation)
     */
    private async sendMetricsToDatadog(metrics: Record<string, number>, config: ExternalToolConfig): Promise<IntegrationResult> {
        console.log('Sending metrics to Datadog');
        return { success: true, statusCode: 200, timestamp: new Date() };
    }

    /**
     * Send metrics to New Relic (placeholder implementation)
     */
    private async sendMetricsToNewRelic(metrics: Record<string, number>, config: ExternalToolConfig): Promise<IntegrationResult> {
        console.log('Sending metrics to New Relic');
        return { success: true, statusCode: 200, timestamp: new Date() };
    }

    /**
     * Format event data for specific external tool
     * @param toolType Type of external tool
     * @param event Security audit event
     * @returns Formatted event data
     */
    private formatEventForTool(toolType: ExternalToolConfig['type'], event: SecurityAuditEvent): any {
        const baseData = {
            timestamp: event.timestamp.toISOString(),
            userId: event.userId,
            action: event.action,
            resource: event.resource,
            result: event.result,
            severity: event.severity,
            ipAddress: event.ipAddress,
            userAgent: event.userAgent
        };

        switch (toolType) {
            case 'DATADOG':
                return {
                    title: `Security Event: ${event.action}`,
                    text: `User ${event.userId} performed ${event.action} on ${event.resource}`,
                    tags: [`severity:${event.severity}`, `result:${event.result}`],
                    ...baseData
                };

            case 'SPLUNK':
                return {
                    event: baseData,
                    sourcetype: 'security_audit',
                    source: 'rbac_system'
                };

            case 'ELASTIC':
                return {
                    '@timestamp': event.timestamp.toISOString(),
                    event_type: 'security_audit',
                    ...baseData
                };

            default:
                return baseData;
        }
    }

    /**
     * Initialize default configurations
     */
    private initializeDefaultConfigs(): void {
        // Default configurations for common tools
        this.configs.set('DATADOG', {
            type: 'DATADOG',
            enabled: false,
            endpoint: 'https://api.datadoghq.com/api/v1/events',
            retryAttempts: 3,
            timeout: 5000
        });

        this.configs.set('SPLUNK', {
            type: 'SPLUNK',
            enabled: false,
            endpoint: 'https://your-splunk-instance.com:8088/services/collector/event',
            retryAttempts: 3,
            timeout: 5000
        });

        this.configs.set('SLACK', {
            type: 'SLACK',
            enabled: false,
            retryAttempts: 3,
            timeout: 5000
        });
    }
}

// Export singleton instance
export const externalMonitoringIntegrations = new ExternalMonitoringIntegrations();