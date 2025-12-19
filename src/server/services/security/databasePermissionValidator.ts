/**
 * Database Permission Validator Service
 * 
 * This service provides a TypeScript interface to the database-level permission
 * validation functions and audit triggers. It ensures that permission checks
 * are performed at the database level for additional security.
 */

import type {  PrismaClient  } from "@/lib/prisma/generated/client";
import { db } from "../../db";
import { setCurrentUserForRLS } from "./rowLevelSecurity";

/**
 * Type for Prisma transaction client
 */
type PrismaTransaction = Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;

/**
 * Union type for both full PrismaClient and transaction client
 */
type PrismaClientOrTransaction = PrismaClient | PrismaTransaction;

/**
 * Permission types that can be validated at the database level
 */
export type DatabasePermission =
    | 'MANAGE_PLATFORM'
    | 'VIEW_ALL_GYMS'
    | 'MANAGE_USERS'
    | 'MANAGE_GYM'
    | 'MANAGE_GYM_MEMBERS'
    | 'VIEW_GYM_DATA'
    | 'MANAGE_CLASSES'
    | 'VIEW_MEMBER_DATA'
    | 'MANAGE_STAFF'
    | 'MANAGE_PAYMENTS'
    | 'VIEW_ANALYTICS'
    | 'MANAGE_EQUIPMENT';

/**
 * Resource types for ownership validation
 */
export type ResourceType =
    | 'workout_routine'
    | 'diet_plan'
    | 'gym_subscription'
    | 'support_ticket'
    | 'gym_plan'
    | 'class'
    | 'staff_role_definition';

/**
 * Cross-gym operation types
 */
export type CrossGymOperationType =
    | 'TRANSFER_MEMBER'
    | 'VIEW_CROSS_GYM_DATA'
    | 'COPY_WORKOUT_ROUTINE';

/**
 * Database Permission Validator Service
 */
export class DatabasePermissionValidator {
    private prismaClient: PrismaClientOrTransaction;

    constructor(prismaClient: PrismaClientOrTransaction = db) {
        this.prismaClient = prismaClient;
    }

    /**
     * Validates a specific permission for a user using database-level validation
     */
    async validateUserPermission(
        userId: string,
        permission: DatabasePermission,
        resourceType?: string,
        resourceId?: string,
        gymId?: string
    ): Promise<boolean> {
        try {
            // Set user context for audit logging
            await setCurrentUserForRLS(userId, this.prismaClient);

            const result = await this.prismaClient.$queryRaw<Array<{ validate_user_permission: boolean }>>`
        SELECT validate_user_permission(
          ${userId}, 
          ${permission}, 
          ${resourceType || null}, 
          ${resourceId || null}, 
          ${gymId || null}
        ) as validate_user_permission
      `;

            return result[0]?.validate_user_permission ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Database permission validation failed:', error);

            // Log the failure for audit purposes
            await this.auditPermissionFailure(
                userId,
                `VALIDATE_${permission}`,
                resourceType || 'unknown',
                resourceId,
                gymId,
                `Database validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
            );

            return false;
        }
    }

    /**
     * Validates resource ownership using database-level validation
     */
    async validateResourceOwnership(
        userId: string,
        resourceType: ResourceType,
        resourceId: string
    ): Promise<boolean> {
        try {
            await setCurrentUserForRLS(userId, this.prismaClient);

            const result = await this.prismaClient.$queryRaw<Array<{ validate_resource_ownership: boolean }>>`
        SELECT validate_resource_ownership(
          ${userId}, 
          ${resourceType}, 
          ${resourceId}
        ) as validate_resource_ownership
      `;

            return result[0]?.validate_resource_ownership ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Resource ownership validation failed:', error);

            await this.auditPermissionFailure(
                userId,
                'VALIDATE_RESOURCE_OWNERSHIP',
                resourceType,
                resourceId,
                undefined,
                `Ownership validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
            );

            return false;
        }
    }

    /**
     * Gets all effective permissions for a user in a specific gym
     */
    async getUserGymPermissions(
        userId: string,
        gymId: string
    ): Promise<DatabasePermission[]> {
        try {
            await setCurrentUserForRLS(userId, this.prismaClient);

            const result = await this.prismaClient.$queryRaw<Array<{ get_user_gym_permissions: string[] }>>`
        SELECT get_user_gym_permissions(${userId}, ${gymId}) as get_user_gym_permissions
      `;

            return (result[0]?.get_user_gym_permissions ?? []) as DatabasePermission[];
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get user gym permissions:', error);
            return [];
        }
    }

    /**
     * Validates cross-gym operations using database-level validation
     */
    async validateCrossGymOperation(
        userId: string,
        sourceGymId: string,
        targetGymId: string,
        operationType: CrossGymOperationType
    ): Promise<boolean> {
        try {
            await setCurrentUserForRLS(userId, this.prismaClient);

            const result = await this.prismaClient.$queryRaw<Array<{ validate_cross_gym_operation: boolean }>>`
        SELECT validate_cross_gym_operation(
          ${userId}, 
          ${sourceGymId}, 
          ${targetGymId}, 
          ${operationType}
        ) as validate_cross_gym_operation
      `;

            return result[0]?.validate_cross_gym_operation ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Cross-gym operation validation failed:', error);

            await this.auditPermissionFailure(
                userId,
                `CROSS_GYM_${operationType}`,
                'cross_gym_operation',
                `${sourceGymId}->${targetGymId}`,
                sourceGymId,
                `Cross-gym validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
            );

            return false;
        }
    }

    /**
     * Validates bulk operations using database-level validation
     */
    async validateBulkOperation(
        userId: string,
        operationType: string,
        resourceIds: string[],
        gymId?: string
    ): Promise<boolean> {
        try {
            await setCurrentUserForRLS(userId, this.prismaClient);

            const result = await this.prismaClient.$queryRaw<Array<{ validate_bulk_operation: boolean }>>`
        SELECT validate_bulk_operation(
          ${userId}, 
          ${operationType}, 
          ${resourceIds}::text[], 
          ${gymId || null}
        ) as validate_bulk_operation
      `;

            return result[0]?.validate_bulk_operation ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Bulk operation validation failed:', error);

            await this.auditPermissionFailure(
                userId,
                `BULK_${operationType}`,
                'bulk_operation',
                resourceIds.join(','),
                gymId,
                `Bulk validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
            );

            return false;
        }
    }

    /**
     * Validates gym data isolation using database-level validation
     */
    async validateGymDataIsolation(
        userId: string,
        gymId: string,
        resourceType: ResourceType,
        resourceId: string
    ): Promise<boolean> {
        try {
            await setCurrentUserForRLS(userId, this.prismaClient);

            const result = await this.prismaClient.$queryRaw<Array<{ validate_gym_data_isolation: boolean }>>`
        SELECT validate_gym_data_isolation(
          ${userId}, 
          ${gymId}, 
          ${resourceType}, 
          ${resourceId}
        ) as validate_gym_data_isolation
      `;

            return result[0]?.validate_gym_data_isolation ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Gym data isolation validation failed:', error);

            await this.auditPermissionFailure(
                userId,
                'VALIDATE_GYM_ISOLATION',
                resourceType,
                resourceId,
                gymId,
                `Isolation validation error: ${error instanceof Error ? error.message : 'Unknown error'}`
            );

            return false;
        }
    }

    /**
     * Sets additional context for audit logging (IP address, user agent)
     */
    async setAuditContext(
        ipAddress?: string,
        userAgent?: string
    ): Promise<void> {
        try {
            if (ipAddress) {
                await this.prismaClient.$executeRaw`SELECT set_config('app.client_ip', ${ipAddress}, true)`;
            }
            if (userAgent) {
                await this.prismaClient.$executeRaw`SELECT set_config('app.user_agent', ${userAgent}, true)`;
            }
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to set audit context:', error);
            // Don't throw here as this is supplementary information
        }
    }

    /**
     * Manually logs a permission failure for audit purposes
     */
    async auditPermissionFailure(
        userId: string,
        actionAttempted: string,
        resourceType: string,
        resourceId?: string,
        gymId?: string,
        failureReason?: string
    ): Promise<void> {
        try {
            await this.prismaClient.$queryRaw`
        SELECT audit_permission_failure(
          ${userId}, 
          ${actionAttempted}, 
          ${resourceType}, 
          ${resourceId || null}, 
          ${gymId || null}, 
          ${failureReason || null}
        )
      `;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to audit permission failure:', error);
            // Don't throw here as this is audit logging
        }
    }

    /**
     * Checks if a user has any role in a gym (convenience method)
     */
    async hasGymAccess(userId: string, gymId: string): Promise<boolean> {
        try {
            const result = await this.prismaClient.$queryRaw<Array<{ user_has_gym_access: boolean }>>`
        SELECT user_has_gym_access(${userId}, ${gymId}) as user_has_gym_access
      `;

            return result[0]?.user_has_gym_access ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to check gym access:', error);
            return false;
        }
    }

    /**
     * Checks if a user has a specific role in a gym (convenience method)
     */
    async hasGymRole(
        userId: string,
        gymId: string,
        requiredRole: 'MEMBER' | 'STAFF' | 'ADMIN'
    ): Promise<boolean> {
        try {
            const result = await this.prismaClient.$queryRaw<Array<{ user_has_gym_role: boolean }>>`
        SELECT user_has_gym_role(${userId}, ${gymId}, ${requiredRole}) as user_has_gym_role
      `;

            return result[0]?.user_has_gym_role ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to check gym role:', error);
            return false;
        }
    }

    /**
     * Checks if a user is a platform admin (convenience method)
     */
    async isPlatformAdmin(userId: string): Promise<boolean> {
        try {
            const result = await this.prismaClient.$queryRaw<Array<{ user_is_platform_admin: boolean }>>`
        SELECT user_is_platform_admin(${userId}) as user_is_platform_admin
      `;

            return result[0]?.user_is_platform_admin ?? false;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to check platform admin status:', error);
            return false;
        }
    }
}

/**
 * Default instance of the database permission validator
 */
export const databasePermissionValidator = new DatabasePermissionValidator();

/**
 * Creates a new database permission validator instance
 */
export function createDatabasePermissionValidator(
    prismaClient?: PrismaClient
): DatabasePermissionValidator {
    return new DatabasePermissionValidator(prismaClient);
}
