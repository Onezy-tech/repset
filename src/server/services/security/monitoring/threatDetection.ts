import type { SecurityAuditEvent } from '../../../types/permission';
import { securityEventStream } from './securityEventStream';

/**
 * Threat detection rule interface
 */
export interface ThreatDetectionRule {
    id: string;
    name: string;
    description: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    enabled: boolean;
    evaluate: (event: SecurityAuditEvent, context: ThreatDetectionContext) => Promise<ThreatDetectionResult>;
}

/**
 * Context for threat detection
 */
export interface ThreatDetectionContext {
    recentEvents: SecurityAuditEvent[];
    userHistory: SecurityAuditEvent[];
    ipHistory: SecurityAuditEvent[];
    timeWindow: number; // minutes
}

/**
 * Result of threat detection
 */
export interface ThreatDetectionResult {
    isMatch: boolean;
    confidence: number; // 0-100
    reason?: string;
    metadata?: Record<string, any>;
}

/**
 * Automated threat detection system
 * Analyzes security events for suspicious patterns and potential threats
 */
export class ThreatDetectionEngine {
    private rules: Map<string, ThreatDetectionRule> = new Map();
    private eventHistory: SecurityAuditEvent[] = [];
    private readonly maxHistorySize = 10000;
    private readonly defaultTimeWindow = 60; // 60 minutes

    constructor() {
        this.initializeDefaultRules();
    }

    /**
     * Add a threat detection rule
     * @param rule Threat detection rule to add
     */
    addRule(rule: ThreatDetectionRule): void {
        this.rules.set(rule.id, rule);
    }

    /**
     * Remove a threat detection rule
     * @param ruleId ID of the rule to remove
     */
    removeRule(ruleId: string): void {
        this.rules.delete(ruleId);
    }

    /**
     * Enable or disable a rule
     * @param ruleId ID of the rule
     * @param enabled Whether the rule should be enabled
     */
    setRuleEnabled(ruleId: string, enabled: boolean): void {
        const rule = this.rules.get(ruleId);
        if (rule) {
            rule.enabled = enabled;
        }
    }

    /**
     * Analyze a security event for threats
     * @param event Security audit event to analyze
     */
    async analyzeEvent(event: SecurityAuditEvent): Promise<void> {
        // Add to history
        this.addToHistory(event);

        // Create detection context
        const context = this.createDetectionContext(event);

        // Run all enabled rules
        const detectedRules: string[] = [];
        let maxConfidence = 0;

        for (const rule of this.rules.values()) {
            if (!rule.enabled) continue;

            try {
                const result = await rule.evaluate(event, context);

                if (result.isMatch) {
                    detectedRules.push(rule.id);
                    maxConfidence = Math.max(maxConfidence, result.confidence);

                    // Log the detection
                    console.log(`[THREAT DETECTION] Rule "${rule.name}" triggered:`, {
                        event: {
                            userId: event.userId,
                            action: event.action,
                            resource: event.resource
                        },
                        confidence: result.confidence,
                        reason: result.reason
                    });
                }
            } catch (error) {
                console.error(`Error evaluating threat detection rule ${rule.id}:`, error);
            }
        }

        // Emit events based on detections
        if (detectedRules.length > 0) {
            if (maxConfidence >= 80) {
                securityEventStream.emitThreatDetected(event, detectedRules, {
                    riskScore: maxConfidence,
                    correlationId: this.generateCorrelationId(event)
                });
            } else if (maxConfidence >= 50) {
                securityEventStream.emitSuspiciousActivity(event, detectedRules, {
                    riskScore: maxConfidence,
                    correlationId: this.generateCorrelationId(event)
                });
            }
        }
    }

    /**
     * Get all rules
     * @returns Array of all threat detection rules
     */
    getRules(): ThreatDetectionRule[] {
        return Array.from(this.rules.values());
    }

    /**
     * Get enabled rules
     * @returns Array of enabled threat detection rules
     */
    getEnabledRules(): ThreatDetectionRule[] {
        return Array.from(this.rules.values()).filter(rule => rule.enabled);
    }

    /**
     * Add event to history with size management
     * @param event Security audit event
     */
    private addToHistory(event: SecurityAuditEvent): void {
        this.eventHistory.push(event);

        if (this.eventHistory.length > this.maxHistorySize) {
            this.eventHistory = this.eventHistory.slice(-this.maxHistorySize);
        }
    }

    /**
     * Create detection context for an event
     * @param event Security audit event
     * @returns Threat detection context
     */
    private createDetectionContext(event: SecurityAuditEvent): ThreatDetectionContext {
        const timeWindow = this.defaultTimeWindow;
        const cutoffTime = new Date(event.timestamp.getTime() - (timeWindow * 60 * 1000));

        return {
            recentEvents: this.eventHistory.filter(e => e.timestamp >= cutoffTime),
            userHistory: this.eventHistory.filter(e =>
                e.userId === event.userId && e.timestamp >= cutoffTime
            ),
            ipHistory: this.eventHistory.filter(e =>
                e.ipAddress === event.ipAddress && e.timestamp >= cutoffTime
            ),
            timeWindow
        };
    }

    /**
     * Generate correlation ID for related events
     * @param event Security audit event
     * @returns Correlation ID
     */
    private generateCorrelationId(event: SecurityAuditEvent): string {
        return `corr_${event.userId}_${event.timestamp.getTime()}_${Math.random().toString(36).substring(2, 8)}`;
    }

    /**
     * Initialize default threat detection rules
     */
    private initializeDefaultRules(): void {
        // Rule 1: Multiple failed access attempts
        this.addRule({
            id: 'multiple_failed_attempts',
            name: 'Multiple Failed Access Attempts',
            description: 'Detects multiple failed access attempts from the same user or IP',
            severity: 'HIGH',
            enabled: true,
            evaluate: async (event: SecurityAuditEvent, context: ThreatDetectionContext): Promise<ThreatDetectionResult> => {
                if (event.result !== 'DENIED') {
                    return { isMatch: false, confidence: 0 };
                }

                const userFailures = context.userHistory.filter(e => e.result === 'DENIED').length;
                const ipFailures = context.ipHistory.filter(e => e.result === 'DENIED').length;

                const maxFailures = Math.max(userFailures, ipFailures);

                if (maxFailures >= 5) {
                    return {
                        isMatch: true,
                        confidence: Math.min(50 + (maxFailures * 10), 100),
                        reason: `${maxFailures} failed attempts detected`,
                        metadata: { userFailures, ipFailures }
                    };
                }

                return { isMatch: false, confidence: 0 };
            }
        });

        // Rule 2: Admin privilege escalation attempts
        this.addRule({
            id: 'admin_escalation_attempt',
            name: 'Admin Privilege Escalation',
            description: 'Detects attempts to access admin resources without proper permissions',
            severity: 'CRITICAL',
            enabled: true,
            evaluate: async (event: SecurityAuditEvent, context: ThreatDetectionContext): Promise<ThreatDetectionResult> => {
                if (event.result !== 'DENIED') {
                    return { isMatch: false, confidence: 0 };
                }

                const isAdminResource = event.resource.toLowerCase().includes('admin') ||
                    event.action.toLowerCase().includes('admin');

                if (isAdminResource) {
                    const recentEscalationAttempts = context.userHistory.filter(e =>
                        e.result === 'DENIED' &&
                        (e.resource.toLowerCase().includes('admin') || e.action.toLowerCase().includes('admin'))
                    ).length;

                    return {
                        isMatch: true,
                        confidence: Math.min(70 + (recentEscalationAttempts * 15), 100),
                        reason: 'Attempted access to admin resource without proper permissions',
                        metadata: { recentEscalationAttempts }
                    };
                }

                return { isMatch: false, confidence: 0 };
            }
        });

        // Rule 3: Cross-gym unauthorized access
        this.addRule({
            id: 'cross_gym_access',
            name: 'Cross-Gym Unauthorized Access',
            description: 'Detects attempts to access resources from unauthorized gyms',
            severity: 'HIGH',
            enabled: true,
            evaluate: async (event: SecurityAuditEvent, context: ThreatDetectionContext): Promise<ThreatDetectionResult> => {
                if (event.result !== 'DENIED' || !event.gymId) {
                    return { isMatch: false, confidence: 0 };
                }

                const crossGymAttempts = context.userHistory.filter(e =>
                    e.result === 'DENIED' &&
                    e.gymId &&
                    e.gymId !== event.gymId
                ).length;

                if (crossGymAttempts >= 3) {
                    return {
                        isMatch: true,
                        confidence: Math.min(60 + (crossGymAttempts * 10), 95),
                        reason: 'Multiple attempts to access unauthorized gym resources',
                        metadata: { crossGymAttempts, targetGymId: event.gymId }
                    };
                }

                return { isMatch: false, confidence: 0 };
            }
        });

        // Rule 4: Rapid successive requests (potential bot activity)
        this.addRule({
            id: 'rapid_requests',
            name: 'Rapid Successive Requests',
            description: 'Detects unusually rapid requests that may indicate bot activity',
            severity: 'MEDIUM',
            enabled: true,
            evaluate: async (event: SecurityAuditEvent, context: ThreatDetectionContext): Promise<ThreatDetectionResult> => {
                const recentUserEvents = context.userHistory
                    .filter(e => e.timestamp >= new Date(event.timestamp.getTime() - (5 * 60 * 1000))) // Last 5 minutes
                    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

                if (recentUserEvents.length >= 20) {
                    // Check if requests are too rapid (less than 1 second apart on average)
                    const firstEvent = recentUserEvents[0];
                    const lastEvent = recentUserEvents[recentUserEvents.length - 1];

                    if (firstEvent && lastEvent) {
                        const timeSpan = firstEvent.timestamp.getTime() - lastEvent.timestamp.getTime();
                        const avgInterval = timeSpan / recentUserEvents.length;

                        if (avgInterval < 1000) { // Less than 1 second average
                            return {
                                isMatch: true,
                                confidence: Math.min(40 + ((20 - avgInterval / 100) * 2), 85),
                                reason: `${recentUserEvents.length} requests in 5 minutes with ${Math.round(avgInterval)}ms average interval`,
                                metadata: { requestCount: recentUserEvents.length, avgInterval }
                            };
                        }
                    }
                }

                return { isMatch: false, confidence: 0 };
            }
        });

        // Rule 5: Suspicious IP behavior
        this.addRule({
            id: 'suspicious_ip',
            name: 'Suspicious IP Behavior',
            description: 'Detects suspicious patterns from specific IP addresses',
            severity: 'MEDIUM',
            enabled: true,
            evaluate: async (event: SecurityAuditEvent, context: ThreatDetectionContext): Promise<ThreatDetectionResult> => {
                const ipEvents = context.ipHistory;
                const uniqueUsers = new Set(ipEvents.map(e => e.userId)).size;
                const failureRate = ipEvents.filter(e => e.result === 'DENIED').length / ipEvents.length;

                // Multiple users from same IP with high failure rate
                if (uniqueUsers >= 3 && failureRate >= 0.5 && ipEvents.length >= 10) {
                    return {
                        isMatch: true,
                        confidence: Math.min(50 + (uniqueUsers * 10) + (failureRate * 30), 90),
                        reason: `${uniqueUsers} different users from IP with ${Math.round(failureRate * 100)}% failure rate`,
                        metadata: { uniqueUsers, failureRate, totalRequests: ipEvents.length }
                    };
                }

                return { isMatch: false, confidence: 0 };
            }
        });
    }
}

// Export singleton instance
export const threatDetectionEngine = new ThreatDetectionEngine();