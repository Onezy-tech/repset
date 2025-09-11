/**
 * Database Security Integration
 * 
 * This module provides integration between application-level permission checks
 * and database-level security policies. It ensures that both layers work together
 * to provide comprehensive security coverage.
 */

import type { PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { prisma as db } from "../../../db";
import type { PermissionContext } from "../../../types/security";
import { DatabasePermissionValidator, type DatabasePermission } from "./databasePermissionValidator";
import { RLSContextManager } from "./rowLevelSecurity";
import { SecurityAuditor } from "./securityAuditor";

/**
 * Enhanced permission context that includes database-level validation
 */
export interface DatabaseSecurityContext extends PermissionContext {
    ipAddress?: string;
    userAgent?: string;
    requestId?: string;
}

/**
 * Database Security Integration Service
 * 
 * This service coordinates between application-level and database-level security
 */
export class DatabaseSecurityIntegration {
    private dbValidator: DatabasePermissionValidator;
    private rlsManager: RLSContextManager;
    private auditor: SecurityAuditor;
    private prismaClient: PrismaClient;

    constructor(prismaClient: PrismaClient = db) {
        this.prismaClient = prismaClient;
        this.dbValidator = new DatabasePermissionValidator(prismaClient);
        this.rlsManager = new RLSContextManager(prismaClient);
        this.auditor = new SecurityAuditor(prismaClient);
    }

    /**
     * Performs comprehensive permission validation using both application and database layers
     */
    async validatePermissionWithDatabase(
        context: DatabaseSecurityContext,
        requiredPermission: DatabasePermission
    ): Promise<boolean> {
        try {
            // Set audit context
            if (context.ipAddress || context.userAgent) {
                await this.dbValidator.setAuditContext(context.ipAddress, context.userAgent);
            }

            // Set RLS context
            await this.rlsManager.setUser(context.userId);

            // Validate at database level
            const hasPermission = await this.dbValidator.validateUserPermission(
                context.userId,
                requiredPermission,
                context.resource,
                context.resourceId,
                context.gymId
            );

            // Log the access attempt
            await this.auditor.logAccess({
                userId: context.userId,
                action: context.action,
                resource: context.resource,
                resourceId: context.resourceId,
                gymId: context.gymId,
                result: hasPermission ? 'ALLOWED' : 'DENIED',
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: hasPermission ? 'LOW' : 'HIGH',
                metadata: {
                    permission_checked: requiredPermission,
                    validation_layer: 'database'
                }
            });

            return hasPermission;
        } catch (error) {
            // Log the error
            await this.auditor.logSecurityViolation({
                userId: context.userId,
                action: context.action,
                resource: context.resource,
                resourceId: context.resourceId,
                gymId: context.gymId,
                result: 'DENIED',
                reason: `Database validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: 'CRITICAL',
                metadata: {
                    permission_checked: requiredPermission,
                    validation_layer: 'database',
                    error_type: 'database_validation_error'
                }
            });

            return false;
        } finally {
            // Clean up RLS context
            await this.rlsManager.clearUser();
        }
    }

    /**
     * Validates resource ownership with database-level checks
     */
    async validateResourceOwnershipWithDatabase(
        context: DatabaseSecurityContext,
        resourceType: string,
        resourceId: string
    ): Promise<boolean> {
        try {
            await this.rlsManager.setUser(context.userId);

            const isOwner = await this.dbValidator.validateResourceOwnership(
                context.userId,
                resourceType as any,
                resourceId
            );

            await this.auditor.logAccess({
                userId: context.userId,
                action: `VALIDATE_OWNERSHIP_${resourceType.toUpperCase()}`,
                resource: resourceType,
                resourceId: resourceId,
                gymId: context.gymId,
                result: isOwner ? 'ALLOWED' : 'DENIED',
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: isOwner ? 'LOW' : 'MEDIUM',
                metadata: {
                    validation_type: 'resource_ownership',
                    validation_layer: 'database'
                }
            });

            return isOwner;
        } catch (error) {
            await this.auditor.logSecurityViolation({
                userId: context.userId,
                action: `VALIDATE_OWNERSHIP_${resourceType.toUpperCase()}`,
                resource: resourceType,
                resourceId: resourceId,
                gymId: context.gymId,
                result: 'DENIED',
                reason: `Ownership validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: 'HIGH',
                metadata: {
                    validation_type: 'resource_ownership',
                    validation_layer: 'database',
                    error_type: 'ownership_validation_error'
                }
            });

            return false;
        } finally {
            await this.rlsManager.clearUser();
        }
    }

    /**
     * Executes a database operation with full security context
     */
    async executeWithSecurityContext<T>(
        context: DatabaseSecurityContext,
        operation: (prisma: PrismaClient) => Promise<T>
    ): Promise<T> {
        try {
            // Set audit context
            if (context.ipAddress || context.userAgent) {
                await this.dbValidator.setAuditContext(context.ipAddress, context.userAgent);
            }

            // Execute with RLS context
            return await this.rlsManager.executeAs(context.userId, operation);
        } catch (error) {
            // Log the error
            await this.auditor.logSecurityViolation({
                userId: context.userId,
                action: context.action,
                resource: context.resource,
                resourceId: context.resourceId,
                gymId: context.gymId,
                result: 'DENIED',
                reason: `Operation execution error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: 'HIGH',
                metadata: {
                    operation_type: 'database_operation',
                    error_type: 'execution_error'
                }
            });

            throw error;
        }
    }

    /**
     * Validates gym data isolation before allowing operations
     */
    async validateGymIsolation(
        context: DatabaseSecurityContext,
        resourceType: string,
        resourceId: string
    ): Promise<boolean> {
        if (!context.gymId) {
            return true; // No gym context, no isolation to validate
        }

        try {
            await this.rlsManager.setUser(context.userId);

            const isIsolated = await this.dbValidator.validateGymDataIsolation(
                context.userId,
                context.gymId,
                resourceType as any,
                resourceId
            );

            await this.auditor.logAccess({
                userId: context.userId,
                action: `VALIDATE_ISOLATION_${resourceType.toUpperCase()}`,
                resource: resourceType,
                resourceId: resourceId,
                gymId: context.gymId,
                result: isIsolated ? 'ALLOWED' : 'DENIED',
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: isIsolated ? 'LOW' : 'HIGH',
                metadata: {
                    validation_type: 'gym_isolation',
                    validation_layer: 'database'
                }
            });

            return isIsolated;
        } catch (error) {
            await this.auditor.logSecurityViolation({
                userId: context.userId,
                action: `VALIDATE_ISOLATION_${resourceType.toUpperCase()}`,
                resource: resourceType,
                resourceId: resourceId,
                gymId: context.gymId,
                result: 'DENIED',
                reason: `Isolation validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: 'CRITICAL',
                metadata: {
                    validation_type: 'gym_isolation',
                    validation_layer: 'database',
                    error_type: 'isolation_validation_error'
                }
            });

            return false;
        } finally {
            await this.rlsManager.clearUser();
        }
    }

    /**
     * Creates a secure database transaction with full security context
     */
    async executeSecureTransaction<T>(
        context: DatabaseSecurityContext,
        operation: (prisma: PrismaClient) => Promise<T>
    ): Promise<T> {
        return await this.prismaClient.$transaction(async (tx) => {
            // Create a new integration instance for the transaction
            const txIntegration = new DatabaseSecurityIntegration(tx);

            // Set audit context
            if (context.ipAddress || context.userAgent) {
                await txIntegration.dbValidator.setAuditContext(context.ipAddress, context.userAgent);
            }

            // Set RLS context
            await txIntegration.rlsManager.setUser(context.userId);

            try {
                return await operation(tx);
            } finally {
                await txIntegration.rlsManager.clearUser();
            }
        });
    }

    /**
     * Validates bulk operations with database-level security
     */
    async validateBulkOperationWithDatabase(
        context: DatabaseSecurityContext,
        operationType: string,
        resourceIds: string[]
    ): Promise<boolean> {
        try {
            await this.rlsManager.setUser(context.userId);

            const isAllowed = await this.dbValidator.validateBulkOperation(
                context.userId,
                operationType,
                resourceIds,
                context.gymId
            );

            await this.auditor.logAccess({
                userId: context.userId,
                action: `BULK_${operationType}`,
                resource: 'bulk_operation',
                resourceId: resourceIds.join(','),
                gymId: context.gymId,
                result: isAllowed ? 'ALLOWED' : 'DENIED',
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: isAllowed ? 'MEDIUM' : 'HIGH',
                metadata: {
                    operation_type: 'bulk_operation',
                    resource_count: resourceIds.length,
                    validation_layer: 'database'
                }
            });

            return isAllowed;
        } catch (error) {
            await this.auditor.logSecurityViolation({
                userId: context.userId,
                action: `BULK_${operationType}`,
                resource: 'bulk_operation',
                resourceId: resourceIds.join(','),
                gymId: context.gymId,
                result: 'DENIED',
                reason: `Bulk operation validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
                ipAddress: context.ipAddress || '127.0.0.1',
                userAgent: context.userAgent || 'Unknown',
                requestId: context.requestId,
                severity: 'CRITICAL',
                metadata: {
                    operation_type: 'bulk_operation',
                    resource_count: resourceIds.length,
                    validation_layer: 'database',
                    error_type: 'bulk_validation_error'
                }
            });

            return false;
        } finally {
            await this.rlsManager.clearUser();
        }
    }

    /**
     * Creates a middleware function for tRPC procedures that enforces database-level security
     */
    createSecurityMiddleware(requiredPermission: DatabasePermission) {
        return async (opts: any) => {
            const { ctx, next } = opts;

            // Extract security context from tRPC context
            const securityContext: DatabaseSecurityContext = {
                userId: ctx.session?.user?.id,
                platformRole: ctx.session?.user?.platformRoles,
                gymId: ctx.gymId, // This should be set by gym-specific middleware
                resourceId: ctx.resourceId,
                action: ctx.action || 'UNKNOWN_ACTION',
                resource: ctx.resource || 'UNKNOWN_RESOURCE',
                ipAddress: ctx.req?.ip,
                userAgent: ctx.req?.headers?.['user-agent'],
                requestId: ctx.requestId
            };

            if (!securityContext.userId) {
                throw new TRPCError({
                    code: 'UNAUTHORIZED',
                    message: 'Authentication required'
                });
            }

            // Validate permission with database
            const hasPermission = await this.validatePermissionWithDatabase(
                securityContext,
                requiredPermission
            );

            if (!hasPermission) {
                throw new TRPCError({
                    code: 'FORBIDDEN',
                    message: `Insufficient permissions: ${requiredPermission}`
                });
            }

            return next();
        };
    }
}

/**
 * Default instance of the database security integration
 */
export const databaseSecurityIntegration = new DatabaseSecurityIntegration();

/**
 * Creates a new database security integration instance
 */
export function createDatabaseSecurityIntegration(
    prismaClient?: PrismaClient
): DatabaseSecurityIntegration {
    return new DatabaseSecurityIntegration(prismaClient);
}