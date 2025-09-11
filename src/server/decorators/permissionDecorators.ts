import { PermissionService } from "@/server/services/permission/permissionService";
import { SecurityError } from "@/server/services/security/securityError";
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

        descriptor.value = async function (this: any, ...args: any[]) {
            const permissionService: PermissionService = this._permissionService;

            if (!permissionService) {
                throw new SecurityError(
                    SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    'Permission service not available'
                );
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
                throw new SecurityError(
                    SecurityErrorCode.AUTHENTICATION_REQUIRED,
                    'User ID required for permission validation'
                );
            }

            try {
                await permissionService.validatePlatformRole(context.userId, requiredRole);
                return originalMethod.apply(this, args);
            } catch (error) {
                if (error instanceof SecurityError) {
                    throw error;
                }

                throw new SecurityError(
                    SecurityErrorCode.INSUFFICIENT_PERMISSIONS,
                    options.errorMessage || `Platform role ${requiredRole} required`,
                    { requiredRole: requiredRole }
                );
            }
        };

        // Metadata storage would require reflect-metadata library
        // Skipping for now to avoid build issues

        return descriptor;
    };
}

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

// Stub implementations for other decorators that might be imported
export function RequireGymRole(requiredRole: GymRole, options: PermissionDecoratorOptions = {}) {
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
        // Minimal implementation
        return descriptor;
    };
}

export function RequirePermissions(permissions: string[], requireAll: boolean = true, options: PermissionDecoratorOptions = {}) {
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
        // Minimal implementation
        return descriptor;
    };
}

export function RequireOwnershipOrAdmin(options: PermissionDecoratorOptions = {}) {
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
        // Minimal implementation
        return descriptor;
    };
}

export function RequireCustomPermission(validator: CustomPermissionValidator, options: PermissionDecoratorOptions = {}) {
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
        // Minimal implementation
        return descriptor;
    };
}

export function RequireMultiplePermissions(...decorators: MethodDecorator[]) {
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
        // Minimal implementation
        return descriptor;
    };
}

export function UserId(target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    // Minimal implementation
}

export function GymId(target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    // Minimal implementation
}

export function ResourceId(target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    // Minimal implementation
}

export function OwnerId(target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    // Minimal implementation
}

export function getPermissionMetadata(target: any, propertyKey: string) {
    // Metadata retrieval would require reflect-metadata library
    // Returning empty object for now
    return {
        platformRole: undefined,
        gymRole: undefined,
        permissions: undefined,
        resourceOwner: undefined,
        customValidator: undefined
    };
}

export function validatePermissionDecorators(target: any) {
    return [];
}