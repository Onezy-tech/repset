import type { AlertRule, SecurityAlert, SecurityAuditEvent } from '../../../../types/permission';
import { SecurityAlertingService } from '../securityAlertingService';

describe('SecurityAlertingService', () => {
    let alertingService: SecurityAlertingService;
    let mockEvent: SecurityAuditEvent;
    let mockAlert: SecurityAlert;

    beforeEach(() => {
        alertingService = new SecurityAlertingService();

        mockEvent = {
            id: 'test-event-1',
            userId: 'user-123',
            action: 'access_resource',
            resource: 'workout_data',
            result: 'ALLOWED',
            ipAddress: '192.168.1.1',
            userAgent: 'test-agent',
            timestamp: new Date(),
            severity: 'LOW'
        };

        mockAlert = {
            id: 'test-alert-1',
            type: 'MEDIUM',
            title: 'Test Alert',
            description: 'Test alert description',
            timestamp: new Date(),
            isResolved: false
        };
    });

    describe('alert rule management', () => {
        it('should add custom alert rule', () => {
            const customRule: AlertRule = {
                id: 'custom_rule',
                name: 'Custom Test Rule',
                description: 'Test rule for unit tests',
                enabled: true,
                conditions: [
                    {
                        type: 'PATTERN_MATCH',
                        operator: 'EQUALS',
                        value: 'test_action',
                        field: 'action'
                    }
                ],
                actions: [
                    {
                        type: 'LOG',
                        enabled: true,
                        config: { logLevel: 'INFO' }
                    }
                ],
                cooldownPeriod: 5,
                priority: 'MEDIUM',
                createdAt: new Date(),
                updatedAt: new Date()
            };

            alertingService.addAlertRule(customRule);
            const rules = alertingService.getAlertRules();

            expect(rules.find(r => r.id === 'custom_rule')).toBeDefined();
        });

        it('should remove alert rule', () => {
            const initialRuleCount = alertingService.getAlertRules().length;

            alertingService.removeAlertRule('critical_violations');
            const rules = alertingService.getAlertRules();

            expect(rules.length).toBe(initialRuleCount - 1);
            expect(rules.find(r => r.id === 'critical_violations')).toBeUndefined();
        });

        it('should update alert rule', () => {
            const updatedName = 'Updated Rule Name';

            alertingService.updateAlertRule('critical_violations', {
                name: updatedName
            });

            const rule = alertingService.getAlertRules().find(r => r.id === 'critical_violations');
            expect(rule?.name).toBe(updatedName);
        });

        it('should enable/disable alert rules', () => {
            alertingService.setAlertRuleEnabled('critical_violations', false);
            const disabledRules = alertingService.getEnabledAlertRules();

            expect(disabledRules.find(r => r.id === 'critical_violations')).toBeUndefined();

            alertingService.setAlertRuleEnabled('critical_violations', true);
            const enabledRules = alertingService.getEnabledAlertRules();

            expect(enabledRules.find(r => r.id === 'critical_violations')).toBeDefined();
        });
    });

    describe('default rules', () => {
        it('should have default rules loaded', () => {
            const rules = alertingService.getAlertRules();

            expect(rules.length).toBeGreaterThan(0);
            expect(rules.find(r => r.id === 'critical_violations')).toBeDefined();
            expect(rules.find(r => r.id === 'multiple_failed_logins')).toBeDefined();
            expect(rules.find(r => r.id === 'high_violation_rate')).toBeDefined();
        });

        it('should have all default rules enabled', () => {
            const enabledRules = alertingService.getEnabledAlertRules();

            expect(enabledRules.length).toBeGreaterThan(0);
            expect(enabledRules.every(rule => rule.enabled)).toBe(true);
        });
    });

    describe('event processing', () => {
        it('should process security event without errors', async () => {
            await expect(alertingService.processSecurityEvent(mockEvent)).resolves.not.toThrow();
        });

        it('should process security event with alert', async () => {
            await expect(alertingService.processSecurityEvent(mockEvent, mockAlert)).resolves.not.toThrow();
        });

        it('should handle malformed events gracefully', async () => {
            const malformedEvent = {
                ...mockEvent,
                timestamp: null as any
            };

            await expect(alertingService.processSecurityEvent(malformedEvent)).resolves.not.toThrow();
        });
    });

    describe('notification management', () => {
        it('should send notifications for alert actions', async () => {
            const actions = [
                {
                    type: 'LOG' as const,
                    enabled: true,
                    config: { logLevel: 'INFO' as const }
                }
            ];

            await expect(alertingService.sendNotification(mockAlert, actions)).resolves.not.toThrow();
        });

        it('should track notification history', async () => {
            const actions = [
                {
                    type: 'LOG' as const,
                    enabled: true,
                    config: { logLevel: 'INFO' as const }
                }
            ];

            await alertingService.sendNotification(mockAlert, actions);

            const notifications = alertingService.getNotifications({ alertId: mockAlert.id });
            expect(notifications.length).toBeGreaterThan(0);
        });

        it('should filter notifications by status', async () => {
            const actions = [
                {
                    type: 'LOG' as const,
                    enabled: true,
                    config: { logLevel: 'INFO' as const }
                }
            ];

            await alertingService.sendNotification(mockAlert, actions);

            const sentNotifications = alertingService.getNotifications({ status: 'SENT' });
            expect(sentNotifications.length).toBeGreaterThan(0);

            const failedNotifications = alertingService.getNotifications({ status: 'FAILED' });
            expect(failedNotifications.length).toBe(0);
        });
    });

    describe('alert rule testing', () => {
        it('should test alert rule with sample event', async () => {
            // Create a simple test rule
            const testRule: AlertRule = {
                id: 'test_rule',
                name: 'Test Rule',
                description: 'Rule for testing',
                enabled: true,
                conditions: [
                    {
                        type: 'PATTERN_MATCH',
                        operator: 'EQUALS',
                        value: 'access_resource',
                        field: 'action'
                    }
                ],
                actions: [],
                cooldownPeriod: 5,
                priority: 'LOW',
                createdAt: new Date(),
                updatedAt: new Date()
            };

            alertingService.addAlertRule(testRule);

            const result = await alertingService.testAlertRule('test_rule', mockEvent);

            expect(result.wouldTrigger).toBe(true);
            expect(result.conditionResults).toHaveLength(1);
            expect(result.conditionResults[0].result).toBe(true);
        });

        it('should return false for non-matching conditions', async () => {
            const testRule: AlertRule = {
                id: 'test_rule_2',
                name: 'Test Rule 2',
                description: 'Rule for testing non-match',
                enabled: true,
                conditions: [
                    {
                        type: 'PATTERN_MATCH',
                        operator: 'EQUALS',
                        value: 'different_action',
                        field: 'action'
                    }
                ],
                actions: [],
                cooldownPeriod: 5,
                priority: 'LOW',
                createdAt: new Date(),
                updatedAt: new Date()
            };

            alertingService.addAlertRule(testRule);

            const result = await alertingService.testAlertRule('test_rule_2', mockEvent);

            expect(result.wouldTrigger).toBe(false);
            expect(result.conditionResults[0].result).toBe(false);
        });

        it('should handle missing rule gracefully', async () => {
            await expect(alertingService.testAlertRule('nonexistent_rule', mockEvent))
                .rejects.toThrow('Alert rule nonexistent_rule not found');
        });
    });

    describe('suspicious patterns', () => {
        it('should have default suspicious patterns', () => {
            const patterns = alertingService.getSuspiciousPatterns();

            expect(patterns.length).toBeGreaterThan(0);
            expect(patterns.find(p => p.id === 'brute_force')).toBeDefined();
            expect(patterns.find(p => p.id === 'privilege_escalation')).toBeDefined();
        });

        it('should have enabled patterns', () => {
            const patterns = alertingService.getSuspiciousPatterns();

            expect(patterns.some(p => p.enabled)).toBe(true);
        });
    });

    describe('condition evaluation', () => {
        it('should evaluate PATTERN_MATCH conditions correctly', async () => {
            const matchingEvent = { ...mockEvent, action: 'test_action' };
            const nonMatchingEvent = { ...mockEvent, action: 'different_action' };

            const testRule: AlertRule = {
                id: 'pattern_test',
                name: 'Pattern Test',
                description: 'Test pattern matching',
                enabled: true,
                conditions: [
                    {
                        type: 'PATTERN_MATCH',
                        operator: 'EQUALS',
                        value: 'test_action',
                        field: 'action'
                    }
                ],
                actions: [],
                cooldownPeriod: 0,
                priority: 'LOW',
                createdAt: new Date(),
                updatedAt: new Date()
            };

            alertingService.addAlertRule(testRule);

            const matchResult = await alertingService.testAlertRule('pattern_test', matchingEvent);
            const nonMatchResult = await alertingService.testAlertRule('pattern_test', nonMatchingEvent);

            expect(matchResult.wouldTrigger).toBe(true);
            expect(nonMatchResult.wouldTrigger).toBe(false);
        });

        it('should evaluate CONTAINS operator correctly', async () => {
            const containsEvent = { ...mockEvent, resource: 'admin_panel' };
            const nonContainsEvent = { ...mockEvent, resource: 'user_profile' };

            const testRule: AlertRule = {
                id: 'contains_test',
                name: 'Contains Test',
                description: 'Test contains operator',
                enabled: true,
                conditions: [
                    {
                        type: 'PATTERN_MATCH',
                        operator: 'CONTAINS',
                        value: 'admin',
                        field: 'resource'
                    }
                ],
                actions: [],
                cooldownPeriod: 0,
                priority: 'LOW',
                createdAt: new Date(),
                updatedAt: new Date()
            };

            alertingService.addAlertRule(testRule);

            const containsResult = await alertingService.testAlertRule('contains_test', containsEvent);
            const nonContainsResult = await alertingService.testAlertRule('contains_test', nonContainsEvent);

            expect(containsResult.wouldTrigger).toBe(true);
            expect(nonContainsResult.wouldTrigger).toBe(false);
        });

        it('should evaluate RISK_SCORE conditions correctly', async () => {
            const highRiskEvent = { ...mockEvent, severity: 'CRITICAL' as const, result: 'DENIED' as const };
            const lowRiskEvent = { ...mockEvent, severity: 'LOW' as const, result: 'ALLOWED' as const };

            const testRule: AlertRule = {
                id: 'risk_test',
                name: 'Risk Test',
                description: 'Test risk score evaluation',
                enabled: true,
                conditions: [
                    {
                        type: 'RISK_SCORE',
                        operator: 'GREATER_THAN',
                        value: 50
                    }
                ],
                actions: [],
                cooldownPeriod: 0,
                priority: 'LOW',
                createdAt: new Date(),
                updatedAt: new Date()
            };

            alertingService.addAlertRule(testRule);

            const highRiskResult = await alertingService.testAlertRule('risk_test', highRiskEvent);
            const lowRiskResult = await alertingService.testAlertRule('risk_test', lowRiskEvent);

            expect(highRiskResult.wouldTrigger).toBe(true);
            expect(lowRiskResult.wouldTrigger).toBe(false);
        });
    });

    describe('notification retry', () => {
        it('should handle notification retry', async () => {
            // This would require mocking failed notifications
            // For now, just test that the method doesn't throw
            await expect(alertingService.retryNotification('nonexistent')).resolves.not.toThrow();
        });
    });
});