import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SecurityAuditEvent, SecurityEventFilters } from '../../../types/permission';
import { SecurityAuditor } from '../securityAuditor';

// Mock the database
vi.mock('../../../../db', () => ({
    prisma: {
        securityAuditLog: {
            create: vi.fn(),
            findMany: vi.fn(),
        }
    }
}));

import { prisma } from '../../../../db';


describe('SecurityAuditor', () => {
    let auditor: SecurityAuditor;
    let mockConsoleError: any;
    let mockConsoleWarn: any;

    beforeEach(() => {
        auditor = new SecurityAuditor();
        mockConsoleError = vi.spyOn(console, 'error').mockImplementation(() => { });
        mockConsoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => { });
        vi.clearAllMocks();
    });

    afterEach(() => {
        mockConsoleError.mockRestore();
        mockConsoleWarn.mockRestore();
    });

    describe('logAccess', () => {
        it('should log successful access events to database', async () => {
            const mockEvent: SecurityAuditEvent = {
                id: 'test-event-1',
                userId: 'user-123',
                action: 'VIEW_DASHBOARD',
                resource: 'ADMIN_PANEL',
                resourceId: 'dashboard-1',
                gymId: 'gym-123',
                result: 'ALLOWED',
                reason: 'User has admin role',
                ipAddress: '192.168.1.1',
                userAgent: 'Mozilla/5.0 Test Browser',
                timestamp: new Date('2023-01-01T10:00:00Z'),
                severity: 'LOW'
            };

            (prisma.securityAuditLog.create as any).mockResolvedValue({ id: 'audit-log-1' });

            await auditor.logAccess(mockEvent);

            expect(prisma.securityAuditLog.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: 'user-123',
                    action: 'VIEW_DASHBOARD',
                    resource: 'ADMIN_PANEL',
                    resourceId: 'dashboard-1',
                    gymId: 'gym-123',
                    result: 'ALLOWED',
                    reason: 'User has admin role',
                    ipAddress: '192.168.1.1',
                    userAgent: 'Mozilla/5.0 Test Browser',
                    severity: 'LOW',
                    timestamp: mockEvent.timestamp,
                })
            });
        });

        it('should handle database errors gracefully', async () => {
            const mockEvent: SecurityAuditEvent = {
                id: 'test-event-1',
                userId: 'user-123',
                action: 'VIEW_DASHBOARD',
                resource: 'ADMIN_PANEL',
                result: 'ALLOWED',
                ipAddress: '192.168.1.1',
                userAgent: 'Mozilla/5.0 Test Browser',
                timestamp: new Date(),
                severity: 'LOW'
            };

            (prisma.securityAuditLog.create as any).mockRejectedValue(new Error('Database error'));

            // Should not throw
            await expect(auditor.logAccess(mockEvent)).resolves.toBeUndefined();

            expect(mockConsoleError).toHaveBeenCalledWith('Failed to log security access event:', expect.any(Error));
        });
    });

    describe('logSecurityViolation', () => {
        it('should log security violations with escalated severity', async () => {
            const mockEvent: SecurityAuditEvent = {
                id: 'test-violation-1',
                userId: 'user-123',
                action: 'ACCESS_ADMIN_ROUTE',
                resource: 'ADMIN_PANEL',
                result: 'DENIED',
                reason: 'Insufficient permissions',
                ipAddress: '192.168.1.1',
                userAgent: 'Mozilla/5.0 Test Browser',
                timestamp: new Date('2023-01-01T10:00:00Z'),
                severity: 'LOW'
            };

            (prisma.securityAuditLog.create as any).mockResolvedValue({ id: 'audit-log-1' });

            await auditor.logSecurityViolation(mockEvent);

            expect(prisma.securityAuditLog.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: 'user-123',
                    action: 'ACCESS_ADMIN_ROUTE',
                    resource: 'ADMIN_PANEL',
                    result: 'DENIED',
                    reason: 'Insufficient permissions',
                    severity: 'MEDIUM', // Escalated from LOW to MEDIUM
                })
            });
        });

        it('should log critical violations to console', async () => {
            const mockEvent: SecurityAuditEvent = {
                id: 'test-critical-1',
                userId: 'user-123',
                action: 'PRIVILEGE_ESCALATION',
                resource: 'ADMIN_PANEL',
                result: 'DENIED',
                reason: 'Attempted privilege escalation',
                ipAddress: '192.168.1.1',
                userAgent: 'Mozilla/5.0 Test Browser',
                timestamp: new Date(),
                severity: 'CRITICAL'
            };

            (prisma.securityAuditLog.create as any).mockResolvedValue({ id: 'audit-log-1' });

            await auditor.logSecurityViolation(mockEvent);

            expect(mockConsoleWarn).toHaveBeenCalledWith('CRITICAL SECURITY VIOLATION:', expect.objectContaining({
                userId: 'user-123',
                action: 'PRIVILEGE_ESCALATION',
                resource: 'ADMIN_PANEL',
                reason: 'Attempted privilege escalation'
            }));
        });

        it('should handle database errors gracefully', async () => {
            const mockEvent: SecurityAuditEvent = {
                id: 'test-violation-1',
                userId: 'user-123',
                action: 'ACCESS_ADMIN_ROUTE',
                resource: 'ADMIN_PANEL',
                result: 'DENIED',
                reason: 'Insufficient permissions',
                ipAddress: '192.168.1.1',
                userAgent: 'Mozilla/5.0 Test Browser',
                timestamp: new Date(),
                severity: 'LOW'
            };

            (prisma.securityAuditLog.create as any).mockRejectedValue(new Error('Database error'));

            // Should not throw
            await expect(auditor.logSecurityViolation(mockEvent)).resolves.toBeUndefined();

            expect(mockConsoleError).toHaveBeenCalledWith('Failed to log security violation event:', expect.any(Error));
        });
    });

    describe('getSecurityEvents', () => {
        it('should query security events with filters', async () => {
            const mockFilters: SecurityEventFilters = {
                userId: 'user-123',
                gymId: 'gym-123',
                resource: 'ADMIN_PANEL',
                result: 'DENIED',
                severity: 'HIGH',
                startDate: new Date('2023-01-01'),
                endDate: new Date('2023-01-31'),
                limit: 50,
                offset: 0
            };

            const mockAuditLogs = [
                {
                    id: 'audit-1',
                    userId: 'user-123',
                    action: 'ACCESS_ADMIN_ROUTE',
                    resource: 'ADMIN_PANEL',
                    resourceId: null,
                    gymId: 'gym-123',
                    result: 'DENIED',
                    reason: 'Insufficient permissions',
                    ipAddress: '192.168.1.1',
                    userAgent: 'Mozilla/5.0 Test Browser',
                    timestamp: new Date('2023-01-15T10:00:00Z'),
                    severity: 'HIGH',
                    user: {
                        id: 'user-123',
                        name: 'Test User',
                        email: 'test@example.com',
                        platformRoles: 'USER'
                    },
                    gym: {
                        id: 'gym-123',
                        name: 'Test Gym',
                        slug: 'test-gym'
                    }
                }
            ];

            (prisma.securityAuditLog.findMany as any).mockResolvedValue(mockAuditLogs);

            const result = await auditor.getSecurityEvents(mockFilters);

            expect(prisma.securityAuditLog.findMany).toHaveBeenCalledWith({
                where: {
                    userId: 'user-123',
                    gymId: 'gym-123',
                    resource: 'ADMIN_PANEL',
                    result: 'DENIED',
                    severity: 'HIGH',
                    timestamp: {
                        gte: new Date('2023-01-01'),
                        lte: new Date('2023-01-31')
                    }
                },
                orderBy: {
                    timestamp: 'desc'
                },
                take: 50,
                skip: 0,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            platformRoles: true
                        }
                    },
                    gym: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    }
                }
            });

            expect(result).toHaveLength(1);
            expect(result[0]).toEqual({
                id: 'audit-1',
                userId: 'user-123',
                action: 'ACCESS_ADMIN_ROUTE',
                resource: 'ADMIN_PANEL',
                resourceId: undefined,
                gymId: 'gym-123',
                result: 'DENIED',
                reason: 'Insufficient permissions',
                ipAddress: '192.168.1.1',
                userAgent: 'Mozilla/5.0 Test Browser',
                timestamp: new Date('2023-01-15T10:00:00Z'),
                severity: 'HIGH'
            });
        });

        it('should apply default limit when not specified', async () => {
            const mockFilters: SecurityEventFilters = {};

            (prisma.securityAuditLog.findMany as any).mockResolvedValue([]);

            await auditor.getSecurityEvents(mockFilters);

            expect(prisma.securityAuditLog.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    take: 100, // Default limit
                    skip: 0    // Default offset
                })
            );
        });

        it('should handle database errors', async () => {
            const mockFilters: SecurityEventFilters = {};

            (prisma.securityAuditLog.findMany as any).mockRejectedValue(new Error('Database error'));

            await expect(auditor.getSecurityEvents(mockFilters)).rejects.toThrow('Failed to retrieve security events');
        });
    });

    describe('Static factory methods', () => {
        describe('createAccessEvent', () => {
            it('should create a properly formatted access event', () => {
                const event = SecurityAuditor.createAccessEvent(
                    'user-123',
                    'VIEW_DASHBOARD',
                    'ADMIN_PANEL',
                    {
                        resourceId: 'dashboard-1',
                        gymId: 'gym-123',
                        ipAddress: '192.168.1.1',
                        userAgent: 'Mozilla/5.0 Test Browser',
                        reason: 'User has admin role'
                    }
                );

                expect(event).toEqual({
                    id: expect.stringMatching(/^audit_\d+_[a-z0-9]+$/),
                    userId: 'user-123',
                    action: 'VIEW_DASHBOARD',
                    resource: 'ADMIN_PANEL',
                    resourceId: 'dashboard-1',
                    gymId: 'gym-123',
                    result: 'ALLOWED',
                    reason: 'User has admin role',
                    ipAddress: '192.168.1.1',
                    userAgent: 'Mozilla/5.0 Test Browser',
                    timestamp: expect.any(Date),
                    severity: 'LOW'
                });
            });
        });

        describe('createViolationEvent', () => {
            it('should create a properly formatted violation event', () => {
                const event = SecurityAuditor.createViolationEvent(
                    'user-123',
                    'ACCESS_ADMIN_ROUTE',
                    'ADMIN_PANEL',
                    {
                        resourceId: 'admin-settings',
                        gymId: 'gym-123',
                        ipAddress: '192.168.1.1',
                        userAgent: 'Mozilla/5.0 Test Browser',
                        reason: 'Insufficient permissions',
                        severity: 'HIGH'
                    }
                );

                expect(event).toEqual({
                    id: expect.stringMatching(/^audit_\d+_[a-z0-9]+$/),
                    userId: 'user-123',
                    action: 'ACCESS_ADMIN_ROUTE',
                    resource: 'ADMIN_PANEL',
                    resourceId: 'admin-settings',
                    gymId: 'gym-123',
                    result: 'DENIED',
                    reason: 'Insufficient permissions',
                    ipAddress: '192.168.1.1',
                    userAgent: 'Mozilla/5.0 Test Browser',
                    timestamp: expect.any(Date),
                    severity: 'HIGH'
                });
            });

            it('should use default severity when not specified', () => {
                const event = SecurityAuditor.createViolationEvent(
                    'user-123',
                    'ACCESS_ADMIN_ROUTE',
                    'ADMIN_PANEL',
                    {
                        ipAddress: '192.168.1.1',
                        userAgent: 'Mozilla/5.0 Test Browser',
                        reason: 'Insufficient permissions'
                    }
                );

                expect(event.severity).toBe('MEDIUM');
            });
        });
    });
});