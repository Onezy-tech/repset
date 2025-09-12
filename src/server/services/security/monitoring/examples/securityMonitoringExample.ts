/**
 * Example usage of the Security Monitoring and Alerting System
 * 
 * This file demonstrates how to integrate and use the comprehensive
 * security monitoring and alerting system in your application.
 */

import type { SecurityAuditEvent } from '../../../../types/permission';
import { alertingIntegrationService } from '../../alerting/alertingIntegration';
import { externalMonitoringIntegrations } from '../../alerting/externalIntegrations';
import { securityAlertingService } from '../../alerting/securityAlertingService';
import { securityDashboard } from '../securityDashboard';
import { securityMonitoringService } from '../securityMonitoringService';
import { threatDetectionEngine } from '../threatDetection';

/**
 * Example: Initialize the complete security monitoring system
 */
export async function initializeSecurityMonitoring(): Promise<void> {
    console.log('Initializing comprehensive security monitoring system...');

    try {
        // 1. Initialize the main security monitoring service
        await securityMonitoringService.initialize();

        // 2. Initialize the alerting integration service
        await alertingIntegrationService.initialize();

        // 3. Configure external tool integrations
        configureExternalIntegrations();

        // 4. Set up custom threat detection rules
        setupCustomThreatDetectionRules();

        // 5. Configure custom alert rules
        setupCustomAlertRules();

        console.log('Security monitoring system initialized successfully!');
    } catch (error) {
        console.error('Failed to initialize security monitoring system:', error);
        throw error;
    }
}

/**
 * Example: Configure external monitoring tool integrations
 */
function configureExternalIntegrations(): void {
    // Configure Slack integration
    externalMonitoringIntegrations.configureIntegration('SLACK', {
        type: 'SLACK',
        enabled: true,
        webhookUrl: process.env.SLACK_WEBHOOK_URL,
        channel: '#security-alerts',
        retryAttempts: 3,
        timeout: 5000
    });

    // Configure Datadog integration
    externalMonitoringIntegrations.configureIntegration('DATADOG', {
        type: 'DATADOG',
        enabled: true,
        apiKey: process.env.DATADOG_API_KEY,
        endpoint: 'https://api.datadoghq.com/api/v1/events',
        retryAttempts: 3,
        timeout: 5000
    });

    // Configure PagerDuty integration for critical alerts
    externalMonitoringIntegrations.configureIntegration('PAGERDUTY', {
        type: 'PAGERDUTY',
        enabled: true,
        apiKey: process.env.PAGERDUTY_API_KEY,
        retryAttempts: 3,
        timeout: 5000
    });

    console.log('External integrations configured');
}

/**
 * Example: Set up custom threat detection rules
 */
function setupCustomThreatDetectionRules(): void {
    // Add a custom rule for detecting API abuse
    threatDetectionEngine.addRule({
        id: 'api_abuse_detection',
        name: 'API Abuse Detection',
        description: 'Detects potential API abuse patterns',
        severity: 'HIGH',
        enabled: true,
        evaluate: async (event, context) => {
            // Check for rapid API calls from same user
            const userEvents = context.userHistory.filter(e =>
                e.timestamp >= new Date(Date.now() - (5 * 60 * 1000)) // Last 5 minutes
            );

            if (userEvents.length > 100) {
                return {
                    isMatch: true,
                    confidence: Math.min(50 + userEvents.length, 95),
                    reason: `${userEvents.length} API calls in 5 minutes`,
                    metadata: { apiCallCount: userEvents.length }
                };
            }

            return { isMatch: false, confidence: 0 };
        }
    });

    // Add a rule for detecting unusual gym access patterns
    threatDetectionEngine.addRule({
        id: 'unusual_gym_access',
        name: 'Unusual Gym Access Pattern',
        description: 'Detects users accessing gyms outside normal hours',
        severity: 'MEDIUM',
        enabled: true,
        evaluate: async (event, context) => {
            const hour = event.timestamp.getHours();

            // Consider access between 11 PM and 5 AM as unusual
            if ((hour >= 23 || hour <= 5) && event.gymId) {
                return {
                    isMatch: true,
                    confidence: 60,
                    reason: `Gym access at unusual hour: ${hour}:00`,
                    metadata: { accessHour: hour, gymId: event.gymId }
                };
            }

            return { isMatch: false, confidence: 0 };
        }
    });

    console.log('Custom threat detection rules configured');
}

/**
 * Example: Set up custom alert rules
 */
function setupCustomAlertRules(): void {
    // Alert rule for detecting data export attempts
    securityAlertingService.addAlertRule({
        id: 'data_export_attempts',
        name: 'Data Export Attempts',
        description: 'Alert on attempts to export sensitive data',
        enabled: true,
        conditions: [
            {
                type: 'PATTERN_MATCH',
                operator: 'CONTAINS',
                value: 'export',
                field: 'action'
            },
            {
                type: 'PATTERN_MATCH',
                operator: 'EQUALS',
                value: 'DENIED',
                field: 'result'
            }
        ],
        actions: [
            {
                type: 'EMAIL',
                enabled: true,
                config: {
                    recipients: ['security@company.com', 'admin@company.com'],
                    subject: 'ALERT: Unauthorized Data Export Attempt',
                    template: 'data_export_alert'
                }
            },
            {
                type: 'EXTERNAL_SYSTEM',
                enabled: true,
                config: {
                    systemType: 'SLACK',
                    channel: '#security-critical'
                }
            }
        ],
        cooldownPeriod: 15, // 15 minutes
        priority: 'CRITICAL',
        createdAt: new Date(),
        updatedAt: new Date()
    });

    // Alert rule for gym admin privilege changes
    securityAlertingService.addAlertRule({
        id: 'gym_admin_changes',
        name: 'Gym Admin Privilege Changes',
        description: 'Alert when gym admin privileges are modified',
        enabled: true,
        conditions: [
            {
                type: 'PATTERN_MATCH',
                operator: 'CONTAINS',
                value: 'admin',
                field: 'resource'
            },
            {
                type: 'PATTERN_MATCH',
                operator: 'CONTAINS',
                value: 'role',
                field: 'action'
            }
        ],
        actions: [
            {
                type: 'LOG',
                enabled: true,
                config: {
                    logLevel: 'WARN',
                    logFormat: 'SECURITY_AUDIT'
                }
            },
            {
                type: 'WEBHOOK',
                enabled: true,
                config: {
                    url: process.env.SECURITY_WEBHOOK_URL || 'https://example.com/webhook',
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                }
            }
        ],
        cooldownPeriod: 5,
        priority: 'HIGH',
        createdAt: new Date(),
        updatedAt: new Date()
    });

    console.log('Custom alert rules configured');
}

/**
 * Example: Process a security event through the monitoring system
 */
export async function processSecurityEventExample(): Promise<void> {
    // Create a sample security event
    const securityEvent: SecurityAuditEvent = {
        id: 'example-event-1',
        userId: 'user-123',
        action: 'access_admin_panel',
        resource: 'admin_dashboard',
        result: 'DENIED',
        reason: 'Insufficient permissions',
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        timestamp: new Date(),
        severity: 'HIGH',
        gymId: 'gym-456'
    };

    console.log('Processing security event through monitoring system...');

    // Process the event through the monitoring service
    await securityMonitoringService.processSecurityEvent(securityEvent);

    console.log('Security event processed successfully');
}

/**
 * Example: Get comprehensive security dashboard metrics
 */
export async function getSecurityDashboardExample(): Promise<void> {
    console.log('Retrieving security dashboard metrics...');

    try {
        // Get dashboard metrics for the last 24 hours
        const metrics = await securityDashboard.getDashboardMetrics(24);

        console.log('Security Dashboard Overview:');
        console.log(`- Total Events: ${metrics.overview.totalEvents}`);
        console.log(`- Security Violations: ${metrics.overview.securityViolations}`);
        console.log(`- Threats Detected: ${metrics.overview.threatsDetected}`);
        console.log(`- Active Users: ${metrics.overview.activeUsers}`);
        console.log(`- Risk Score: ${metrics.overview.riskScore}/100`);

        console.log('\nRecent Activity:');
        console.log(`- Recent Events: ${metrics.recentActivity.events.length}`);
        console.log(`- Recent Violations: ${metrics.recentActivity.violations.length}`);
        console.log(`- Recent Threats: ${metrics.recentActivity.threats.length}`);

        console.log('\nActive Alerts:');
        console.log(`- Total Alerts: ${metrics.alerts.length}`);
        console.log(`- Critical Alerts: ${metrics.alerts.filter(a => a.type === 'CRITICAL').length}`);

        console.log('\nThreat Detection:');
        console.log(`- Active Rules: ${metrics.threatDetection.activeRules}`);
        console.log(`- Detection Rate: ${(metrics.threatDetection.detectionRate * 100).toFixed(2)}%`);

    } catch (error) {
        console.error('Error retrieving dashboard metrics:', error);
    }
}

/**
 * Example: Test external integrations
 */
export async function testExternalIntegrationsExample(): Promise<void> {
    console.log('Testing external integrations...');

    try {
        const testResults = await alertingIntegrationService.testExternalIntegrations();

        for (const [toolType, result] of testResults.entries()) {
            console.log(`${toolType}: ${result.success ? 'SUCCESS' : 'FAILED'}`);
            if (!result.success) {
                console.log(`  Error: ${result.error}`);
            }
        }
    } catch (error) {
        console.error('Error testing external integrations:', error);
    }
}

/**
 * Example: Create and resolve a security alert
 */
export async function securityAlertLifecycleExample(): Promise<void> {
    console.log('Demonstrating security alert lifecycle...');

    // Create a security alert
    const alert = securityDashboard.createAlert({
        type: 'HIGH',
        title: 'Suspicious Login Activity',
        description: 'Multiple failed login attempts detected from IP 192.168.1.100',
        userId: 'user-123',
        metadata: {
            ipAddress: '192.168.1.100',
            attemptCount: 5,
            timeWindow: '5 minutes'
        }
    });

    console.log(`Created alert: ${alert.id} - ${alert.title}`);

    // Send alert to external tools
    await alertingIntegrationService.sendAlertToExternalTools(alert, ['SLACK']);

    // Simulate investigation and resolution
    setTimeout(() => {
        const resolvedAlert = securityDashboard.resolveAlert(alert.id, 'admin-user-456');
        if (resolvedAlert) {
            console.log(`Alert resolved: ${resolvedAlert.id} by ${resolvedAlert.resolvedBy}`);
        }
    }, 5000);
}

/**
 * Example: Monitor gym-specific security metrics
 */
export async function gymSecurityMonitoringExample(gymId: string): Promise<void> {
    console.log(`Monitoring security metrics for gym: ${gymId}`);

    try {
        const gymMetrics = await securityDashboard.getGymSecurityMetrics(gymId, 24);

        if (gymMetrics.overview) {
            console.log(`Gym ${gymId} Security Overview:`);
            console.log(`- Total Events: ${gymMetrics.overview.totalEvents}`);
            console.log(`- Security Violations: ${gymMetrics.overview.securityViolations}`);
            console.log(`- Active Users: ${gymMetrics.overview.activeUsers}`);
            console.log(`- Risk Score: ${gymMetrics.overview.riskScore}/100`);
        }

        if (gymMetrics.alerts) {
            console.log(`- Active Alerts: ${gymMetrics.alerts.length}`);
        }
    } catch (error) {
        console.error(`Error retrieving gym security metrics for ${gymId}:`, error);
    }
}

/**
 * Example: Get security monitoring system status
 */
export async function getSystemStatusExample(): Promise<void> {
    console.log('Checking security monitoring system status...');

    try {
        // Get main monitoring service status
        const monitoringStatus = await securityMonitoringService.getSecurityStatus();
        console.log(`Monitoring Service Active: ${monitoringStatus.isActive}`);
        console.log(`Threat Detection Rules: ${monitoringStatus.threatDetectionStatus.activeRules}`);

        // Get alerting integration status
        const alertingStatus = alertingIntegrationService.getIntegrationStatus();
        console.log(`Alerting Integration Active: ${alertingStatus.isActive}`);
        console.log(`Alert Rules: ${alertingStatus.alertingRules}`);
        console.log(`Batched Events: ${alertingStatus.batchedEvents}`);

        // Get external tool status
        console.log('\nExternal Tool Status:');
        for (const [toolType, status] of alertingStatus.externalToolStatus.entries()) {
            console.log(`${toolType}: ${status.enabled ? 'Enabled' : 'Disabled'} (Success Rate: ${(status.successRate * 100).toFixed(1)}%)`);
        }
    } catch (error) {
        console.error('Error checking system status:', error);
    }
}

/**
 * Example: Shutdown the security monitoring system
 */
export async function shutdownSecurityMonitoring(): Promise<void> {
    console.log('Shutting down security monitoring system...');

    try {
        await alertingIntegrationService.shutdown();
        await securityMonitoringService.shutdown();

        console.log('Security monitoring system shut down successfully');
    } catch (error) {
        console.error('Error shutting down security monitoring system:', error);
    }
}

// Example usage in application startup
export async function exampleApplicationStartup(): Promise<void> {
    try {
        // Initialize the complete security monitoring system
        await initializeSecurityMonitoring();

        // Process some example events
        await processSecurityEventExample();

        // Get dashboard metrics
        await getSecurityDashboardExample();

        // Test external integrations
        await testExternalIntegrationsExample();

        // Demonstrate alert lifecycle
        await securityAlertLifecycleExample();

        // Monitor specific gym
        await gymSecurityMonitoringExample('gym-123');

        // Check system status
        await getSystemStatusExample();

        console.log('Security monitoring system is fully operational!');
    } catch (error) {
        console.error('Failed to start security monitoring system:', error);
        process.exit(1);
    }
}

// Example usage in application shutdown
export async function exampleApplicationShutdown(): Promise<void> {
    await shutdownSecurityMonitoring();
}

// Export all examples for easy import
export const securityMonitoringExamples = {
    initializeSecurityMonitoring,
    processSecurityEventExample,
    getSecurityDashboardExample,
    testExternalIntegrationsExample,
    securityAlertLifecycleExample,
    gymSecurityMonitoringExample,
    getSystemStatusExample,
    shutdownSecurityMonitoring,
    exampleApplicationStartup,
    exampleApplicationShutdown
};