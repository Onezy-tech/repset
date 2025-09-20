/**
 * Comprehensive authentication logging utility for tRPC procedures
 * Provides centralized logging for all authentication attempts, successes, and failures
 */

import { SecurityAuditor } from "../services/security/securityAuditor";
import { Context } from "../trpc";

export interface AuthenticationLogContext {
    userId?: string;
    clerkId?: string;
    requestId?: string;
    path?: string;
    gymId?: string;
    resourceId?: string;
    userRole?: string;
    sessionId?: string;
    ipAddress?: string;
    userAgent?: string;
    startTime?: number;
}

export class AuthenticationLogger {
    constructor(private securityAuditor: SecurityAuditor) { }

    /**
     * Log authentication attempt
     */
    async logAuthenticationAttempt(
        context: AuthenticationLogContext,
        procedureType: 'GENERAL' | 'ADMIN' | 'SUPERADMIN' | 'SECURE_SUPERADMIN' | 'GYM_MEMBER' | 'GYM_ADMIN' | 'GYM_STAFF'
    ): Promise<void> {
        const severity = this.getAttemptSeverity(procedureType);

        // Use database user ID if available, otherwise use Clerk ID (validation will handle it)
        const userId = context.userId || context.clerkId || 'anonymous';

        await this.securityAuditor.logAccess({
            id: `${procedureType.toLowerCase()}_attempt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            userId,
            action: `${procedureType}_AUTH_ATTEMPT`,
            resource: this.getResourceType(procedureType),
            resourceId: context.path,
            gymId: context.gymId,
            result: 'ALLOWED', // Attempt is allowed to proceed to validation
            reason: this.createAttemptReason(context, procedureType),
            ipAddress: context.ipAddress || 'unknown',
            userAgent: context.userAgent || 'unknown',
            requestId: context.requestId,
            timestamp: new Date(),
            severity
        });
    }

    /**
     * Log authentication success
     */
    async logAuthenticationSuccess(
        context: AuthenticationLogContext,
        procedureType: 'GENERAL' | 'ADMIN' | 'SUPERADMIN' | 'SECURE_SUPERADMIN' | 'GYM_MEMBER' | 'GYM_ADMIN' | 'GYM_STAFF',
        additionalInfo?: string
    ): Promise<void> {
        const duration = context.startTime ? Date.now() - context.startTime : 0;

        await this.securityAuditor.logAccess({
            id: `${procedureType.toLowerCase()}_success_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            userId: context.userId!,
            action: `${procedureType}_AUTH_SUCCESS`,
            resource: this.getResourceType(procedureType),
            resourceId: context.path,
            gymId: context.gymId,
            result: 'ALLOWED',
            reason: this.createSuccessReason(context, procedureType, duration, additionalInfo),
            ipAddress: context.ipAddress || 'unknown',
            userAgent: context.userAgent || 'unknown',
            requestId: context.requestId,
            timestamp: new Date(),
            severity: 'LOW'
        });
    }

    /**
     * Log authentication failure
     */
    async logAuthenticationFailure(
        context: AuthenticationLogContext,
        procedureType: 'GENERAL' | 'ADMIN' | 'SUPERADMIN' | 'SECURE_SUPERADMIN' | 'GYM_MEMBER' | 'GYM_ADMIN' | 'GYM_STAFF',
        failureReason: string,
        failureType: 'NO_USER' | 'INSUFFICIENT_ROLE' | 'NO_PROFILE' | 'NO_GYM_ACCESS' | 'INVALID_SESSION' | 'PERMISSION_DENIED'
    ): Promise<void> {
        const severity = this.getFailureSeverity(procedureType, failureType);

        // Use database user ID if available, otherwise use Clerk ID (validation will handle it)
        const userId = context.userId || context.clerkId || 'anonymous';

        await this.securityAuditor.logSecurityViolation({
            id: `${procedureType.toLowerCase()}_fail_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            userId,
            action: `${procedureType}_AUTH_FAILED`,
            resource: this.getResourceType(procedureType),
            resourceId: context.path,
            gymId: context.gymId,
            result: 'DENIED',
            reason: this.createFailureReason(context, procedureType, failureReason, failureType),
            ipAddress: context.ipAddress || 'unknown',
            userAgent: context.userAgent || 'unknown',
            requestId: context.requestId,
            timestamp: new Date(),
            severity
        });
    }

    /**
     * Log session-related authentication events
     */
    async logSessionEvent(
        context: AuthenticationLogContext,
        eventType: 'SESSION_VALIDATION' | 'SESSION_EXPIRED' | 'SESSION_INVALID',
        result: 'SUCCESS' | 'FAILURE',
        reason?: string
    ): Promise<void> {
        const isFailure = result === 'FAILURE';
        const logMethod = isFailure ?
            this.securityAuditor.logSecurityViolation.bind(this.securityAuditor) :
            this.securityAuditor.logAccess.bind(this.securityAuditor);

        // Use database user ID if available, otherwise use Clerk ID (validation will handle it)
        const userId = context.userId || context.clerkId || 'anonymous';

        await logMethod({
            id: `session_${eventType.toLowerCase()}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            userId,
            action: eventType,
            resource: 'session',
            resourceId: context.sessionId,
            result: isFailure ? 'DENIED' : 'ALLOWED',
            reason: reason || `Session ${eventType.toLowerCase().replace('_', ' ')}`,
            ipAddress: context.ipAddress || 'unknown',
            userAgent: context.userAgent || 'unknown',
            requestId: context.requestId,
            timestamp: new Date(),
            severity: isFailure ? 'MEDIUM' : 'LOW'
        });
    }

    /**
     * Log role validation events
     */
    async logRoleValidation(
        context: AuthenticationLogContext,
        requiredRole: string,
        currentRole: string,
        result: 'SUCCESS' | 'FAILURE'
    ): Promise<void> {
        const isFailure = result === 'FAILURE';
        const logMethod = isFailure ?
            this.securityAuditor.logSecurityViolation.bind(this.securityAuditor) :
            this.securityAuditor.logAccess.bind(this.securityAuditor);

        await logMethod({
            id: `role_validation_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            userId: context.userId!,
            action: 'ROLE_VALIDATION',
            resource: 'user_role',
            resourceId: context.userId,
            gymId: context.gymId,
            result: isFailure ? 'DENIED' : 'ALLOWED',
            reason: `Role validation - Required: ${requiredRole}, Current: ${currentRole}`,
            ipAddress: context.ipAddress || 'unknown',
            userAgent: context.userAgent || 'unknown',
            requestId: context.requestId,
            timestamp: new Date(),
            severity: isFailure ? 'HIGH' : 'LOW'
        });
    }

    /**
     * Get severity level for authentication attempts
     */
    private getAttemptSeverity(procedureType: string): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
        switch (procedureType) {
            case 'SECURE_SUPERADMIN':
                return 'HIGH';
            case 'SUPERADMIN':
                return 'MEDIUM';
            case 'ADMIN':
            case 'GYM_ADMIN':
                return 'MEDIUM';
            default:
                return 'LOW';
        }
    }

    /**
     * Get severity level for authentication failures
     */
    private getFailureSeverity(
        procedureType: string,
        failureType: string
    ): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
        if (procedureType === 'SECURE_SUPERADMIN') {
            return 'CRITICAL';
        }

        if (procedureType === 'SUPERADMIN') {
            return 'HIGH';
        }

        switch (failureType) {
            case 'INSUFFICIENT_ROLE':
            case 'PERMISSION_DENIED':
                return 'HIGH';
            case 'NO_USER':
            case 'INVALID_SESSION':
                return 'MEDIUM';
            default:
                return 'MEDIUM';
        }
    }

    /**
     * Get resource type based on procedure type
     */
    private getResourceType(procedureType: string): string {
        switch (procedureType) {
            case 'SUPERADMIN':
                return 'superadmin_endpoint';
            case 'SECURE_SUPERADMIN':
                return 'secure_superadmin_endpoint';
            case 'ADMIN':
                return 'admin_endpoint';
            case 'GYM_ADMIN':
                return 'gym_admin_endpoint';
            case 'GYM_MEMBER':
                return 'gym_member_endpoint';
            case 'GYM_STAFF':
                return 'gym_staff_endpoint';
            default:
                return 'api_endpoint';
        }
    }

    /**
     * Create detailed attempt reason
     */
    private createAttemptReason(context: AuthenticationLogContext, procedureType: string): string {
        const parts = [
            `${procedureType} authentication attempt for endpoint: ${context.path}`
        ];

        if (context.gymId) {
            parts.push(`(gym: ${context.gymId})`);
        }

        if (context.sessionId) {
            parts.push(`(session: ${context.sessionId})`);
        }

        return parts.join(' ');
    }

    /**
     * Create detailed success reason
     */
    private createSuccessReason(
        context: AuthenticationLogContext,
        procedureType: string,
        duration: number,
        additionalInfo?: string
    ): string {
        const parts = [
            `${procedureType} authentication successful for endpoint: ${context.path}`
        ];

        if (duration > 0) {
            parts.push(`(${duration}ms)`);
        }

        if (context.gymId) {
            parts.push(`(gym: ${context.gymId})`);
        }

        if (context.userRole) {
            parts.push(`- Role: ${context.userRole}`);
        }

        if (additionalInfo) {
            parts.push(`- ${additionalInfo}`);
        }

        return parts.join(' ');
    }

    /**
     * Create detailed failure reason
     */
    private createFailureReason(
        context: AuthenticationLogContext,
        procedureType: string,
        failureReason: string,
        failureType: string
    ): string {
        const parts = [failureReason];

        // Add context information
        const contextInfo = [];

        if (context.userRole) {
            contextInfo.push(`Current Role: ${context.userRole}`);
        }

        if (context.gymId) {
            contextInfo.push(`Gym: ${context.gymId}`);
        }

        if (context.sessionId) {
            contextInfo.push(`Session: ${context.sessionId}`);
        }

        contextInfo.push(`Failure Type: ${failureType}`);
        contextInfo.push(`Procedure: ${procedureType}`);

        if (contextInfo.length > 0) {
            parts.push(`[${contextInfo.join(', ')}]`);
        }

        return parts.join(' ');
    }

    /**
     * Extract authentication context from tRPC context and input
     */
    static extractContext(ctx: Context, rawInput?: any, path?: string, startTime?: number): AuthenticationLogContext {
        let gymId: string | undefined;
        let resourceId: string | undefined;

        if (typeof rawInput === 'object' && rawInput !== null) {
            const input = rawInput as Record<string, any>;
            gymId = input.gymId || input.id || input.gym?.id;
            resourceId = input.resourceId || input.id;
        }

        return {
            userId: ctx.user?.id,
            clerkId: ctx.auth.userId || undefined,
            requestId: ctx.requestId,
            path,
            gymId,
            resourceId,
            userRole: ctx.user?.platformRoles,
            sessionId: ctx.auth.sessionId || undefined,
            startTime
        };
    }
}

// Import security auditor
import { securityAuditor } from "../services/security";

// Export singleton instance
export const authenticationLogger = new AuthenticationLogger(
    securityAuditor
);