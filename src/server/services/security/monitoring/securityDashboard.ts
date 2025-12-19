import type { SecurityAuditEvent, SecurityEventFilters } from '../../../types/permission';
import { securityAuditor } from '../securityAuditor';
import { securityEventStream } from './securityEventStream';
import { threatDetectionEngine } from './threatDetection';

/**
 * Security dashboard metrics interface
 */
export interface SecurityDashboardMetrics {
    overview: {
        totalEvents: number;
        securityViolations: number;
        threatsDetected: number;
        activeUsers: number;
        riskScore: number;
        lastUpdated: Date;
    };
    recentActivity: {
        events: SecurityAuditEvent[];
        violations: SecurityAuditEvent[];
        threats: SecurityAuditEvent[];
    };
    statistics: {
        eventsByType: Record<string, number>;
        eventsBySeverity: Record<string, number>;
        topUsers: Array<{ userId: string; userName?: string; eventCount: number; violationCount: number }>;
        topResources: Array<{ resource: string; accessCount: number; violationCount: number }>;
        hourlyActivity: Array<{ hour: number; eventCount: number; violationCount: number }>;
    };
    alerts: SecurityAlert[];
    threatDetection: {
        activeRules: number;
        detectionRate: number;
        falsePositiveRate: number;
        topThreats: Array<{ ruleId: string; ruleName: string; detectionCount: number }>;
    };
}

/**
 * Security alert interface
 */
export interface SecurityAlert {
    id: string;
    type: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    title: string;
    description: string;
    timestamp: Date;
    userId?: string;
    gymId?: string;
    resourceId?: string;
    isResolved: boolean;
    resolvedBy?: string;
    resolvedAt?: Date;
    metadata?: Record<string, any>;
}

/**
 * Security dashboard service for administrators
 * Provides comprehensive security monitoring and analytics
 */
export class SecurityDashboard {
    private alerts: SecurityAlert[] = [];
    private readonly maxAlerts = 1000;

    constructor() {
        this.initializeEventListeners();
    }

    /**
     * Get comprehensive security dashboard metrics
     * @param timeRange Time range for metrics (in hours, default 24)
     * @returns Security dashboard metrics
     */
    async getDashboardMetrics(timeRange = 24): Promise<SecurityDashboardMetrics> {
        const startDate = new Date(Date.now() - (timeRange * 60 * 60 * 1000));
        const endDate = new Date();

        // Get recent events
        const recentEvents = await securityAuditor.getSecurityEvents({
            startDate,
            endDate,
            limit: 1000
        });

        // Get real-time events from stream
        const streamEvents = securityEventStream.getRecentEvents(100);

        // Calculate overview metrics
        const overview = await this.calculateOverviewMetrics(recentEvents, timeRange);

        // Get recent activity
        const recentActivity = this.getRecentActivity(recentEvents, streamEvents);

        // Calculate statistics
        const statistics = await this.calculateStatistics(recentEvents, timeRange);

        // Get active alerts
        const alerts = this.getActiveAlerts();

        // Get threat detection metrics
        const threatDetection = this.getThreatDetectionMetrics(streamEvents);

        return {
            overview,
            recentActivity,
            statistics,
            alerts,
            threatDetection
        };
    }

    /**
     * Get security events with filtering
     * @param filters Event filters
     * @returns Filtered security events
     */
    async getSecurityEvents(filters: SecurityEventFilters): Promise<SecurityAuditEvent[]> {
        return await securityAuditor.getSecurityEvents(filters);
    }

    /**
     * Create a security alert
     * @param alert Security alert to create
     */
    createAlert(alert: Omit<SecurityAlert, 'id' | 'timestamp' | 'isResolved'>): SecurityAlert {
        const newAlert: SecurityAlert = {
            ...alert,
            id: `alert_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
            timestamp: new Date(),
            isResolved: false
        };

        this.alerts.unshift(newAlert);

        // Maintain alert limit
        if (this.alerts.length > this.maxAlerts) {
            this.alerts = this.alerts.slice(0, this.maxAlerts);
        }

        // Log critical alerts
        if (newAlert.type === 'CRITICAL') {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('[SECURITY ALERT - CRITICAL]:', {
                id: newAlert.id,
                title: newAlert.title,
                description: newAlert.description,
                userId: newAlert.userId,
                timestamp: newAlert.timestamp
            });
        }

        return newAlert;
    }

    /**
     * Resolve a security alert
     * @param alertId Alert ID to resolve
     * @param resolvedBy User ID who resolved the alert
     * @returns Updated alert or null if not found
     */
    resolveAlert(alertId: string, resolvedBy: string): SecurityAlert | null {
        const alert = this.alerts.find(a => a.id === alertId);
        if (alert && !alert.isResolved) {
            alert.isResolved = true;
            alert.resolvedBy = resolvedBy;
            alert.resolvedAt = new Date();
            return alert;
        }
        return null;
    }

    /**
     * Get active (unresolved) alerts
     * @param limit Maximum number of alerts to return
     * @returns Array of active alerts
     */
    getActiveAlerts(limit = 50): SecurityAlert[] {
        return this.alerts
            .filter(alert => !alert.isResolved)
            .slice(0, limit);
    }

    /**
     * Get all alerts with optional filtering
     * @param filters Optional filters for alerts
     * @returns Array of alerts
     */
    getAllAlerts(filters: {
        type?: SecurityAlert['type'];
        isResolved?: boolean;
        userId?: string;
        gymId?: string;
        limit?: number;
    } = {}): SecurityAlert[] {
        let filteredAlerts = this.alerts;

        if (filters.type) {
            filteredAlerts = filteredAlerts.filter(a => a.type === filters.type);
        }
        if (filters.isResolved !== undefined) {
            filteredAlerts = filteredAlerts.filter(a => a.isResolved === filters.isResolved);
        }
        if (filters.userId) {
            filteredAlerts = filteredAlerts.filter(a => a.userId === filters.userId);
        }
        if (filters.gymId) {
            filteredAlerts = filteredAlerts.filter(a => a.gymId === filters.gymId);
        }

        return filteredAlerts.slice(0, filters.limit || 100);
    }

    /**
     * Get security statistics for a specific gym
     * @param gymId Gym ID
     * @param timeRange Time range in hours
     * @returns Gym-specific security metrics
     */
    async getGymSecurityMetrics(gymId: string, timeRange = 24): Promise<Partial<SecurityDashboardMetrics>> {
        const startDate = new Date(Date.now() - (timeRange * 60 * 60 * 1000));

        const events = await securityAuditor.getSecurityEvents({
            gymId,
            startDate,
            endDate: new Date(),
            limit: 1000
        });

        const violations = events.filter(e => e.result === 'DENIED');
        const alerts = this.alerts.filter(a => a.gymId === gymId && !a.isResolved);

        return {
            overview: {
                totalEvents: events.length,
                securityViolations: violations.length,
                threatsDetected: alerts.filter(a => a.type === 'CRITICAL').length,
                activeUsers: new Set(events.map(e => e.userId)).size,
                riskScore: this.calculateRiskScore(events),
                lastUpdated: new Date()
            },
            recentActivity: {
                events: events.slice(0, 20),
                violations: violations.slice(0, 10),
                threats: []
            },
            alerts
        };
    }

    /**
     * Initialize event listeners for real-time monitoring
     */
    private initializeEventListeners(): void {
        // Listen for critical security events
        securityEventStream.on('criticalEvent', (event) => {
            this.createAlert({
                type: 'CRITICAL',
                title: 'Critical Security Event Detected',
                description: `Critical security event: ${event.event.action} on ${event.event.resource}`,
                userId: event.event.userId,
                gymId: event.event.gymId,
                resourceId: event.event.resourceId,
                metadata: event.metadata
            });
        });

        // Listen for high-risk events
        securityEventStream.on('highRiskEvent', (event) => {
            this.createAlert({
                type: 'HIGH',
                title: 'High Risk Security Event',
                description: `High risk activity detected: ${event.event.action} (Risk Score: ${event.metadata.riskScore})`,
                userId: event.event.userId,
                gymId: event.event.gymId,
                resourceId: event.event.resourceId,
                metadata: event.metadata
            });
        });

        // Listen for threat detections
        securityEventStream.on('threat_detected', (event) => {
            this.createAlert({
                type: 'CRITICAL',
                title: 'Automated Threat Detection',
                description: `Threat detected by rules: ${event.metadata.detectionRules?.join(', ')}`,
                userId: event.event.userId,
                gymId: event.event.gymId,
                resourceId: event.event.resourceId,
                metadata: event.metadata
            });
        });

        // Listen for suspicious activity
        securityEventStream.on('suspicious_activity', (event) => {
            this.createAlert({
                type: 'MEDIUM',
                title: 'Suspicious Activity Detected',
                description: `Suspicious activity detected by rules: ${event.metadata.detectionRules?.join(', ')}`,
                userId: event.event.userId,
                gymId: event.event.gymId,
                resourceId: event.event.resourceId,
                metadata: event.metadata
            });
        });
    }

    /**
     * Calculate overview metrics
     */
    private async calculateOverviewMetrics(events: SecurityAuditEvent[], timeRange: number) {
        const violations = events.filter(e => e.result === 'DENIED');
        const threats = this.alerts.filter(a =>
            a.type === 'CRITICAL' &&
            a.timestamp >= new Date(Date.now() - (timeRange * 60 * 60 * 1000))
        );

        return {
            totalEvents: events.length,
            securityViolations: violations.length,
            threatsDetected: threats.length,
            activeUsers: new Set(events.map(e => e.userId)).size,
            riskScore: this.calculateRiskScore(events),
            lastUpdated: new Date()
        };
    }

    /**
     * Get recent activity
     */
    private getRecentActivity(events: SecurityAuditEvent[], streamEvents: any[]) {
        const violations = events.filter(e => e.result === 'DENIED').slice(0, 10);
        const threats = streamEvents
            .filter(e => e.type === 'THREAT_DETECTED')
            .map(e => e.event)
            .slice(0, 5);

        return {
            events: events.slice(0, 20),
            violations,
            threats
        };
    }

    /**
     * Calculate detailed statistics
     */
    private async calculateStatistics(events: SecurityAuditEvent[], timeRange: number) {
        // Events by type
        const eventsByType: Record<string, number> = {};
        events.forEach(e => {
            eventsByType[e.action] = (eventsByType[e.action] || 0) + 1;
        });

        // Events by severity
        const eventsBySeverity: Record<string, number> = {};
        events.forEach(e => {
            eventsBySeverity[e.severity] = (eventsBySeverity[e.severity] || 0) + 1;
        });

        // Top users
        const userStats: Record<string, { eventCount: number; violationCount: number }> = {};
        events.forEach(e => {
            if (!userStats[e.userId]) {
                userStats[e.userId] = { eventCount: 0, violationCount: 0 };
            }
            const stats = userStats[e.userId]!; // Non-null assertion since we just ensured it exists
            stats.eventCount++;
            if (e.result === 'DENIED') {
                stats.violationCount++;
            }
        });

        const topUsers = Object.entries(userStats)
            .map(([userId, stats]) => ({ userId, ...stats }))
            .sort((a, b) => b.eventCount - a.eventCount)
            .slice(0, 10);

        // Top resources
        const resourceStats: Record<string, { accessCount: number; violationCount: number }> = {};
        events.forEach(e => {
            if (!resourceStats[e.resource]) {
                resourceStats[e.resource] = { accessCount: 0, violationCount: 0 };
            }
            const stats = resourceStats[e.resource]!; // Non-null assertion since we just ensured it exists
            stats.accessCount++;
            if (e.result === 'DENIED') {
                stats.violationCount++;
            }
        });

        const topResources = Object.entries(resourceStats)
            .map(([resource, stats]) => ({ resource, ...stats }))
            .sort((a, b) => b.accessCount - a.accessCount)
            .slice(0, 10);

        // Hourly activity
        const hourlyActivity = Array.from({ length: 24 }, (_, hour) => {
            const hourEvents = events.filter(e => e.timestamp.getHours() === hour);
            return {
                hour,
                eventCount: hourEvents.length,
                violationCount: hourEvents.filter(e => e.result === 'DENIED').length
            };
        });

        return {
            eventsByType,
            eventsBySeverity,
            topUsers,
            topResources,
            hourlyActivity
        };
    }

    /**
     * Get threat detection metrics
     */
    private getThreatDetectionMetrics(streamEvents: any[]) {
        const rules = threatDetectionEngine.getRules();
        const activeRules = rules.filter(r => r.enabled).length;

        const threatEvents = streamEvents.filter(e =>
            e.type === 'THREAT_DETECTED' || e.type === 'SUSPICIOUS_ACTIVITY'
        );

        return {
            activeRules,
            detectionRate: threatEvents.length / Math.max(streamEvents.length, 1),
            falsePositiveRate: 0.05, // Placeholder - would need actual false positive tracking
            topThreats: [] // Placeholder - would aggregate by rule
        };
    }

    /**
     * Calculate overall risk score
     */
    private calculateRiskScore(events: SecurityAuditEvent[]): number {
        if (events.length === 0) return 0;

        const weights = {
            'LOW': 1,
            'MEDIUM': 3,
            'HIGH': 7,
            'CRITICAL': 15
        };

        const totalWeight = events.reduce((sum, event) => {
            const weight = weights[event.severity] || 1;
            return sum + (event.result === 'DENIED' ? weight * 2 : weight);
        }, 0);

        const maxPossibleWeight = events.length * weights.CRITICAL * 2;
        return Math.min(Math.round((totalWeight / maxPossibleWeight) * 100), 100);
    }
}

// Export singleton instance
export const securityDashboard = new SecurityDashboard();
