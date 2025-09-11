import type { SecurityAuditEvent } from '../../../types/permission';
import type { SecurityAlert } from '../monitoring/securityDashboard';

/**
 * Alert rule configuration
 */
export interface AlertRule {
    id: string;
    name: string;
    description: string;
    enabled: boolean;
    conditions: AlertCondition[];
    actions: AlertAction[];
    cooldownPeriod: number; // Minutes before same rule can trigger again
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Alert condition interface
 */
export interface AlertCondition {
    type: 'EVENT_COUNT' | 'VIOLATION_RATE' | 'RISK_SCORE' | 'PATTERN_MATCH' | 'TIME_WINDOW';
    operator: 'GREATER_THAN' | 'LESS_THAN' | 'EQUALS' | 'CONTAINS' | 'MATCHES';
    value: string | number;
    timeWindow?: number; // Minutes
    field?: string; // Field to check (e.g., 'userId', 'resource', 'action')
}

/**
 * Alert action interface
 */
export interface AlertAction {
    type: 'EMAIL' | 'WEBHOOK' | 'LOG' | 'DASHBOARD' | 'EXTERNAL_SYSTEM';
    config: AlertActionConfig;
    enabled: boolean;
}

/**
 * Alert action configuration
 */
export interface AlertActionConfig {
    // Email configuration
    recipients?: string[];
    subject?: string;
    template?: string;

    // Webhook configuration
    url?: string;
    method?: 'POST' | 'PUT' | 'PATCH';
    headers?: Record<string, string>;
    payload?: Record<string, any>;

    // External system configuration
    systemType?: 'SLACK' | 'TEAMS' | 'PAGERDUTY' | 'DATADOG' | 'SPLUNK';
    apiKey?: string;
    channel?: string;

    // Log configuration
    logLevel?: 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL';
    logFormat?: string;
}

/**
 * Notification interface
 */
export interface SecurityNotification {
    id: string;
    alertId: string;
    ruleId: string;
    type: AlertAction['type'];
    status: 'PENDING' | 'SENT' | 'FAILED' | 'RETRYING';
    recipient?: string;
    sentAt?: Date;
    failureReason?: string;
    retryCount: number;
    maxRetries: number;
    createdAt: Date;
}

/**
 * Suspicious activity pattern interface
 */
export interface SuspiciousActivityPattern {
    id: string;
    name: string;
    description: string;
    pattern: {
        events: Array<{
            action?: string;
            resource?: string;
            result?: 'ALLOWED' | 'DENIED';
            severity?: string;
            timeWindow: number; // Minutes
            minOccurrences: number;
        }>;
        sequence?: boolean; // Whether events must occur in sequence
        sameUser?: boolean; // Whether all events must be from same user
        sameIP?: boolean; // Whether all events must be from same IP
    };
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    enabled: boolean;
}

/**
 * Security alerting service for managing alerts and notifications
 */
export class SecurityAlertingService {
    private alertRules: Map<string, AlertRule> = new Map();
    private suspiciousPatterns: Map<string, SuspiciousActivityPattern> = new Map();
    private notifications: SecurityNotification[] = [];
    private ruleCooldowns: Map<string, Date> = new Map();
    private readonly maxNotifications = 10000;

    constructor() {
        this.initializeDefaultRules();
        this.initializeDefaultPatterns();
    }

    /**
     * Add an alert rule
     * @param rule Alert rule to add
     */
    addAlertRule(rule: AlertRule): void {
        this.alertRules.set(rule.id, rule);
    }

    /**
     * Remove an alert rule
     * @param ruleId Rule ID to remove
     */
    removeAlertRule(ruleId: string): void {
        this.alertRules.delete(ruleId);
    }

    /**
     * Update an alert rule
     * @param ruleId Rule ID to update
     * @param updates Partial rule updates
     */
    updateAlertRule(ruleId: string, updates: Partial<AlertRule>): void {
        const rule = this.alertRules.get(ruleId);
        if (rule) {
            this.alertRules.set(ruleId, {
                ...rule,
                ...updates,
                updatedAt: new Date()
            });
        }
    }

    /**
     * Enable or disable an alert rule
     * @param ruleId Rule ID
     * @param enabled Whether the rule should be enabled
     */
    setAlertRuleEnabled(ruleId: string, enabled: boolean): void {
        const rule = this.alertRules.get(ruleId);
        if (rule) {
            rule.enabled = enabled;
            rule.updatedAt = new Date();
        }
    }

    /**
     * Process security event for alerting
     * @param event Security audit event
     * @param alert Optional security alert
     */
    async processSecurityEvent(event: SecurityAuditEvent, alert?: SecurityAlert): Promise<void> {
        try {
            // Check alert rules
            for (const rule of this.alertRules.values()) {
                if (!rule.enabled) continue;

                // Check cooldown
                if (this.isRuleInCooldown(rule.id)) continue;

                // Evaluate rule conditions
                const shouldTrigger = await this.evaluateAlertRule(rule, event, alert);

                if (shouldTrigger) {
                    await this.triggerAlert(rule, event, alert);
                    this.setRuleCooldown(rule.id, rule.cooldownPeriod);
                }
            }

            // Check suspicious activity patterns
            await this.checkSuspiciousPatterns(event);
        } catch (error) {
            console.error('Error processing security event for alerting:', error);
        }
    }

    /**
     * Send notification for alert
     * @param alert Security alert
     * @param actions Alert actions to execute
     */
    async sendNotification(alert: SecurityAlert, actions: AlertAction[]): Promise<void> {
        for (const action of actions) {
            if (!action.enabled) continue;

            const notification: SecurityNotification = {
                id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
                alertId: alert.id,
                ruleId: '', // Will be set by caller
                type: action.type,
                status: 'PENDING',
                retryCount: 0,
                maxRetries: 3,
                createdAt: new Date()
            };

            try {
                await this.executeAlertAction(action, alert, notification);
                notification.status = 'SENT';
                notification.sentAt = new Date();
            } catch (error) {
                notification.status = 'FAILED';
                notification.failureReason = error instanceof Error ? error.message : 'Unknown error';
                console.error(`Failed to send notification ${notification.id}:`, error);
            }

            this.addNotification(notification);
        }
    }

    /**
     * Get all alert rules
     * @returns Array of alert rules
     */
    getAlertRules(): AlertRule[] {
        return Array.from(this.alertRules.values());
    }

    /**
     * Get enabled alert rules
     * @returns Array of enabled alert rules
     */
    getEnabledAlertRules(): AlertRule[] {
        return Array.from(this.alertRules.values()).filter(rule => rule.enabled);
    }

    /**
     * Get suspicious activity patterns
     * @returns Array of suspicious activity patterns
     */
    getSuspiciousPatterns(): SuspiciousActivityPattern[] {
        return Array.from(this.suspiciousPatterns.values());
    }

    /**
     * Get notifications with optional filtering
     * @param filters Optional filters
     * @returns Array of notifications
     */
    getNotifications(filters: {
        alertId?: string;
        ruleId?: string;
        status?: SecurityNotification['status'];
        type?: AlertAction['type'];
        limit?: number;
    } = {}): SecurityNotification[] {
        let filtered = this.notifications;

        if (filters.alertId) {
            filtered = filtered.filter(n => n.alertId === filters.alertId);
        }
        if (filters.ruleId) {
            filtered = filtered.filter(n => n.ruleId === filters.ruleId);
        }
        if (filters.status) {
            filtered = filtered.filter(n => n.status === filters.status);
        }
        if (filters.type) {
            filtered = filtered.filter(n => n.type === filters.type);
        }

        return filtered
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .slice(0, filters.limit || 100);
    }

    /**
     * Retry failed notifications
     * @param notificationId Notification ID to retry
     */
    async retryNotification(notificationId: string): Promise<void> {
        const notification = this.notifications.find(n => n.id === notificationId);
        if (!notification || notification.status !== 'FAILED') return;

        if (notification.retryCount >= notification.maxRetries) {
            console.warn(`Notification ${notificationId} has exceeded max retries`);
            return;
        }

        notification.status = 'RETRYING';
        notification.retryCount++;

        // Implementation would retry the actual notification
        // For now, just mark as sent
        notification.status = 'SENT';
        notification.sentAt = new Date();
    }

    /**
     * Test alert rule with sample data
     * @param ruleId Rule ID to test
     * @param sampleEvent Sample security event
     * @returns Test result
     */
    async testAlertRule(ruleId: string, sampleEvent: SecurityAuditEvent): Promise<{
        wouldTrigger: boolean;
        conditionResults: Array<{ condition: AlertCondition; result: boolean; reason: string }>;
    }> {
        const rule = this.alertRules.get(ruleId);
        if (!rule) {
            throw new Error(`Alert rule ${ruleId} not found`);
        }

        const conditionResults = [];
        let wouldTrigger = true;

        for (const condition of rule.conditions) {
            const result = await this.evaluateCondition(condition, sampleEvent);
            conditionResults.push({
                condition,
                result: result.matches,
                reason: result.reason
            });

            if (!result.matches) {
                wouldTrigger = false;
            }
        }

        return { wouldTrigger, conditionResults };
    }

    /**
     * Initialize default alert rules
     */
    private initializeDefaultRules(): void {
        // Critical security violations
        this.addAlertRule({
            id: 'critical_violations',
            name: 'Critical Security Violations',
            description: 'Alert on critical security violations',
            enabled: true,
            conditions: [
                {
                    type: 'PATTERN_MATCH',
                    operator: 'EQUALS',
                    value: 'CRITICAL',
                    field: 'severity'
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
                        recipients: ['security@company.com'],
                        subject: 'CRITICAL: Security Violation Detected',
                        template: 'critical_violation'
                    }
                },
                {
                    type: 'LOG',
                    enabled: true,
                    config: {
                        logLevel: 'CRITICAL',
                        logFormat: 'SECURITY_ALERT'
                    }
                }
            ],
            cooldownPeriod: 5, // 5 minutes
            priority: 'CRITICAL',
            createdAt: new Date(),
            updatedAt: new Date()
        });

        // Multiple failed login attempts
        this.addAlertRule({
            id: 'multiple_failed_logins',
            name: 'Multiple Failed Login Attempts',
            description: 'Alert on multiple failed login attempts from same user or IP',
            enabled: true,
            conditions: [
                {
                    type: 'EVENT_COUNT',
                    operator: 'GREATER_THAN',
                    value: 5,
                    timeWindow: 15,
                    field: 'userId'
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
                        recipients: ['security@company.com'],
                        subject: 'Security Alert: Multiple Failed Login Attempts',
                        template: 'failed_logins'
                    }
                }
            ],
            cooldownPeriod: 30,
            priority: 'HIGH',
            createdAt: new Date(),
            updatedAt: new Date()
        });

        // High violation rate
        this.addAlertRule({
            id: 'high_violation_rate',
            name: 'High Security Violation Rate',
            description: 'Alert when violation rate exceeds threshold',
            enabled: true,
            conditions: [
                {
                    type: 'VIOLATION_RATE',
                    operator: 'GREATER_THAN',
                    value: 0.3, // 30%
                    timeWindow: 60
                }
            ],
            actions: [
                {
                    type: 'WEBHOOK',
                    enabled: true,
                    config: {
                        url: 'https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK',
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        payload: {
                            text: 'High security violation rate detected',
                            channel: '#security-alerts'
                        }
                    }
                }
            ],
            cooldownPeriod: 60,
            priority: 'HIGH',
            createdAt: new Date(),
            updatedAt: new Date()
        });
    }

    /**
     * Initialize default suspicious activity patterns
     */
    private initializeDefaultPatterns(): void {
        // Brute force pattern
        this.suspiciousPatterns.set('brute_force', {
            id: 'brute_force',
            name: 'Brute Force Attack',
            description: 'Multiple failed attempts followed by successful access',
            pattern: {
                events: [
                    {
                        result: 'DENIED',
                        timeWindow: 10,
                        minOccurrences: 5
                    },
                    {
                        result: 'ALLOWED',
                        timeWindow: 5,
                        minOccurrences: 1
                    }
                ],
                sequence: true,
                sameUser: true,
                sameIP: false
            },
            severity: 'CRITICAL',
            enabled: true
        });

        // Privilege escalation pattern
        this.suspiciousPatterns.set('privilege_escalation', {
            id: 'privilege_escalation',
            name: 'Privilege Escalation Attempt',
            description: 'Attempts to access admin resources after normal access',
            pattern: {
                events: [
                    {
                        resource: 'user',
                        result: 'ALLOWED',
                        timeWindow: 30,
                        minOccurrences: 1
                    },
                    {
                        resource: 'admin',
                        result: 'DENIED',
                        timeWindow: 5,
                        minOccurrences: 3
                    }
                ],
                sequence: true,
                sameUser: true,
                sameIP: true
            },
            severity: 'HIGH',
            enabled: true
        });
    }

    /**
     * Check if rule is in cooldown period
     * @param ruleId Rule ID to check
     * @returns Whether rule is in cooldown
     */
    private isRuleInCooldown(ruleId: string): boolean {
        const cooldownEnd = this.ruleCooldowns.get(ruleId);
        if (!cooldownEnd) return false;

        return new Date() < cooldownEnd;
    }

    /**
     * Set rule cooldown
     * @param ruleId Rule ID
     * @param cooldownMinutes Cooldown period in minutes
     */
    private setRuleCooldown(ruleId: string, cooldownMinutes: number): void {
        const cooldownEnd = new Date(Date.now() + (cooldownMinutes * 60 * 1000));
        this.ruleCooldowns.set(ruleId, cooldownEnd);
    }

    /**
     * Evaluate alert rule conditions
     * @param rule Alert rule
     * @param event Security event
     * @param alert Optional security alert
     * @returns Whether rule should trigger
     */
    private async evaluateAlertRule(
        rule: AlertRule,
        event: SecurityAuditEvent,
        alert?: SecurityAlert
    ): Promise<boolean> {
        for (const condition of rule.conditions) {
            const result = await this.evaluateCondition(condition, event, alert);
            if (!result.matches) {
                return false;
            }
        }
        return true;
    }

    /**
     * Evaluate individual condition
     * @param condition Alert condition
     * @param event Security event
     * @param alert Optional security alert
     * @returns Evaluation result
     */
    private async evaluateCondition(
        condition: AlertCondition,
        event: SecurityAuditEvent,
        alert?: SecurityAlert
    ): Promise<{ matches: boolean; reason: string }> {
        try {
            switch (condition.type) {
                case 'PATTERN_MATCH':
                    return this.evaluatePatternMatch(condition, event, alert);

                case 'EVENT_COUNT':
                    return this.evaluateEventCount(condition, event);

                case 'VIOLATION_RATE':
                    return this.evaluateViolationRate(condition, event);

                case 'RISK_SCORE':
                    return this.evaluateRiskScore(condition, event, alert);

                default:
                    return { matches: false, reason: `Unknown condition type: ${condition.type}` };
            }
        } catch (error) {
            return { matches: false, reason: `Error evaluating condition: ${error}` };
        }
    }

    /**
     * Evaluate pattern match condition
     */
    private evaluatePatternMatch(
        condition: AlertCondition,
        event: SecurityAuditEvent,
        alert?: SecurityAlert
    ): { matches: boolean; reason: string } {
        const field = condition.field;
        if (!field) {
            return { matches: false, reason: 'No field specified for pattern match' };
        }

        const eventValue = (event as any)[field];
        const alertValue = alert ? (alert as any)[field] : undefined;
        const value = eventValue || alertValue;

        if (value === undefined) {
            return { matches: false, reason: `Field ${field} not found in event or alert` };
        }

        switch (condition.operator) {
            case 'EQUALS':
                return {
                    matches: value === condition.value,
                    reason: `${field} ${value} ${value === condition.value ? 'equals' : 'does not equal'} ${condition.value}`
                };

            case 'CONTAINS':
                return {
                    matches: String(value).includes(String(condition.value)),
                    reason: `${field} ${value} ${String(value).includes(String(condition.value)) ? 'contains' : 'does not contain'} ${condition.value}`
                };

            default:
                return { matches: false, reason: `Unsupported operator: ${condition.operator}` };
        }
    }

    /**
     * Evaluate event count condition (placeholder)
     */
    private evaluateEventCount(
        condition: AlertCondition,
        event: SecurityAuditEvent
    ): { matches: boolean; reason: string } {
        // This would require access to event history
        // For now, return false as placeholder
        return { matches: false, reason: 'Event count evaluation not implemented' };
    }

    /**
     * Evaluate violation rate condition (placeholder)
     */
    private evaluateViolationRate(
        condition: AlertCondition,
        event: SecurityAuditEvent
    ): { matches: boolean; reason: string } {
        // This would require access to event history
        // For now, return false as placeholder
        return { matches: false, reason: 'Violation rate evaluation not implemented' };
    }

    /**
     * Evaluate risk score condition
     */
    private evaluateRiskScore(
        condition: AlertCondition,
        event: SecurityAuditEvent,
        alert?: SecurityAlert
    ): { matches: boolean; reason: string } {
        // Calculate basic risk score based on event properties
        let riskScore = 0;

        if (event.severity === 'CRITICAL') riskScore += 40;
        else if (event.severity === 'HIGH') riskScore += 30;
        else if (event.severity === 'MEDIUM') riskScore += 20;
        else riskScore += 10;

        if (event.result === 'DENIED') riskScore += 20;
        if (event.resource.includes('admin')) riskScore += 15;

        const threshold = Number(condition.value);
        const matches = condition.operator === 'GREATER_THAN' ? riskScore > threshold : riskScore < threshold;

        return {
            matches,
            reason: `Risk score ${riskScore} ${matches ? 'exceeds' : 'does not exceed'} threshold ${threshold}`
        };
    }

    /**
     * Trigger alert and execute actions
     * @param rule Alert rule that triggered
     * @param event Security event
     * @param alert Optional security alert
     */
    private async triggerAlert(
        rule: AlertRule,
        event: SecurityAuditEvent,
        alert?: SecurityAlert
    ): Promise<void> {
        console.log(`Alert rule "${rule.name}" triggered for event:`, {
            userId: event.userId,
            action: event.action,
            resource: event.resource,
            result: event.result
        });

        // Create alert if not provided
        if (!alert) {
            alert = {
                id: `alert_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
                type: rule.priority,
                title: `Alert: ${rule.name}`,
                description: rule.description,
                timestamp: new Date(),
                userId: event.userId,
                gymId: event.gymId,
                resourceId: event.resourceId,
                isResolved: false,
                metadata: { ruleId: rule.id, event }
            };
        }

        // Execute alert actions
        await this.sendNotification(alert, rule.actions);
    }

    /**
     * Execute alert action
     * @param action Alert action to execute
     * @param alert Security alert
     * @param notification Notification record
     */
    private async executeAlertAction(
        action: AlertAction,
        alert: SecurityAlert,
        notification: SecurityNotification
    ): Promise<void> {
        switch (action.type) {
            case 'EMAIL':
                await this.sendEmailNotification(action.config, alert, notification);
                break;

            case 'WEBHOOK':
                await this.sendWebhookNotification(action.config, alert, notification);
                break;

            case 'LOG':
                this.logNotification(action.config, alert, notification);
                break;

            case 'DASHBOARD':
                // Dashboard notifications are handled by the dashboard service
                break;

            case 'EXTERNAL_SYSTEM':
                await this.sendExternalSystemNotification(action.config, alert, notification);
                break;

            default:
                throw new Error(`Unsupported action type: ${action.type}`);
        }
    }

    /**
     * Send email notification (placeholder)
     */
    private async sendEmailNotification(
        config: AlertActionConfig,
        alert: SecurityAlert,
        notification: SecurityNotification
    ): Promise<void> {
        // Email sending would be implemented here
        console.log('Email notification sent:', {
            recipients: config.recipients,
            subject: config.subject,
            alert: alert.title
        });
    }

    /**
     * Send webhook notification (placeholder)
     */
    private async sendWebhookNotification(
        config: AlertActionConfig,
        alert: SecurityAlert,
        notification: SecurityNotification
    ): Promise<void> {
        // Webhook sending would be implemented here
        console.log('Webhook notification sent:', {
            url: config.url,
            method: config.method,
            alert: alert.title
        });
    }

    /**
     * Log notification
     */
    private logNotification(
        config: AlertActionConfig,
        alert: SecurityAlert,
        notification: SecurityNotification
    ): void {
        const logMessage = `[${config.logLevel}] Security Alert: ${alert.title} - ${alert.description}`;

        switch (config.logLevel) {
            case 'CRITICAL':
            case 'ERROR':
                console.error(logMessage);
                break;
            case 'WARN':
                console.warn(logMessage);
                break;
            default:
                console.log(logMessage);
        }
    }

    /**
     * Send external system notification (placeholder)
     */
    private async sendExternalSystemNotification(
        config: AlertActionConfig,
        alert: SecurityAlert,
        notification: SecurityNotification
    ): Promise<void> {
        // External system integration would be implemented here
        console.log('External system notification sent:', {
            systemType: config.systemType,
            alert: alert.title
        });
    }

    /**
     * Check suspicious activity patterns (placeholder)
     */
    private async checkSuspiciousPatterns(event: SecurityAuditEvent): Promise<void> {
        // Pattern matching would be implemented here
        // This would analyze event history for suspicious patterns
    }

    /**
     * Add notification to history
     * @param notification Notification to add
     */
    private addNotification(notification: SecurityNotification): void {
        this.notifications.unshift(notification);

        // Maintain notification limit
        if (this.notifications.length > this.maxNotifications) {
            this.notifications = this.notifications.slice(0, this.maxNotifications);
        }
    }
}

// Export singleton instance
export const securityAlertingService = new SecurityAlertingService();