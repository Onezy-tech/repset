import { TRPCError } from "@trpc/server";
import { SecurityError as ISecurityError, SecurityErrorCode, SecurityErrorResponse } from "../../types/permission";

/**
 * SecurityError class for standardized security error handling
 */
export class SecurityError extends Error implements ISecurityError {
    public readonly code: SecurityErrorCode;
    public readonly requiredRole?: string;
    public readonly requiredPermissions?: string[];
    public readonly currentRole?: string;
    public readonly currentPermissions?: string[];
    public readonly gymId?: string;
    public readonly resourceId?: string;

    constructor(
        code: SecurityErrorCode,
        message: string,
        options?: {
            requiredRole?: string;
            requiredPermissions?: string[];
            currentRole?: string;
            currentPermissions?: string[];
            gymId?: string;
            resourceId?: string;
        }
    ) {
        super(message);
        this.name = 'SecurityError';
        this.code = code;
        this.requiredRole = options?.requiredRole;
        this.requiredPermissions = options?.requiredPermissions;
        this.currentRole = options?.currentRole;
        this.currentPermissions = options?.currentPermissions;
        this.gymId = options?.gymId;
        this.resourceId = options?.resourceId;

        // Maintain proper stack trace for where our error was thrown (only available on V8)
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, SecurityError);
        }
    }

    /**
     * Convert SecurityError to standardized response format
     */
    toResponse(requestId: string): SecurityErrorResponse {
        return {
            error: {
                code: this.code,
                message: this.message,
                details: {
                    requiredRole: this.requiredRole,
                    requiredPermissions: this.requiredPermissions,
                    currentRole: this.currentRole,
                    currentPermissions: this.currentPermissions,
                    gymContext: this.gymId,
                    resourceContext: this.resourceId,
                },
                timestamp: new Date().toISOString(),
                requestId,
            },
        };
    }

    /**
     * Convert SecurityError to tRPC error with proper HTTP status code
     */
    toTRPCError(): TRPCError {
        const httpStatusCode = getHttpStatusCode(this.code);

        return new TRPCError({
            code: getTRPCErrorCode(this.code),
            message: this.message,
            cause: this,
        });
    }
}

/**
 * Error mapping utilities for different security violation types
 */
export class SecurityErrorMapper {
    /**
     * Create authentication required error
     */
    static authenticationRequired(message = "Authentication is required to access this resource"): SecurityError {
        return new SecurityError(SecurityErrorCode.AUTHENTICATION_REQUIRED, message);
    }

    /**
     * Create insufficient permissions error
     */
    static insufficientPermissions(
        message = "Insufficient permissions to perform this action",
        options?: {
            requiredRole?: string;
            requiredPermissions?: string[];
            currentRole?: string;
            currentPermissions?: string[];
        }
    ): SecurityError {
        return new SecurityError(SecurityErrorCode.INSUFFICIENT_PERMISSIONS, message, options);
    }

    /**
     * Create invalid role error
     */
    static invalidRole(
        message = "Invalid role for this operation",
        options?: {
            requiredRole?: string;
            currentRole?: string;
        }
    ): SecurityError {
        return new SecurityError(SecurityErrorCode.INVALID_ROLE, message, options);
    }

    /**
     * Create gym access denied error
     */
    static gymAccessDenied(
        gymId: string,
        message = "Access denied to gym resources",
        options?: {
            requiredRole?: string;
            currentRole?: string;
        }
    ): SecurityError {
        return new SecurityError(SecurityErrorCode.GYM_ACCESS_DENIED, message, {
            ...options,
            gymId,
        });
    }

    /**
     * Create resource access denied error
     */
    static resourceAccessDenied(
        resourceId: string,
        message = "Access denied to resource",
        options?: {
            requiredPermissions?: string[];
            currentPermissions?: string[];
            gymId?: string;
        }
    ): SecurityError {
        return new SecurityError(SecurityErrorCode.RESOURCE_ACCESS_DENIED, message, {
            ...options,
            resourceId,
        });
    }

    /**
     * Create role expired error
     */
    static roleExpired(
        message = "User role has expired",
        options?: {
            gymId?: string;
            currentRole?: string;
        }
    ): SecurityError {
        return new SecurityError(SecurityErrorCode.ROLE_EXPIRED, message, options);
    }

    /**
     * Create account suspended error
     */
    static accountSuspended(
        message = "User account has been suspended",
        options?: {
            gymId?: string;
        }
    ): SecurityError {
        return new SecurityError(SecurityErrorCode.ACCOUNT_SUSPENDED, message, options);
    }

    /**
     * Create error from validation result
     */
    static fromValidationResult(
        result: { allowed: false; reason?: string; requiredRole?: string; requiredPermissions?: string[] },
        options?: {
            currentRole?: string;
            currentPermissions?: string[];
            gymId?: string;
            resourceId?: string;
        }
    ): SecurityError {
        const message = result.reason || "Access denied";

        // Determine the most appropriate error code based on the validation result
        let code = SecurityErrorCode.INSUFFICIENT_PERMISSIONS;

        if (result.requiredRole && !options?.currentRole) {
            code = SecurityErrorCode.AUTHENTICATION_REQUIRED;
        } else if (result.requiredRole && options?.currentRole) {
            code = SecurityErrorCode.INVALID_ROLE;
        } else if (options?.gymId) {
            code = SecurityErrorCode.GYM_ACCESS_DENIED;
        } else if (options?.resourceId) {
            code = SecurityErrorCode.RESOURCE_ACCESS_DENIED;
        }

        return new SecurityError(code, message, {
            requiredRole: result.requiredRole,
            requiredPermissions: result.requiredPermissions,
            currentRole: options?.currentRole,
            currentPermissions: options?.currentPermissions,
            gymId: options?.gymId,
            resourceId: options?.resourceId,
        });
    }
}

/**
 * Get HTTP status code for security error code
 */
function getHttpStatusCode(code: SecurityErrorCode): number {
    switch (code) {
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
 * Get tRPC error code for security error code
 */
function getTRPCErrorCode(code: SecurityErrorCode): "UNAUTHORIZED" | "FORBIDDEN" | "INTERNAL_SERVER_ERROR" {
    switch (code) {
        case SecurityErrorCode.AUTHENTICATION_REQUIRED:
            return "UNAUTHORIZED";
        case SecurityErrorCode.INSUFFICIENT_PERMISSIONS:
        case SecurityErrorCode.INVALID_ROLE:
        case SecurityErrorCode.GYM_ACCESS_DENIED:
        case SecurityErrorCode.RESOURCE_ACCESS_DENIED:
        case SecurityErrorCode.ROLE_EXPIRED:
        case SecurityErrorCode.ACCOUNT_SUSPENDED:
            return "FORBIDDEN";
        default:
            return "INTERNAL_SERVER_ERROR";
    }
}

/**
 * Type guard to check if an error is a SecurityError
 */
export function isSecurityError(error: unknown): error is SecurityError {
    return error instanceof SecurityError;
}

/**
 * Helper function to create standardized security error responses
 */
export function createSecurityErrorResponse(
    error: SecurityError,
    requestId: string
): SecurityErrorResponse {
    return error.toResponse(requestId);
}
