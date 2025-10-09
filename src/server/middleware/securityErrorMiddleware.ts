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
                    // Enhance the error to ensure JSON response format
                    throw this.enhanceAuthenticationError(error, ctx);
                }

                // Handle authentication-related errors that might not be properly formatted
                if (this.isAuthenticationError(error)) {
                    const enhancedError = this.createAuthenticationTRPCError(error, ctx);
                    await this.handleTRPCSecurityError(enhancedError, ctx);
                    throw enhancedError;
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

            // Only log to SecurityAuditLog if user exists in database
            if (ctx.user?.id) {
                await this.securityAuditor.logSecurityViolation({
                    id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                    userId: ctx.user.id,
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
            } else {
                // Log to console if user doesn't exist in database
                process.env.NODE_ENV === "development" && console.error('Security violation (no user in DB):', {
                    clerkUserId: ctx.auth.userId,
                    action: 'ACCESS_DENIED',
                    resource: error.resourceId || 'unknown',
                    reason: error.message,
                    timestamp: new Date().toISOString()
                });
            }
        } catch (auditError) {
            // Don't let audit logging failures prevent the security error from being thrown
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to log security violation:', auditError);
        }
    }

    /**
     * Handle TRPCError instances that have security implications
     */
    private async handleTRPCSecurityError(error: TRPCError, ctx: Context): Promise<void> {
        try {
            const severity = this.getTRPCErrorSeverity(error.code);
            const isAuthenticationError = error.code === 'UNAUTHORIZED';
            const isAuthorizationError = error.code === 'FORBIDDEN';

            // Only log to SecurityAuditLog if user exists in database
            if (ctx.user?.id) {
                const auditEvent = {
                    id: `trpc_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                    userId: ctx.user.id,
                    action: isAuthenticationError ? 'AUTHENTICATION_FAILED' :
                        isAuthorizationError ? 'AUTHORIZATION_FAILED' : 'ACCESS_DENIED',
                    resource: 'api_endpoint',
                    result: 'DENIED' as const,
                    reason: this.createDetailedErrorReason(error, ctx),
                    ipAddress: this.getClientIP(ctx),
                    userAgent: this.getUserAgent(ctx),
                    requestId: ctx.requestId,
                    timestamp: new Date(),
                    severity,
                };

                await this.securityAuditor.logSecurityViolation(auditEvent);
            } else {
                // Log to console if user doesn't exist in database
                process.env.NODE_ENV === "development" && console.error('TRPC security violation (no user in DB):', {
                    clerkUserId: ctx.auth.userId,
                    action: isAuthenticationError ? 'AUTHENTICATION_FAILED' :
                        isAuthorizationError ? 'AUTHORIZATION_FAILED' : 'ACCESS_DENIED',
                    reason: this.createDetailedErrorReason(error, ctx),
                    timestamp: new Date().toISOString()
                });
            }

            // For authentication failures, also log session details if available
            if (isAuthenticationError && ctx.auth.sessionId) {
                await this.securityAuditor.logSecurityViolation({
                    id: `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                    userId: ctx.auth.userId || 'anonymous',
                    action: 'SESSION_AUTHENTICATION_FAILED',
                    resource: 'session',
                    resourceId: ctx.auth.sessionId,
                    result: 'DENIED',
                    reason: `Session authentication failed: ${error.message}`,
                    ipAddress: this.getClientIP(ctx),
                    userAgent: this.getUserAgent(ctx),
                    requestId: ctx.requestId,
                    timestamp: new Date(),
                    severity: 'MEDIUM',
                });
            }

            // For authorization failures with user context, log role information
            if (isAuthorizationError && ctx.user) {
                await this.securityAuditor.logSecurityViolation({
                    id: `role_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
                    userId: ctx.user.id,
                    action: 'ROLE_AUTHORIZATION_FAILED',
                    resource: 'user_role',
                    resourceId: ctx.user.id,
                    result: 'DENIED',
                    reason: `Role authorization failed - Current role: ${ctx.user.platformRoles}, Error: ${error.message}`,
                    ipAddress: this.getClientIP(ctx),
                    userAgent: this.getUserAgent(ctx),
                    requestId: ctx.requestId,
                    timestamp: new Date(),
                    severity: 'HIGH',
                });
            }
        } catch (auditError) {
            // Don't let audit logging failures prevent the error from being thrown
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to log TRPC security violation:', auditError);
        }
    }

    /**
     * Check if a TRPCError has security implications
     */
    private isSecurityRelatedTRPCError(error: TRPCError): boolean {
        return error.code === 'UNAUTHORIZED' || error.code === 'FORBIDDEN';
    }

    /**
     * Check if an error is authentication-related (including non-TRPCError instances)
     */
    private isAuthenticationError(error: any): boolean {
        if (error instanceof TRPCError) {
            return this.isSecurityRelatedTRPCError(error);
        }

        // Check for common authentication error patterns
        const message = error?.message?.toLowerCase() || '';
        const name = error?.name?.toLowerCase() || '';

        return (
            message.includes('unauthorized') ||
            message.includes('forbidden') ||
            message.includes('authentication') ||
            message.includes('permission') ||
            message.includes('access denied') ||
            name.includes('auth') ||
            error?.status === 401 ||
            error?.status === 403 ||
            error?.statusCode === 401 ||
            error?.statusCode === 403
        );
    }

    /**
     * Create a properly formatted TRPCError for authentication failures
     */
    private createAuthenticationTRPCError(error: any, ctx: Context): TRPCError {
        const message = error?.message || 'Authentication failed';
        const isUnauthorized =
            message.toLowerCase().includes('unauthorized') ||
            message.toLowerCase().includes('authentication') ||
            error?.status === 401 ||
            error?.statusCode === 401;

        return new TRPCError({
            code: isUnauthorized ? 'UNAUTHORIZED' : 'FORBIDDEN',
            message,
            cause: error,
        });
    }

    /**
     * Enhance authentication errors to ensure proper JSON formatting
     */
    private enhanceAuthenticationError(error: TRPCError, ctx: Context): TRPCError {
        // Ensure the error has proper structure for JSON serialization
        return new TRPCError({
            code: error.code,
            message: error.message,
            cause: error.cause,
        });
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

    /**
     * Create detailed error reason for audit logging
     */
    private createDetailedErrorReason(error: TRPCError, ctx: Context): string {
        const baseReason = error.message;
        const contextInfo = [];

        // Add user context if available
        if (ctx.user) {
            contextInfo.push(`User: ${ctx.user.id}`);
            contextInfo.push(`Role: ${ctx.user.platformRoles}`);
        } else if (ctx.auth.userId) {
            contextInfo.push(`ClerkId: ${ctx.auth.userId}`);
            contextInfo.push(`UserProfile: Not Found`);
        } else {
            contextInfo.push(`Authentication: None`);
        }

        // Add session context if available
        if (ctx.auth.sessionId) {
            contextInfo.push(`Session: ${ctx.auth.sessionId}`);
        }

        // Add request context
        if (ctx.requestId) {
            contextInfo.push(`Request: ${ctx.requestId}`);
        }

        // Add error code context
        contextInfo.push(`ErrorCode: ${error.code}`);

        return `${baseReason} [${contextInfo.join(', ')}]`;
    }
}

/**
 * Enhanced error formatter that integrates with SecurityError and ensures JSON responses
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
                    httpStatus: getSecurityErrorHttpStatus(securityError),
                },
            };
        }

        // Handle authentication/authorization TRPCErrors to ensure JSON responses
        if (error.code === 'UNAUTHORIZED' || error.code === 'FORBIDDEN') {
            return {
                ...shape,
                data: {
                    ...shape.data,
                    authError: {
                        code: error.code,
                        message: error.message,
                        type: 'AUTHENTICATION_FAILURE',
                    },
                    requestId: ctx?.requestId,
                    httpStatus: error.code === 'UNAUTHORIZED' ? 401 : 403,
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
 * HTTP status code mapping for tRPC authentication errors
 */
export function getAuthErrorHttpStatus(trpcErrorCode: string): number {
    switch (trpcErrorCode) {
        case 'UNAUTHORIZED':
            return 401;
        case 'FORBIDDEN':
            return 403;
        case 'BAD_REQUEST':
            return 400;
        case 'NOT_FOUND':
            return 404;
        case 'INTERNAL_SERVER_ERROR':
            return 500;
        case 'TIMEOUT':
            return 408;
        default:
            return 500;
    }
}

/**
 * Create standardized authentication error response
 */
export function createAuthErrorResponse(
    trpcErrorCode: string,
    message: string,
    requestId?: string,
    additionalData?: Record<string, any>
): {
    error: {
        code: string;
        message: string;
        type: string;
        httpStatus: number;
        requestId?: string;
        timestamp: string;
    };
    data?: Record<string, any>;
} {
    return {
        error: {
            code: trpcErrorCode,
            message,
            type: 'AUTHENTICATION_FAILURE',
            httpStatus: getAuthErrorHttpStatus(trpcErrorCode),
            requestId,
            timestamp: new Date().toISOString(),
        },
        ...(additionalData && { data: additionalData }),
    };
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