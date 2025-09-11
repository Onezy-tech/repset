import { TRPCError } from "@trpc/server";
import { SecurityAuditor } from "../services/security/securityAuditor";
import { SecurityError, isSecurityError } from "../services/security/securityError";
import { Context } from "../trpc";
import { SecurityErrorCode } from "../types/permission";

/**
 * Security error middleware for tRPC that catches and formats security errors
 * Provides proper HTTP status code mapping and security event logging
 */
export class SecurityErrorMiddleware {
    private securityAuditor: SecurityAuditor;

    constructor(securityAuditor: SecurityAuditor) {
        this.securityAuditor = securityAuditor;
    }

    /**
     * Create tRPC middleware that handles security errors
     */
    createMiddleware() {
        return async ({ next, ctx }: { next: () => Promise<any>; ctx: Context }) => {
            try {
                return await next();
            } catch (error) {
                // Check if this is a SecurityError
                if (isSecurityError(error)) {
                    await this.handleSecurityError(error, ctx);
                    throw error.toTRPCError();
                }

                // Check if this is already a TRPCError with security implications
                if (error instanceof TRPCError && this.isSecurityRelatedTRPCError(error)) {
                    await this.handleTRPCSecurityError(error, ctx);
                }

                // Re-throw the original error if it's not security-related
                throw error;
            }
        };
    }

    /**
     * Handle SecurityError instances by logging security events
     */
    private async handleSecurityError(error: SecurityError, ctx: Context): Promise<void> {
        try {
            const severity = this.getSecurityEventSeverity(error.code);

            await this.securityAuditor.logSecurityViolation({
                id: `sec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                userId: ctx.auth.userId || 'anonymous',
                action: 'ACCESS_DENIED',
                resource: error.resourceId || 'unknown',
                resourceId: error.resourceId,
                gymId: error.gymId,
                result: 'DENIED',
                reason: error.message,
                ipAddress: this.getClientIP(ctx),
                userAgent: this.getUserAgent(ctx),
                timestamp: new Date(),
                severity,
            });
        } catch (auditError) {
            // Don't let audit logging failures prevent the security error from being thrown
            console.error('Failed to log security violation:', auditError);
        }
    }

    /**
     * Handle TRPCError instances that have security implications
     */
    private async handleTRPCSecurityError(error: TRPCError, ctx: Context): Promise<void> {
        try {
            const severity = this.getTRPCErrorSeverity(error.code);

            await this.securityAuditor.logSecurityViolation({
                id: `trpc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                userId: ctx.auth.userId || 'anonymous',
                action: 'ACCESS_DENIED',
                resource: 'api_endpoint',
                result: 'DENIED',
                reason: error.message,
                ipAddress: this.getClientIP(ctx),
                userAgent: this.getUserAgent(ctx),
                timestamp: new Date(),
                severity,
            });
        } catch (auditError) {
            // Don't let audit logging failures prevent the error from being thrown
            console.error('Failed to log TRPC security violation:', auditError);
        }
    }

    /**
     * Check if a TRPCError has security implications
     */
    private isSecurityRelatedTRPCError(error: TRPCError): boolean {
        return error.code === 'UNAUTHORIZED' || error.code === 'FORBIDDEN';
    }

    /**
     * Get security event severity based on SecurityErrorCode
     */
    private getSecurityEventSeverity(code: SecurityErrorCode): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
        switch (code) {
            case SecurityErrorCode.AUTHENTICATION_REQUIRED:
                return 'MEDIUM';
            case SecurityErrorCode.INSUFFICIENT_PERMISSIONS:
            case SecurityErrorCode.INVALID_ROLE:
                return 'MEDIUM';
            case SecurityErrorCode.GYM_ACCESS_DENIED:
            case SecurityErrorCode.RESOURCE_ACCESS_DENIED:
                return 'HIGH';
            case SecurityErrorCode.ROLE_EXPIRED:
                return 'MEDIUM';
            case SecurityErrorCode.ACCOUNT_SUSPENDED:
                return 'CRITICAL';
            default:
                return 'MEDIUM';
        }
    }

    /**
     * Get security event severity based on TRPCError code
     */
    private getTRPCErrorSeverity(code: string): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
        switch (code) {
            case 'UNAUTHORIZED':
                return 'MEDIUM';
            case 'FORBIDDEN':
                return 'HIGH';
            default:
                return 'LOW';
        }
    }

    /**
     * Extract client IP address from context
     * Note: This is a simplified implementation. In production, you might need
     * to handle proxy headers like X-Forwarded-For, X-Real-IP, etc.
     */
    private getClientIP(ctx: Context): string {
        // In a real implementation, you would extract this from the request headers
        // For now, return a placeholder since the context doesn't include request info
        return 'unknown';
    }

    /**
     * Extract user agent from context
     */
    private getUserAgent(ctx: Context): string {
        // In a real implementation, you would extract this from the request headers
        // For now, return a placeholder since the context doesn't include request info
        return 'unknown';
    }
}

/**
 * Enhanced error formatter that integrates with SecurityError
 */
export function createSecurityAwareErrorFormatter(securityAuditor: SecurityAuditor) {
    return ({ shape, error, ctx }: {
        shape: any;
        error: TRPCError;
        ctx?: Context
    }) => {
        // Handle SecurityError instances
        if (error.cause && isSecurityError(error.cause)) {
            const securityError = error.cause as SecurityError;

            // Log security violation if we have context
            if (ctx) {
                const middleware = new SecurityErrorMiddleware(securityAuditor);
                // Note: We can't await here since this is a synchronous formatter
                // The logging will be handled by the middleware instead
            }

            return {
                ...shape,
                data: {
                    ...shape.data,
                    securityError: {
                        code: securityError.code,
                        message: securityError.message,
                        requiredRole: securityError.requiredRole,
                        requiredPermissions: securityError.requiredPermissions,
                        currentRole: securityError.currentRole,
                        currentPermissions: securityError.currentPermissions,
                        gymContext: securityError.gymId,
                        resourceContext: securityError.resourceId,
                    },
                    requestId: ctx?.requestId,
                },
            };
        }

        // Return original shape for non-security errors
        return shape;
    };
}

/**
 * HTTP status code mapping for security errors
 */
export function getSecurityErrorHttpStatus(error: SecurityError): number {
    switch (error.code) {
        case SecurityErrorCode.AUTHENTICATION_REQUIRED:
            return 401;
        case SecurityErrorCode.INSUFFICIENT_PERMISSIONS:
        case SecurityErrorCode.INVALID_ROLE:
        case SecurityErrorCode.GYM_ACCESS_DENIED:
        case SecurityErrorCode.RESOURCE_ACCESS_DENIED:
        case SecurityErrorCode.ROLE_EXPIRED:
        case SecurityErrorCode.ACCOUNT_SUSPENDED:
            return 403;
        default:
            return 500;
    }
}

/**
 * Create a security-aware middleware factory
 */
export function createSecurityMiddlewareFactory(securityAuditor: SecurityAuditor) {
    const securityErrorMiddleware = new SecurityErrorMiddleware(securityAuditor);

    return {
        /**
         * Create middleware that handles security errors and logs violations
         */
        securityErrorHandler: securityErrorMiddleware.createMiddleware(),

        /**
         * Create middleware that wraps any procedure with security error handling
         */
        withSecurityErrorHandling: (procedure: any) => {
            return procedure.use(securityErrorMiddleware.createMiddleware());
        },
    };
}