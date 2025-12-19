import { GymRole, PlatformRole } from "../../types/types";

/**
 * Core permission definition
 */
export interface Permission {
    id: string;
    name: string;
    resource: string;
    action: string;
    scope: 'PLATFORM' | 'GYM' | 'RESOURCE';
}

/**
 * Context information for permission validation
 */
export interface PermissionContext {
    userId: string;
    platformRole: PlatformRole;
    gymId?: string;
    gymRole?: GymRole;
    resourceId?: string;
    action: string;
    resource: string;
}

/**
 * Result of permission validation
 */
export interface ValidationResult {
    allowed: boolean;
    reason?: string;
    requiredRole?: string;
    requiredPermissions?: string[];
}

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
 * Structured security error information
 */
export interface SecurityError {
    code: SecurityErrorCode;
    message: string;
    requiredRole?: string;
    requiredPermissions?: string[];
    currentRole?: string;
    currentPermissions?: string[];
    gymId?: string;
    resourceId?: string;
}

/**
 * Standardized security error response format
 */
export interface SecurityErrorResponse {
    error: {
        code: SecurityErrorCode;
        message: string;
        details: {
            requiredRole?: string;
            requiredPermissions?: string[];
            currentRole?: string;
            currentPermissions?: string[];
            gymContext?: string;
            resourceContext?: string;
        };
        timestamp: string;
        requestId: string;
    };
}

/**
 * Core permission service interface
 */
export interface PermissionService {
    // Platform-level permissions
    hasPlatformPermission(userId: string, permission: string): Promise<boolean>;

    // Gym-level permissions
    hasGymPermission(userId: string, gymId: string, permission: string): Promise<boolean>;

    // Resource-level permissions
    hasResourcePermission(userId: string, resourceType: string, resourceId: string, action: string): Promise<boolean>;

    // Role validation
    validatePlatformRole(userId: string, requiredRole: PlatformRole): Promise<boolean>;
    validateGymRole(userId: string, gymId: string, requiredRole: GymRole): Promise<boolean>;

    // Permission composition
    getUserPermissions(userId: string, gymId?: string): Promise<Permission[]>;

    // Role hierarchy
    getRoleHierarchy(role: PlatformRole | GymRole): Promise<(PlatformRole | GymRole)[]>;
}

/**
 * Security audit event for logging
 */
export interface SecurityAuditEvent {
    id?: string;
    userId: string;
    action: string;
    resource: string;
    resourceId?: string;
    gymId?: string;
    result: 'ALLOWED' | 'DENIED';
    reason?: string;
    ipAddress: string;
    userAgent: string;
    requestId?: string;
    timestamp: Date;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    metadata?: Record<string, any>;
}

/**
 * Security auditor interface for logging security events
 */
export interface SecurityAuditor {
    logAccess(event: SecurityAuditEvent): Promise<void>;
    logSecurityViolation(event: SecurityAuditEvent): Promise<void>;
    getSecurityEvents(filters: SecurityEventFilters): Promise<SecurityAuditEvent[]>;
}

/**
 * Filters for querying security events
 */
export interface SecurityEventFilters {
    userId?: string;
    gymId?: string;
    resource?: string;
    result?: 'ALLOWED' | 'DENIED';
    severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
}

/**
 * Enhanced user role with permissions and metadata
 */
export interface EnhancedUserRole {
    id: string;
    userId: string;
    gymId: string;
    role: GymRole;
    permissions: string[]; // Additional specific permissions
    grantedBy: string; // Admin who granted this role
    grantedAt: Date;
    expiresAt?: Date; // Optional role expiration
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Permission definition for system permissions
 */
export interface PermissionDefinition {
    id: string;
    name: string;
    description: string;
    resource: string;
    action: string;
    scope: 'PLATFORM' | 'GYM' | 'RESOURCE';
    isSystemPermission: boolean; // Cannot be modified
    createdAt: Date;
}

/**
 * Role-Permission mapping for role-based access control
 */
export interface RolePermissionMapping {
    id: string;
    roleType: string; // PlatformRole or GymRole
    roleName: string;
    permissionId: string;
    isInherited: boolean; // Inherited from parent role
    createdAt: Date;
}
