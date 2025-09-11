import { PermissionService } from "@/server/services/permission/permissionService";
import { SecurityErrorCode } from "@/server/types/permission";
import { GymRole, PlatformRole } from "@/types/types";

/**
 * TypeScript decorators for role-based access control
 * Provides compile-time and runtime permission validation
 */

/**
 * Metadata keys for storing permission requirements
 */
export const PERMISSION_METADATA_KEYS = {
    PLATFORM_ROLE: 'permission:platform_role',
    GYM_ROLE: 'permission:gym_role',
    PERMISSIONS: 'permission:permissions',
    RESOURCE_OWNER: 'permission:resource_owner',
    CUSTOM_VALIDATOR: 'permission:custom_validator'
} as const;

/**
 * Permission validation context passed to decorated methods
 */
export interface PermissionContext {
    userId: string;
    gymId?: string;
    resourceId?: string;
    ownerId?: string;
    [key: string]: any;
}

/**
 * Custom permission validator function type
 */
export type CustomPermissionValidator = (
    context: PermissionContext,
    permissionService: PermissionService
) => Promise<boolean>;

/**
 * Decorator options for permission validation
 */
export interface PermissionDecoratorOptions {
    /** Custom error message when permission is denied */
    errorMessage?: string;
    /** Whether to skip validation in development mode */
    skipInDev?: boolean;
    /** Custom context extractor function */
    contextExtractor?: (args: any[]) => PermissionContext;
}

/**
 * Class decorator to mark a class as requiring permission validation
 * @param permissionService - The permission service instance to use
 */
export function RequiresPermissions(permissionService: PermissionService) {
    return function <T extends { new(...args: any[]): {} }>(constructor: T) {
        // Store the permission service on the class prototype
        constructor.prototype._permissionService = permissionService;

        return class extends constructor {
            _permissionService = permissionService;
        };
    };
}

/**
 * Method decorator to require a specific platform role
 * @param requiredRole - The minimum platform role required
 * @param options - Additional decorator options
 */
export function RequirePlatformRole(
    requiredRole: PlatformRole,
    options: PermissionDecoratorOptions = {}
) {
    return function (
        target: any,
        propertyKey: string,
        descriptor: PropertyDescriptor
    ) {
        const originalMethod = descriptor.value;

        descriptor.value = async function (...args: any[]) {
            const permissionService: PermissionService = this._permissionService;

            if (!permissionService) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'Permission service not available'
                });
            }

            // Skip validation in development if specified
            if (options.skipInDev && process.env.NODE_ENV === 'development') {
                return originalMethod.apply(this, args);
            }

            // Extract context from arguments
            const context = options.contextExtractor
                ? options.contextExtractor(args)
                : extractDefaultContext(args);

            if (!context.userId) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'User ID required for permission validation'
                });
            }

            try {
                await permissionService.validatePlatformRole(context.userId, requiredRole);
                return originalMethod.apply(this, args);
            } catch (error) {
                if (error instanceof SecurityError) {
                    throw error;
                }

                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: options.errorMessage || `Platform role ${requiredRole} required`,
                    requiredRole: requiredRole
                });
            }
        };

        // Store metadata for reflection
        Reflect.defineMetadata(
            PERMISSION_METADATA_KEYS.PLATFORM_ROLE,
            { requiredRole, options },
            target,
            propertyKey
        );

        return descriptor;
    };
}

/**
 * Method decorator to require a specific gym role
 * @param requiredRole - The minimum gym role required
 * @param options - Additional decorator options
 */
export function RequireGymRole(
    requiredRole: GymRole,
    options: PermissionDecoratorOptions = {}
) {
    return function (
        target: any,
        propertyKey: string,
        descriptor: PropertyDescriptor
    ) {
        const originalMethod = descriptor.value;

        descriptor.value = async function (...args: any[]) {
            const permissionService: PermissionService = this._permissionService;

            if (!permissionService) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'Permission service not available'
                });
            }

            // Skip validation in development if specified
            if (options.skipInDev && process.env.NODE_ENV === 'development') {
                return originalMethod.apply(this, args);
            }

            // Extract context from arguments
            const context = options.contextExtractor
                ? options.contextExtractor(args)
                : extractDefaultContext(args);

            if (!context.userId) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'User ID required for permission validation'
                });
            }

            if (!context.gymId) {
                throw new SecurityError({
                    code: SecurityErrorCode.GYM_ACCESS_DENIED,
                    message: 'Gym ID required for gym role validation'
                });
            }

            try {
                await permissionService.validateGymRole(context.userId, context.gymId, requiredRole);
                return originalMethod.apply(this, args);
            } catch (error) {
                if (error instanceof SecurityError) {
                    throw error;
                }

                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: options.errorMessage || `Gym role ${requiredRole} required`,
                    requiredRole: requiredRole,
                    gymId: context.gymId
                });
            }
        };

        // Store metadata for reflection
        Reflect.defineMetadata(
            PERMISSION_METADATA_KEYS.GYM_ROLE,
            { requiredRole, options },
            target,
            propertyKey
        );

        return descriptor;
    };
}

/**
 * Method decorator to require specific permissions
 * @param permissions - Array of required permissions
 * @param requireAll - Whether all permissions are required (default: true)
 * @param options - Additional decorator options
 */
export function RequirePermissions(
    permissions: string[],
    requireAll: boolean = true,
    options: PermissionDecoratorOptions = {}
) {
    return function (
        target: any,
        propertyKey: string,
        descriptor: PropertyDescriptor
    ) {
        const originalMethod = descriptor.value;

        descriptor.value = async function (...args: any[]) {
            const permissionService: PermissionService = this._permissionService;

            if (!permissionService) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'Permission service not available'
                });
            }

            // Skip validation in development if specified
            if (options.skipInDev && process.env.NODE_ENV === 'development') {
                return originalMethod.apply(this, args);
            }

            // Extract context from arguments
            const context = options.contextExtractor
                ? options.contextExtractor(args)
                : extractDefaultContext(args);

            if (!context.userId) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'User ID required for permission validation'
                });
            }

            try {
                const permissionChecks = await Promise.allSettled(
                    permissions.map(async (permission) => {
                        if (permission.startsWith('platform.')) {
                            return await permissionService.hasPlatformPermission(context.userId, permission);
                        } else if (context.gymId && permission.startsWith('gym.')) {
                            return await permissionService.hasGymPermission(context.userId, context.gymId, permission);
                        } else if (context.resourceId) {
                            const [resource, action] = permission.split('.');
                            if (resource && action) {
                                return await permissionService.hasResourcePermission(
                                    context.userId,
                                    resource,
                                    context.resourceId,
                                    action
                                );
                            }
                        }
                        return false;
                    })
                );

                const results = permissionChecks.map(result =>
                    result.status === 'fulfilled' ? result.value : false
                );

                const hasPermission = requireAll
                    ? results.every(result => result === true)
                    : results.some(result => result === true);

                if (!hasPermission) {
                    throw new SecurityError({
                        code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                        message: options.errorMessage || `Required permissions: ${permissions.join(', ')}`,
                        requiredPermissions: permissions,
                        gymId: context.gymId,
                        resourceId: context.resourceId
                    });
                }

                return originalMethod.apply(this, args);
            } catch (error) {
                if (error instanceof SecurityError) {
                    throw error;
                }

                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: options.errorMessage || 'Permission validation failed',
                    requiredPermissions: permissions
                });
            }
        };

        // Store metadata for reflection
        Reflect.defineMetadata(
            PERMISSION_METADATA_KEYS.PERMISSIONS,
            { permissions, requireAll, options },
            target,
            propertyKey
        );

        return descriptor;
    };
}

/**
 * Method decorator to require resource ownership or admin role
 * @param options - Additional decorator options
 */
export function RequireOwnershipOrAdmin(options: PermissionDecoratorOptions = {}) {
    return function (
        target: any,
        propertyKey: string,
        descriptor: PropertyDescriptor
    ) {
        const originalMethod = descriptor.value;

        descriptor.value = async function (...args: any[]) {
            const permissionService: PermissionService = this._permissionService;

            if (!permissionService) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'Permission service not available'
                });
            }

            // Skip validation in development if specified
            if (options.skipInDev && process.env.NODE_ENV === 'development') {
                return originalMethod.apply(this, args);
            }

            // Extract context from arguments
            const context = options.contextExtractor
                ? options.contextExtractor(args)
                : extractDefaultContext(args);

            if (!context.userId) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'User ID required for permission validation'
                });
            }

            try {
                // Check ownership first
                if (context.ownerId && context.userId === context.ownerId) {
                    return originalMethod.apply(this, args);
                }

                // Check platform admin role
                try {
                    await permissionService.validatePlatformRole(context.userId, PlatformRole.ADMIN);
                    return originalMethod.apply(this, args);
                } catch {
                    // Platform admin check failed, try gym admin
                }

                // Check gym admin role if gym context available
                if (context.gymId) {
                    try {
                        await permissionService.validateGymRole(context.userId, context.gymId, GymRole.ADMIN);
                        return originalMethod.apply(this, args);
                    } catch {
                        // Gym admin check failed
                    }
                }

                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: options.errorMessage || 'Resource ownership or admin role required',
                    gymId: context.gymId,
                    resourceId: context.resourceId
                });
            } catch (error) {
                if (error instanceof SecurityError) {
                    throw error;
                }

                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: options.errorMessage || 'Permission validation failed'
                });
            }
        };

        // Store metadata for reflection
        Reflect.defineMetadata(
            PERMISSION_METADATA_KEYS.RESOURCE_OWNER,
            { options },
            target,
            propertyKey
        );

        return descriptor;
    };
}

/**
 * Method decorator for custom permission validation logic
 * @param validator - Custom validation function
 * @param options - Additional decorator options
 */
export function RequireCustomPermission(
    validator: CustomPermissionValidator,
    options: PermissionDecoratorOptions = {}
) {
    return function (
        target: any,
        propertyKey: string,
        descriptor: PropertyDescriptor
    ) {
        const originalMethod = descriptor.value;

        descriptor.value = async function (...args: any[]) {
            const permissionService: PermissionService = this._permissionService;

            if (!permissionService) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'Permission service not available'
                });
            }

            // Skip validation in development if specified
            if (options.skipInDev && process.env.NODE_ENV === 'development') {
                return originalMethod.apply(this, args);
            }

            // Extract context from arguments
            const context = options.contextExtractor
                ? options.contextExtractor(args)
                : extractDefaultContext(args);

            if (!context.userId) {
                throw new SecurityError({
                    code: SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    message: 'User ID required for permission validation'
                });
            }

            try {
                const hasPermission = await validator(context, permissionService);

                if (!hasPermission) {
                    throw new SecurityError({
                        code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                        message: options.errorMessage || 'Custom permission validation failed',
                        gymId: context.gymId,
                        resourceId: context.resourceId
                    });
                }

                return originalMethod.apply(this, args);
            } catch (error) {
                if (error instanceof SecurityError) {
                    throw error;
                }

                throw new SecurityError({
                    code: SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: options.errorMessage || 'Custom permission validation failed'
                });
            }
        };

        // Store metadata for reflection
        Reflect.defineMetadata(
            PERMISSION_METADATA_KEYS.CUSTOM_VALIDATOR,
            { validator, options },
            target,
            propertyKey
        );

        return descriptor;
    };
}

/**
 * Composite decorator that combines multiple permission requirements
 * @param decorators - Array of permission decorators to apply
 */
export function RequireMultiplePermissions(...decorators: MethodDecorator[]) {
    return function (
        target: any,
        propertyKey: string,
        descriptor: PropertyDescriptor
    ) {
        // Apply all decorators in sequence
        decorators.reverse().forEach(decorator => {
            decorator(target, propertyKey, descriptor);
        });

        return descriptor;
    };
}

/**
 * Property decorator to mark a parameter as the user ID source
 */
export function UserId(target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    const existingMetadata = Reflect.getMetadata('permission:user_id_param', target) || [];
    existingMetadata.push({ propertyKey, parameterIndex });
    Reflect.defineMetadata('permission:user_id_param', existingMetadata, target);
}

/**
 * Property decorator to mark a parameter as the gym ID source
 */
export function GymId(target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    const existingMetadata = Reflect.getMetadata('permission:gym_id_param', target) || [];
    existingMetadata.push({ propertyKey, parameterIndex });
    Reflect.defineMetadata('permission:gym_id_param', existingMetadata, target);
}

/**
 * Property decorator to mark a parameter as the resource ID source
 */
export function ResourceId(target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    const existingMetadata = Reflect.getMetadata('permission:resource_id_param', target) || [];
    existingMetadata.push({ propertyKey, parameterIndex });
    Reflect.defineMetadata('permission:resource_id_param', existingMetadata, target);
}

/**
 * Property decorator to mark a parameter as the owner ID source
 */
export function OwnerId(target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    const existingMetadata = Reflect.getMetadata('permission:owner_id_param', target) || [];
    existingMetadata.push({ propertyKey, parameterIndex });
    Reflect.defineMetadata('permission:owner_id_param', existingMetadata, target);
}

/**
 * Utility functions for permission decorators
 */

/**
 * Default context extractor that looks for common parameter patterns
 */
function extractDefaultContext(args: any[]): PermissionContext {
    const context: PermissionContext = {
        userId: ''
    };

    // Look for common parameter patterns
    for (const arg of args) {
        if (typeof arg === 'object' && arg !== null) {
            if (arg.userId) context.userId = arg.userId;
            if (arg.gymId) context.gymId = arg.gymId;
            if (arg.resourceId) context.resourceId = arg.resourceId;
            if (arg.ownerId) context.ownerId = arg.ownerId;
            if (arg.id && !context.resourceId) context.resourceId = arg.id;
        } else if (typeof arg === 'string' && !context.userId) {
            // Assume first string parameter is userId
            context.userId = arg;
        }
    }

    return context;
}

/**
 * Gets permission metadata for a method
 */
export function getPermissionMetadata(target: any, propertyKey: string) {
    return {
        platformRole: Reflect.getMetadata(PERMISSION_METADATA_KEYS.PLATFORM_ROLE, target, propertyKey),
        gymRole: Reflect.getMetadata(PERMISSION_METADATA_KEYS.GYM_ROLE, target, propertyKey),
        permissions: Reflect.getMetadata(PERMISSION_METADATA_KEYS.PERMISSIONS, target, propertyKey),
        resourceOwner: Reflect.getMetadata(PERMISSION_METADATA_KEYS.RESOURCE_OWNER, target, propertyKey),
        customValidator: Reflect.getMetadata(PERMISSION_METADATA_KEYS.CUSTOM_VALIDATOR, target, propertyKey)
    };
}

/**
 * Validates that all required decorators are properly configured
 */
export function validatePermissionDecorators(target: any) {
    const prototype = target.prototype || target;
    const methods = Object.getOwnPropertyNames(prototype).filter(
        name => typeof prototype[name] === 'function' && name !== 'constructor'
    );

    const issues: string[] = [];

    for (const method of methods) {
        const metadata = getPermissionMetadata(prototype, method);

        // Check if method has permission decorators but no permission service
        const hasPermissionDecorators = Object.values(metadata).some(meta => meta !== undefined);

        if (hasPermissionDecorators && !prototype._permissionService) {
            issues.push(`Method ${method} has permission decorators but class is not decorated with @RequiresPermissions`);
        }
    }

    if (issues.length > 0) {
        console.warn('Permission decorator validation issues:', issues);
    }

    return issues;
}

/**
 * Compile-time permission validation helpers
 */
export namespace CompileTimeValidation {
    /**
     * Type guard to ensure a class has permission service
     */
    export function hasPermissionService<T>(obj: T): obj is T & { _permissionService: PermissionService } {
        return obj && typeof obj === 'object' && '_permissionService' in obj;
    }

    /**
     * Type for classes that require permissions
     */
    export interface RequiresPermissionService {
        _permissionService: PermissionService;
    }

    /**
     * Utility type to extract permission context from method parameters
     */
    export type ExtractPermissionContext<T extends (...args: any[]) => any> =
        T extends (...args: infer P) => any
        ? P extends [infer First, ...any[]]
        ? First extends { userId: string }
        ? First
        : { userId: string }
        : { userId: string }
        : { userId: string };
}

/**
 * Export all decorators and utilities
 */
export {
    GymId, OwnerId, RequireCustomPermission, RequireGymRole, RequireMultiplePermissions, RequireOwnershipOrAdmin, RequirePermissions, RequirePlatformRole, RequiresPermissions, ResourceId, UserId
};
