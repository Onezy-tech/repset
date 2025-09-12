import type { SecurityAuditEvent } from '../../../../types/permission';
import { SecurityEventStream } from '../securityEventStream';

describe('SecurityEventStream', () => {
    let eventStream: SecurityEventStream;
    let mockEvent: SecurityAuditEvent;

    beforeEach(() => {
        eventStream = new SecurityEventStream();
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
    });

    afterEach(() => {
        eventStream.removeAllListeners();
        eventStream.clearBuffer();
    });

    describe('emitSecurityEvent', () => {
        it('should emit security event with correct type', (done) => {
            eventStream.on('securityEvent', (streamEvent) => {
                expect(streamEvent.type).toBe('ACCESS_GRANTED');
                expect(streamEvent.event).toEqual(mockEvent);
                expect(streamEvent.metadata.timestamp).toBeInstanceOf(Date);
                done();
            });

            eventStream.emitSecurityEvent(mockEvent, 'ACCESS_GRANTED');
        });

        it('should add event to buffer', () => {
            eventStream.emitSecurityEvent(mockEvent);
            const recentEvents = eventStream.getRecentEvents(1);

            expect(recentEvents).toHaveLength(1);
            expect(recentEvents[0].event).toEqual(mockEvent);
        });

        it('should emit specific event type', (done) => {
            eventStream.on('access_granted', (streamEvent) => {
                expect(streamEvent.type).toBe('ACCESS_GRANTED');
                done();
            });

            eventStream.emitSecurityEvent(mockEvent, 'ACCESS_GRANTED');
        });
    });

    describe('emitViolation', () => {
        it('should emit violation with calculated risk score', (done) => {
            const violationEvent = { ...mockEvent, result: 'DENIED' as const, severity: 'HIGH' as const };

            eventStream.on('security_violation', (streamEvent) => {
                expect(streamEvent.type).toBe('SECURITY_VIOLATION');
                expect(streamEvent.metadata.riskScore).toBeGreaterThan(0);
                done();
            });

            eventStream.emitViolation(violationEvent);
        });
    });

    describe('emitSuspiciousActivity', () => {
        it('should emit suspicious activity with detection rules', (done) => {
            const detectionRules = ['multiple_failed_attempts', 'rapid_requests'];

            eventStream.on('suspicious_activity', (streamEvent) => {
                expect(streamEvent.type).toBe('SUSPICIOUS_ACTIVITY');
                expect(streamEvent.metadata.detectionRules).toEqual(detectionRules);
                expect(streamEvent.metadata.riskScore).toBeGreaterThan(0);
                done();
            });

            eventStream.emitSuspiciousActivity(mockEvent, detectionRules);
        });
    });

    describe('emitThreatDetected', () => {
        it('should emit threat detection with high risk score', (done) => {
            const detectionRules = ['admin_escalation_attempt'];

            eventStream.on('threat_detected', (streamEvent) => {
                expect(streamEvent.type).toBe('THREAT_DETECTED');
                expect(streamEvent.metadata.detectionRules).toEqual(detectionRules);
                expect(streamEvent.metadata.riskScore).toBeGreaterThanOrEqual(85);
                done();
            });

            eventStream.emitThreatDetected(mockEvent, detectionRules);
        });
    });

    describe('buffer management', () => {
        it('should maintain buffer size limit', () => {
            // Create more events than buffer size
            for (let i = 0; i < 1100; i++) {
                eventStream.emitSecurityEvent({
                    ...mockEvent,
                    id: `event-${i}`
                });
            }

            const recentEvents = eventStream.getRecentEvents(2000);
            expect(recentEvents.length).toBeLessThanOrEqual(1000);
        });

        it('should return events by type', () => {
            eventStream.emitSecurityEvent(mockEvent, 'ACCESS_GRANTED');
            eventStream.emitViolation({ ...mockEvent, result: 'DENIED' });
            eventStream.emitSuspiciousActivity(mockEvent, ['test_rule']);

            const violations = eventStream.getEventsByType('SECURITY_VIOLATION');
            const suspicious = eventStream.getEventsByType('SUSPICIOUS_ACTIVITY');

            expect(violations).toHaveLength(1);
            expect(suspicious).toHaveLength(1);
        });

        it('should clear buffer', () => {
            eventStream.emitSecurityEvent(mockEvent);
            expect(eventStream.getRecentEvents()).toHaveLength(1);

            eventStream.clearBuffer();
            expect(eventStream.getRecentEvents()).toHaveLength(0);
        });
    });

    describe('processing control', () => {
        it('should start and stop processing', () => {
            eventStream.startProcessing();
            eventStream.stopProcessing();
            // No errors should occur
            expect(true).toBe(true);
        });
    });

    describe('risk score calculation', () => {
        it('should calculate higher risk for denied access', () => {
            const allowedEvent = { ...mockEvent, result: 'ALLOWED' as const };
            const deniedEvent = { ...mockEvent, result: 'DENIED' as const };

            eventStream.emitSecurityEvent(allowedEvent);
            eventStream.emitViolation(deniedEvent);

            const events = eventStream.getRecentEvents(2);
            const allowedRisk = events.find(e => e.event.result === 'ALLOWED')?.metadata.riskScore || 0;
            const deniedRisk = events.find(e => e.event.result === 'DENIED')?.metadata.riskScore || 0;

            expect(deniedRisk).toBeGreaterThan(allowedRisk);
        });

        it('should calculate higher risk for admin resources', () => {
            const regularEvent = { ...mockEvent, resource: 'user_profile' };
            const adminEvent = { ...mockEvent, resource: 'admin_panel' };

            eventStream.emitSecurityEvent(regularEvent);
            eventStream.emitSecurityEvent(adminEvent);

            const events = eventStream.getRecentEvents(2);
            const regularRisk = events.find(e => e.event.resource === 'user_profile')?.metadata.riskScore || 0;
            const adminRisk = events.find(e => e.event.resource === 'admin_panel')?.metadata.riskScore || 0;

            expect(adminRisk).toBeGreaterThan(regularRisk);
        });

        it('should calculate higher risk for critical severity', () => {
            const lowEvent = { ...mockEvent, severity: 'LOW' as const };
            const criticalEvent = { ...mockEvent, severity: 'CRITICAL' as const };

            eventStream.emitSecurityEvent(lowEvent);
            eventStream.emitSecurityEvent(criticalEvent);

            const events = eventStream.getRecentEvents(2);
            const lowRisk = events.find(e => e.event.severity === 'LOW')?.metadata.riskScore || 0;
            const criticalRisk = events.find(e => e.event.severity === 'CRITICAL')?.metadata.riskScore || 0;

            expect(criticalRisk).toBeGreaterThan(lowRisk);
        });
    });
});