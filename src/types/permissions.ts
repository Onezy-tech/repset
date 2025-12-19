/**
 * Permission-related type definitions
 */

import { GymRole, PlatformRole } from './database';
import { Permission, SecurityAuditEvent } from './security';

// Re-export Permission from security module for convenience
export type { Permission };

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
