import { TRPCError } from "@trpc/server";
import { GymRole, PlatformRole } from "../../types/types";
import { PermissionService } from "../services/permission/permissionService";
import { SecurityAuditor } from "../services/security/securityAuditor";
import { SecurityError } from "../services/security/securityError";
import { Context } from "../trpc";

// Simple logger for this module
const logger = {
    error: (message: string, details?: any) => {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`[RoleMiddlewareFactory] ${message}`, details);
    }
};

/**
 * Enhanced middleware factory for role-based access control
 * Provides secure, audited middleware for platform and gym-specific permissions
 */
export class RoleMiddlewareFactory {
    private permissionService: PermissionService;
    private securityAuditor: SecurityAuditor;

    constructor() {
        this.permissionService = new PermissionService();
        this.securityAuditor = new SecurityAuditor();
    }

    /**
     * Creates middleware for platform role validation
     * @param requiredRole - Minimum required platform role
     * @returns tRPC middleware function
     */
    createPlatformRoleMiddleware(requiredRole: PlatformRole) {
        return async ({ next, ctx, path }: { next: any; ctx: Context; path: string }) => {
            try {
                // Ensure user is authenticated
                if (!ctx.user) {
                    throw new TRPCError({
                        code: "UNAUTHORIZED",
                        message: "Authentication required for platform role validation"
                    });
                }

                // Validate platform role using permission service
                const hasRole = await this.permissionService.validatePlatformRole(
                    ctx.user.id,
                    requiredRole
                );

                if (!hasRole) {
                    // Log security violation
                    await this.securityAuditor.logSecurityViolation({
                        id: crypto.randomUUID(),
                        userId: ctx.user.id,
                        action: 'platform_role_access_denied',
                        resource: 'platform',
                        result: 'DENIED',
                        reason: `Insufficient platform role. Required: ${requiredRole}, Current: ${ctx.user.platformRoles}`,
                        ipAddress: this.extractIpAddress(ctx),
                        userAgent: this.extractUserAgent(ctx),
                        timestamp: new Date(),
                        severity: 'HIGH'
                    });

                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: `Platform ${requiredRole} role required for this operation`
                    });
                }

                // Log successful access
                await this.securityAuditor.logAccess({
                    id: crypto.randomUUID(),
                    userId: ctx.user.id,
                    action: 'platform_role_validated',
                    resource: 'platform',
                    result: 'ALLOWED',
                    reason: `Platform role ${requiredRole} validated successfully`,
                    ipAddress: this.extractIpAddress(ctx),
                    userAgent: this.extractUserAgent(ctx),
                    timestamp: new Date(),
                    severity: 'LOW'
                });

                return next({
                    ctx: {
                        ...ctx,
                        validatedPlatformRole: requiredRole,
                        securityContext: {
                            platformRoleValidated: true,
                            validatedRole: requiredRole
                        }
                    }
                });

            } catch (error) {
                // Handle SecurityError instances
                if (error instanceof SecurityError) {
                    throw error.toTRPCError();
                }

                // Handle TRPCError instances (re-throw as-is)
                if (error instanceof TRPCError) {
                    throw error;
                }

                // Log unexpected errors
                logger.error('Unexpected error in platform role middleware', {
                    error: error instanceof Error ? error.message : 'Unknown error',
                    userId: ctx.user?.id,
                    requiredRole,
                    path
                });

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Platform role validation failed"
                });
            }
        };
    }

    /**
     * Creates middleware for permission-based validation
     * @param requiredPermissions - Array of required permissions
     * @returns tRPC middleware function
     */
    createPermissionMiddleware(requiredPermissions: string[]) {
        return async ({ next, ctx, rawInput, path }: {
            next: any;
            ctx: Context;
            rawInput: any;
            path: string
        }) => {
            try {
                // Ensure user is authenticated
                if (!ctx.user) {
                    throw new TRPCError({
                        code: "UNAUTHORIZED",
                        message: "Authentication required for permission validation"
                    });
                }

                // Extract gymId from input if present
                const gymId = this.extractGymIdFromInput(rawInput);

                // Validate each required permission
                const permissionResults = await Promise.allSettled(
                    requiredPermissions.map(async (permission) => {
                        if (gymId) {
                            return await this.permissionService.hasGymPermission(
                                ctx.user!.id,
                                gymId,
                                permission
                            );
                        } else {
                            return await this.permissionService.hasPlatformPermission(
                                ctx.user!.id,
                                permission
                            );
                        }
                    })
                );

                // Check if all permissions are granted
                const allPermissionsGranted = permissionResults.every(
                    result => result.status === 'fulfilled' && result.value === true
                );

                if (!allPermissionsGranted) {
                    const failedPermissions = requiredPermissions.filter((_, index) => {
                        const result = permissionResults[index];
                        return result && (result.status === 'rejected' ||
                            (result.status === 'fulfilled' && !result.value));
                    });

                    // Log security violation
                    await this.securityAuditor.logSecurityViolation({
                        id: crypto.randomUUID(),
                        userId: ctx.user.id,
                        action: 'permission_access_denied',
                        resource: gymId ? 'gym' : 'platform',
                        gymId,
                        result: 'DENIED',
                        reason: `Missing permissions: ${failedPermissions.join(', ')}`,
                        ipAddress: this.extractIpAddress(ctx),
                        userAgent: this.extractUserAgent(ctx),
                        timestamp: new Date(),
                        severity: 'MEDIUM'
                    });

                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: `Missing required permissions: ${failedPermissions.join(', ')}`
                    });
                }

                // Log successful permission validation
                await this.securityAuditor.logAccess({
                    id: crypto.randomUUID(),
                    userId: ctx.user.id,
                    action: 'permissions_validated',
                    resource: gymId ? 'gym' : 'platform',
                    gymId,
                    result: 'ALLOWED',
                    reason: `Permissions validated: ${requiredPermissions.join(', ')}`,
                    ipAddress: this.extractIpAddress(ctx),
                    userAgent: this.extractUserAgent(ctx),
                    timestamp: new Date(),
                    severity: 'LOW'
                });

                return next({
                    ctx: {
                        ...ctx,
                        validatedPermissions: requiredPermissions,
                        securityContext: {
                            ...(ctx as any).securityContext,
                            permissionsValidated: true,
                            validatedPermissions: requiredPermissions
                        }
                    }
                });

            } catch (error) {
                // Handle SecurityError instances
                if (error instanceof SecurityError) {
                    throw error.toTRPCError();
                }

                // Handle TRPCError instances (re-throw as-is)
                if (error instanceof TRPCError) {
                    throw error;
                }

                // Log unexpected errors
                logger.error('Unexpected error in permission middleware', {
                    error: error instanceof Error ? error.message : 'Unknown error',
                    userId: ctx.user?.id,
                    requiredPermissions,
                    path
                });

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Permission validation failed"
                });
            }
        };
    }

    /**
     * Creates middleware for gym role validation
     * @param requiredRole - Minimum required gym role
     * @returns tRPC middleware function
     */
    createGymRoleMiddleware(requiredRole: GymRole) {
        return async ({ next, ctx, rawInput, path }: {
            next: any;
            ctx: Context;
            rawInput: any;
            path: string
        }) => {
            try {
                // Ensure user is authenticated
                if (!ctx.user) {
                    throw new TRPCError({
                        code: "UNAUTHORIZED",
                        message: "Authentication required for gym role validation"
                    });
                }

                // Extract gymId from input
                const gymId = this.extractGymIdFromInput(rawInput);
                if (!gymId) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: "Gym ID is required for gym role validation"
                    });
                }

                // Validate gym role using permission service
                const hasRole = await this.permissionService.validateGymRole(
                    ctx.user.id,
                    gymId,
                    requiredRole
                );

                if (!hasRole) {
                    // Log security violation
                    await this.securityAuditor.logSecurityViolation({
                        id: crypto.randomUUID(),
                        userId: ctx.user.id,
                        action: 'gym_role_access_denied',
                        resource: 'gym',
                        gymId,
                        result: 'DENIED',
                        reason: `Insufficient gym role. Required: ${requiredRole}`,
                        ipAddress: this.extractIpAddress(ctx),
                        userAgent: this.extractUserAgent(ctx),
                        timestamp: new Date(),
                        severity: 'HIGH'
                    });

                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: `Gym ${requiredRole} role required for this operation`
                    });
                }

                // Log successful access
                await this.securityAuditor.logAccess({
                    id: crypto.randomUUID(),
                    userId: ctx.user.id,
                    action: 'gym_role_validated',
                    resource: 'gym',
                    gymId,
                    result: 'ALLOWED',
                    reason: `Gym role ${requiredRole} validated successfully`,
                    ipAddress: this.extractIpAddress(ctx),
                    userAgent: this.extractUserAgent(ctx),
                    timestamp: new Date(),
                    severity: 'LOW'
                });

                return next({
                    ctx: {
                        ...ctx,
                        validatedGymRole: requiredRole,
                        validatedGymId: gymId,
                        securityContext: {
                            ...(ctx as any).securityContext,
                            gymRoleValidated: true,
                            validatedGymRole: requiredRole,
                            validatedGymId: gymId
                        }
                    }
                });

            } catch (error) {
                // Handle SecurityError instances
                if (error instanceof SecurityError) {
                    throw error.toTRPCError();
                }

                // Handle TRPCError instances (re-throw as-is)
                if (error instanceof TRPCError) {
                    throw error;
                }

                // Log unexpected errors
                logger.error('Unexpected error in gym role middleware', {
                    error: error instanceof Error ? error.message : 'Unknown error',
                    userId: ctx.user?.id,
                    requiredRole,
                    gymId: this.extractGymIdFromInput(rawInput),
                    path
                });

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Gym role validation failed"
                });
            }
        };
    }

    /**
     * Creates middleware for resource-level access control
     * @param resourceType - Type of resource (e.g., 'workout', 'member')
     * @returns tRPC middleware function
     */
    createResourceMiddleware(resourceType: string) {
        return async ({ next, ctx, rawInput, path }: {
            next: any;
            ctx: Context;
            rawInput: any;
            path: string
        }) => {
            try {
                // Ensure user is authenticated
                if (!ctx.user) {
                    throw new TRPCError({
                        code: "UNAUTHORIZED",
                        message: "Authentication required for resource access validation"
                    });
                }

                // Extract resource information from input
                const resourceInfo = this.extractResourceInfoFromInput(rawInput, resourceType);
                if (!resourceInfo.resourceId) {
                    throw new TRPCError({
                        code: "BAD_REQUEST",
                        message: `Resource ID is required for ${resourceType} access validation`
                    });
                }

                // Determine action from path or input
                const action = this.determineActionFromPath(path, rawInput);

                // Validate resource permission using permission service
                const hasPermission = await this.permissionService.hasResourcePermission(
                    ctx.user.id,
                    resourceType,
                    resourceInfo.resourceId,
                    action
                );

                if (!hasPermission) {
                    // Log security violation
                    await this.securityAuditor.logSecurityViolation({
                        id: crypto.randomUUID(),
                        userId: ctx.user.id,
                        action: 'resource_access_denied',
                        resource: resourceType,
                        resourceId: resourceInfo.resourceId,
                        gymId: resourceInfo.gymId,
                        result: 'DENIED',
                        reason: `Access denied to ${resourceType} ${resourceInfo.resourceId} for action ${action}`,
                        ipAddress: this.extractIpAddress(ctx),
                        userAgent: this.extractUserAgent(ctx),
                        timestamp: new Date(),
                        severity: 'MEDIUM'
                    });

                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: `Access denied to ${resourceType} resource`
                    });
                }

                // Log successful access
                await this.securityAuditor.logAccess({
                    id: crypto.randomUUID(),
                    userId: ctx.user.id,
                    action: 'resource_access_granted',
                    resource: resourceType,
                    resourceId: resourceInfo.resourceId,
                    gymId: resourceInfo.gymId,
                    result: 'ALLOWED',
                    reason: `Access granted to ${resourceType} ${resourceInfo.resourceId} for action ${action}`,
                    ipAddress: this.extractIpAddress(ctx),
                    userAgent: this.extractUserAgent(ctx),
                    timestamp: new Date(),
                    severity: 'LOW'
                });

                return next({
                    ctx: {
                        ...ctx,
                        validatedResource: {
                            type: resourceType,
                            id: resourceInfo.resourceId,
                            action: action,
                            gymId: resourceInfo.gymId
                        },
                        securityContext: {
                            ...(ctx as any).securityContext,
                            resourceValidated: true,
                            validatedResourceType: resourceType,
                            validatedResourceId: resourceInfo.resourceId,
                            validatedAction: action
                        }
                    }
                });

            } catch (error) {
                // Handle SecurityError instances
                if (error instanceof SecurityError) {
                    throw error.toTRPCError();
                }

                // Handle TRPCError instances (re-throw as-is)
                if (error instanceof TRPCError) {
                    throw error;
                }

                // Log unexpected errors
                logger.error('Unexpected error in resource middleware', {
                    error: error instanceof Error ? error.message : 'Unknown error',
                    userId: ctx.user?.id,
                    resourceType,
                    path
                });

                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Resource access validation failed"
                });
            }
        };
    }

    /**
     * Helper method to extract gym ID from various input formats
     */
    private extractGymIdFromInput(rawInput: any): string | undefined {
        if (!rawInput || typeof rawInput !== 'object') {
            return undefined;
        }

        const input = rawInput as Record<string, any>;
        return input.gymId || input.id || input.gym?.id;
    }

    /**
     * Helper method to extract resource information from input
     */
    private extractResourceInfoFromInput(rawInput: any, resourceType: string): {
        resourceId?: string;
        gymId?: string;
    } {
        if (!rawInput || typeof rawInput !== 'object') {
            return {};
        }

        const input = rawInput as Record<string, any>;

        // Try different patterns for resource ID
        const resourceId = input.id ||
            input[`${resourceType}Id`] ||
            input.resourceId ||
            input[resourceType]?.id;

        // Extract gym ID if present
        const gymId = input.gymId || input.gym?.id;

        return { resourceId, gymId };
    }

    /**
     * Helper method to determine action from path or input
     */
    private determineActionFromPath(path: string, rawInput: any): string {
        // Extract action from tRPC path
        const pathParts = path.split('.');
        const lastPart = pathParts[pathParts.length - 1];

        // Map common tRPC procedure names to actions
        if (lastPart?.includes('create') || lastPart?.includes('add')) {
            return 'create';
        }
        if (lastPart?.includes('update') || lastPart?.includes('edit')) {
            return 'update';
        }
        if (lastPart?.includes('delete') || lastPart?.includes('remove')) {
            return 'delete';
        }
        if (lastPart?.includes('get') || lastPart?.includes('list') || lastPart?.includes('find')) {
            return 'read';
        }

        // Check if action is specified in input
        if (rawInput && typeof rawInput === 'object') {
            const input = rawInput as Record<string, any>;
            if (input.action) {
                return input.action;
            }
        }

        // Default to read action
        return 'read';
    }

    /**
     * Helper method to extract IP address from context
     */
    private extractIpAddress(ctx: Context): string {
        // In a real implementation, this would extract from request headers
        // For now, return a placeholder
        return 'unknown';
    }

    /**
     * Helper method to extract user agent from context
     */
    private extractUserAgent(ctx: Context): string {
        // In a real implementation, this would extract from request headers
        // For now, return a placeholder
        return 'unknown';
    }

}