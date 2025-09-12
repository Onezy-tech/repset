import { EventEmitter } from 'events';
import type { SecurityAuditEvent } from '../../../types/permission';

/**
 * Security event types for real-time monitoring
 */
export interface SecurityEventStreamEvent {
    type: 'SECURITY_VIOLATION' | 'ACCESS_GRANTED' | 'SUSPICIOUS_ACTIVITY' | 'THREAT_DETECTED';
    event: SecurityAuditEvent;
    metadata: {
        detectionRules?: string[];
        riskScore?: number;
        correlationId?: string;
        timestamp: Date;
    };
}

/**
 * Security event stream for real-time processing of security events
 * Provides event-driven architecture for security monitoring
 */
export class SecurityEventStream extends EventEmitter {
    private static instance: SecurityEventStream;
    private isProcessing = false;
    private eventBuffer: SecurityEventStreamEvent[] = [];
    private readonly maxBufferSize = 1000;

    private constructor() {
        super();
        this.setMaxListeners(50); // Allow multiple listeners
    }

    /**
     * Get singleton instance of SecurityEventStream
     */
    static getInstance(): SecurityEventStream {
        if (!SecurityEventStream.instance) {
            SecurityEventStream.instance = new SecurityEventStream();
        }
        return SecurityEventStream.instance;
    }

    /**
     * Emit a security event to the stream
     * @param event Security audit event
     * @param eventType Type of security event
     * @param metadata Additional metadata for the event
     */
    emitSecurityEvent(
        event: SecurityAuditEvent,
        eventType: SecurityEventStreamEvent['type'] = 'ACCESS_GRANTED',
        metadata: Partial<SecurityEventStreamEvent['metadata']> = {}
    ): void {
        const streamEvent: SecurityEventStreamEvent = {
            type: eventType,
            event,
            metadata: {
                timestamp: new Date(),
                ...metadata
            }
        };

        // Add to buffer for processing
        this.addToBuffer(streamEvent);

        // Emit to listeners
        this.emit('securityEvent', streamEvent);
        this.emit(eventType.toLowerCase(), streamEvent);

        // Process the event
        this.processEvent(streamEvent);
    }

    /**
     * Emit a security violation event
     * @param event Security audit event
     * @param metadata Additional metadata
     */
    emitViolation(event: SecurityAuditEvent, metadata: Partial<SecurityEventStreamEvent['metadata']> = {}): void {
        this.emitSecurityEvent(event, 'SECURITY_VIOLATION', {
            ...metadata,
            riskScore: this.calculateRiskScore(event)
        });
    }

    /**
     * Emit a suspicious activity event
     * @param event Security audit event
     * @param detectionRules Rules that triggered the detection
     * @param metadata Additional metadata
     */
    emitSuspiciousActivity(
        event: SecurityAuditEvent,
        detectionRules: string[],
        metadata: Partial<SecurityEventStreamEvent['metadata']> = {}
    ): void {
        this.emitSecurityEvent(event, 'SUSPICIOUS_ACTIVITY', {
            ...metadata,
            detectionRules,
            riskScore: this.calculateRiskScore(event, detectionRules)
        });
    }

    /**
     * Emit a threat detection event
     * @param event Security audit event
     * @param detectionRules Rules that triggered the detection
     * @param metadata Additional metadata
     */
    emitThreatDetected(
        event: SecurityAuditEvent,
        detectionRules: string[],
        metadata: Partial<SecurityEventStreamEvent['metadata']> = {}
    ): void {
        this.emitSecurityEvent(event, 'THREAT_DETECTED', {
            ...metadata,
            detectionRules,
            riskScore: this.calculateRiskScore(event, detectionRules, true)
        });
    }

    /**
     * Get recent events from buffer
     * @param limit Maximum number of events to return
     * @returns Array of recent security events
     */
    getRecentEvents(limit = 100): SecurityEventStreamEvent[] {
        return this.eventBuffer.slice(-limit);
    }

    /**
     * Get events by type from buffer
     * @param eventType Type of events to retrieve
     * @param limit Maximum number of events to return
     * @returns Array of matching security events
     */
    getEventsByType(eventType: SecurityEventStreamEvent['type'], limit = 100): SecurityEventStreamEvent[] {
        return this.eventBuffer
            .filter(event => event.type === eventType)
            .slice(-limit);
    }

    /**
     * Clear the event buffer
     */
    clearBuffer(): void {
        this.eventBuffer = [];
    }

    /**
     * Start processing events
     */
    startProcessing(): void {
        this.isProcessing = true;
    }

    /**
     * Stop processing events
     */
    stopProcessing(): void {
        this.isProcessing = false;
    }

    /**
     * Add event to buffer with size management
     * @param event Security event stream event
     */
    private addToBuffer(event: SecurityEventStreamEvent): void {
        this.eventBuffer.push(event);

        // Maintain buffer size
        if (this.eventBuffer.length > this.maxBufferSize) {
            this.eventBuffer = this.eventBuffer.slice(-this.maxBufferSize);
        }
    }

    /**
     * Process individual security event
     * @param event Security event stream event
     */
    private processEvent(event: SecurityEventStreamEvent): void {
        if (!this.isProcessing) return;

        try {
            // Log high-severity events immediately
            if (event.event.severity === 'CRITICAL' || event.event.severity === 'HIGH') {
                console.warn(`[SECURITY] ${event.type}:`, {
                    userId: event.event.userId,
                    action: event.event.action,
                    resource: event.event.resource,
                    severity: event.event.severity,
                    riskScore: event.metadata.riskScore,
                    timestamp: event.metadata.timestamp
                });
            }

            // Emit specific events for different severity levels
            if (event.event.severity === 'CRITICAL') {
                this.emit('criticalEvent', event);
            }

            if (event.metadata.riskScore && event.metadata.riskScore > 80) {
                this.emit('highRiskEvent', event);
            }
        } catch (error) {
            console.error('Error processing security event:', error);
        }
    }

    /**
     * Calculate risk score for security event
     * @param event Security audit event
     * @param detectionRules Optional detection rules
     * @param isThreat Whether this is a detected threat
     * @returns Risk score (0-100)
     */
    private calculateRiskScore(
        event: SecurityAuditEvent,
        detectionRules: string[] = [],
        isThreat = false
    ): number {
        let score = 0;

        // Base score by severity
        switch (event.severity) {
            case 'LOW':
                score = 10;
                break;
            case 'MEDIUM':
                score = 30;
                break;
            case 'HIGH':
                score = 60;
                break;
            case 'CRITICAL':
                score = 90;
                break;
        }

        // Increase score for denied access
        if (event.result === 'DENIED') {
            score += 20;
        }

        // Increase score for admin resource access attempts
        if (event.resource.includes('admin') || event.action.includes('admin')) {
            score += 15;
        }

        // Increase score based on detection rules
        score += detectionRules.length * 5;

        // Maximum score for detected threats
        if (isThreat) {
            score = Math.max(score, 85);
        }

        return Math.min(score, 100);
    }
}

// Export singleton instance
export const securityEventStream = SecurityEventStream.getInstance();