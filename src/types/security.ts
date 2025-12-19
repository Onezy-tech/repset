/**
 * Security-related type definitions
 */

import { GymRole, PlatformRole } from './database';

/**
 * Security error codes for standardized error handling
 */
export enum SecurityErrorCode {
    AUTHENTICATION_REQUIRED = 'AUTHENTICATION_REQUIRED',
    INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
    INVALID_ROLE = 'INVALID_ROLE',
    GYM_ACCESS_DENIED = 'GYM_ACCESS_DENIED',
    RESOURCE_ACCESS_DENIED = 'RESOURCE_ACCESS_DENIED',
    ROLE_EXPIRED = 'ROLE_EXPIRED',
    ACCOUNT_SUSPENDED = 'ACCOUNT_SUSPENDED'
}

/**
 * Security context for permission validation
 */
export interface SecurityContext {
    userId: string;
    action: string;
    resource: string;
    resourceId?: string;
    gymId?: string;
    requestId?: string;
}

/**
 * Database security context with all required properties
 */
export interface DatabaseSecurityContext {
    userId: string;
    action: string;
    resource: string;
    resourceId?: string;
    gymId?: string;
    requestId?: string;
}

/**
 * Security audit event for logging
 */
export interface SecurityAuditEvent {
    userId: string;
    action: string;
    resource: string;
    resourceId?: string;
    gymId?: string;
    result: 'ALLOWED' | 'DENIED';
    timestamp: Date;
    error?: string;
}

/**
 * Enhanced security audit event with additional metadata
 */
export interface EnhancedSecurityAuditEvent extends SecurityAuditEvent {
    id?: string;
    ipAddress?: string;
    userAgent?: string;
    severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    metadata?: Record<string, any>;
}

/**
 * Permission definition
 */
export interface Permission {
    id: string;
    name: string;
    resource: string;
    action: string;
    scope: 'PLATFORM' | 'GYM' | 'RESOURCE';
}

/**
 * Permission context for validation
 */
export interface PermissionContext {
    userId: string;
    platformRole?: PlatformRole;
    gymId?: string;
    gymRole?: GymRole;
    resourceId?: string;
    action: string;
    resource: string;
}

/**
 * Validation result
 */
export interface ValidationResult {
    allowed: boolean;
    reason?: string;
    requiredRole?: string;
    requiredPermissions?: string[];
}
