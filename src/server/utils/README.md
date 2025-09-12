# Permission Management Utilities

This directory contains comprehensive utilities for implementing Role-Based Access Control (RBAC) in the application. The utilities provide both helper functions and TypeScript decorators for secure, developer-friendly permission management.

## Overview

The permission management system consists of two main components:

1. **Permission Helpers** (`permissionHelpers.ts`) - Utility functions for common permission patterns
2. **Permission Decorators** (`permissionDecorators.ts`) - TypeScript decorators for method-level access control

## Permission Helpers

### Core Classes

#### `PermissionHelpers`
Provides utility methods for common permission operations.

```typescript
import { PermissionHelpers, createPermissionHelpers } from '@/server/utils/permissionHelpers';

const { helpers, composer, roleUtils } = createPermissionHelpers(permissionService);

// Check if user has any of multiple roles
const hasRole = await helpers.hasAnyRole('user1', [PlatformRole.ADMIN, GymRole.STAFF], 'gym1');

// Validate complex permission requirements
const result = await helpers.validateComplexPermissions('user1', {
    or: [
        { role: PlatformRole.ADMIN },
        { and: [
            { role: GymRole.STAFF },
            { permission: 'gym.members.manage' }
        ]}
    ]
});
```

#### `RoleHierarchyUtils`
Static utilities for role hierarchy operations.

```typescript
import { RoleHierarchyUtils } from '@/server/utils/permissionHelpers';

// Check if one role can manage another
const canManage = RoleHierarchyUtils.canManageRole(
    PlatformRole.ADMIN, 
    PlatformRole.USER, 
    'platform'
); // true

// Get subordinate roles
const subordinates = RoleHierarchyUtils.getSubordinateRoles(GymRole.ADMIN, 'gym');
// Returns: [GymRole.STAFF, GymRole.MEMBER]
```

#### `PermissionComposer`
Combines multiple permission checks with common patterns.

```typescript
import { PermissionComposer } from '@/server/utils/permissionHelpers';

const composer = new PermissionComposer(permissionService);

// Require ownership OR admin role
const canAccess = await composer.requireOwnershipOrAdmin('user1', 'resource-owner-id', 'gym1');

// Require minimum role with hierarchy
const hasMinRole = await composer.requireMinimumRole('user1', GymRole.STAFF, 'gym1');

// Cross-gym role validation
const crossGymAccess = await composer.requireCrossGymRole('user1', ['gym1', 'gym2'], GymRole.MEMBER);
```

### Permission Patterns

Pre-defined permission strings for consistency:

```typescript
import { PERMISSION_PATTERNS } from '@/server/utils/permissionHelpers';

// Platform permissions
PERMISSION_PATTERNS.PLATFORM.MANAGE_USERS    // 'platform.users.manage'
PERMISSION_PATTERNS.PLATFORM.MANAGE_GYMS     // 'platform.gyms.manage'

// Gym permissions
PERMISSION_PATTERNS.GYM.MANAGE_MEMBERS       // 'gym.members.manage'
PERMISSION_PATTERNS.GYM.MANAGE_STAFF         // 'gym.staff.manage'

// Resource permissions
PERMISSION_PATTERNS.WORKOUT.CREATE           // 'workout.create'
PERMISSION_PATTERNS.WORKOUT.READ             // 'workout.read'
```

### Role Hierarchies

Built-in role hierarchy definitions:

```typescript
import { PLATFORM_ROLE_HIERARCHY, GYM_ROLE_HIERARCHY } from '@/server/utils/permissionHelpers';

// Platform role hierarchy
PLATFORM_ROLE_HIERARCHY[PlatformRole.SUPERADMIN] 
// Returns: [PlatformRole.SUPERADMIN, PlatformRole.ADMIN, PlatformRole.USER]

// Gym role hierarchy  
GYM_ROLE_HIERARCHY[GymRole.ADMIN]
// Returns: [GymRole.ADMIN, GymRole.STAFF, GymRole.MEMBER]
```

## Permission Decorators

### Class Decorator

#### `@RequiresPermissions`
Marks a class as requiring permission validation and injects the permission service.

```typescript
import { RequiresPermissions } from '@/server/decorators/permissionDecorators';

@RequiresPermissions(permissionService)
class WorkoutService {
    // Methods can now use permission decorators
}
```

### Method Decorators

#### `@RequirePlatformRole`
Requires a minimum platform role.

```typescript
@RequirePlatformRole(PlatformRole.ADMIN, {
    errorMessage: "Admin access required",
    skipInDev: true
})
async adminMethod(userId: string) {
    // Implementation
}
```

#### `@RequireGymRole`
Requires a minimum gym role.

```typescript
@RequireGymRole(GymRole.STAFF, {
    contextExtractor: (args) => ({ userId: args[0].id, gymId: args[0].gymId })
})
async staffMethod(user: { id: string; gymId: string }) {
    // Implementation
}
```

#### `@RequirePermissions`
Requires specific permissions.

```typescript
@RequirePermissions(['gym.members.manage', 'gym.classes.create'], true) // Require ALL
async manageGym(context: { userId: string; gymId: string }) {
    // Implementation
}

@RequirePermissions(['perm1', 'perm2'], false) // Require ANY
async flexibleAccess(context: { userId: string }) {
    // Implementation
}
```

#### `@RequireOwnershipOrAdmin`
Allows access for resource owners or admins.

```typescript
@RequireOwnershipOrAdmin()
async updateResource(userId: string, resourceId: string, ownerId: string, gymId?: string) {
    // Implementation
}
```

#### `@RequireCustomPermission`
Uses custom validation logic.

```typescript
const customValidator = async (context, permissionService) => {
    // Custom logic here
    return context.userId === 'special-user';
};

@RequireCustomPermission(customValidator)
async specialMethod(userId: string) {
    // Implementation
}
```

#### `@RequireMultiplePermissions`
Combines multiple decorators.

```typescript
@RequireMultiplePermissions(
    RequirePlatformRole(PlatformRole.USER),
    RequireGymRole(GymRole.MEMBER),
    RequirePermissions(['workout.read'])
)
async complexMethod(userId: string, gymId: string) {
    // Implementation
}
```

### Parameter Decorators

Mark parameters for automatic context extraction:

```typescript
async updateWorkout(
    @UserId userId: string,
    @GymId gymId: string,
    @ResourceId workoutId: string,
    @OwnerId ownerId: string,
    updates: any
) {
    // Parameters are automatically extracted for permission validation
}
```

## Advanced Usage

### Complex Permission Requirements

```typescript
// AND/OR logic for complex requirements
const complexRequirement = {
    or: [
        { role: PlatformRole.SUPERADMIN },
        { and: [
            { role: GymRole.ADMIN },
            { permission: 'gym.advanced.manage' }
        ]}
    ]
};

const result = await helpers.validateComplexPermissions('user1', complexRequirement, 'gym1');
```

### Custom Context Extraction

```typescript
@RequirePlatformRole(PlatformRole.ADMIN, {
    contextExtractor: (args) => {
        const [request] = args;
        return {
            userId: request.user.id,
            gymId: request.params.gymId,
            resourceId: request.params.resourceId
        };
    }
})
async handleRequest(request: CustomRequest) {
    // Implementation
}
```

### Development Mode Features

```typescript
@RequirePlatformRole(PlatformRole.SUPERADMIN, {
    skipInDev: true, // Skip validation in development
    errorMessage: "Production-only feature"
})
async productionOnlyMethod(userId: string) {
    // This method bypasses permission checks in development
}
```

### Business Logic Validators

```typescript
const businessHoursValidator = async (context, permissionService) => {
    const currentHour = new Date().getHours();
    const isBusinessHours = currentHour >= 9 && currentHour <= 17;
    
    if (!isBusinessHours) {
        // Require admin access outside business hours
        await permissionService.validatePlatformRole(context.userId, PlatformRole.ADMIN);
    }
    
    return true;
};

@RequireCustomPermission(businessHoursValidator)
async scheduleClass(userId: string, classData: any) {
    // Implementation
}
```

## Error Handling

All permission utilities throw `SecurityError` instances with detailed information:

```typescript
try {
    await helpers.hasAllPermissions('user1', ['admin.permission']);
} catch (error) {
    if (error instanceof SecurityError) {
        console.log('Error code:', error.code);
        console.log('Required permissions:', error.requiredPermissions);
        console.log('Current role:', error.currentRole);
    }
}
```

## Performance Considerations

### Permission Caching

The utilities work with the underlying `PermissionService` which handles caching. For high-frequency operations, consider:

```typescript
// Cache user permissions for the request lifecycle
const userPermissions = await permissionService.getUserPermissions('user1', 'gym1');

// Use cached permissions for multiple checks
const canCreate = userPermissions.some(p => p.name === 'workout.create');
const canUpdate = userPermissions.some(p => p.name === 'workout.update');
```

### Batch Operations

For operations involving multiple resources:

```typescript
// Validate cross-gym permissions efficiently
const hasAccess = await composer.requireCrossGymRole('user1', ['gym1', 'gym2'], GymRole.MEMBER);

// Check multiple permissions at once
const hasAnyPermission = await helpers.hasAnyPermission('user1', [
    'workout.create',
    'workout.update',
    'workout.delete'
], 'gym1');
```

## Testing

### Unit Testing Decorators

```typescript
import { describe, it, expect, vi } from 'vitest';

describe('Permission Decorators', () => {
    it('should validate platform role', async () => {
        const mockService = {
            validatePlatformRole: vi.fn().mockResolvedValue(true)
        };

        @RequiresPermissions(mockService)
        class TestService {
            @RequirePlatformRole(PlatformRole.ADMIN)
            async testMethod(userId: string) {
                return 'success';
            }
        }

        const service = new TestService();
        const result = await service.testMethod('user1');
        
        expect(result).toBe('success');
        expect(mockService.validatePlatformRole).toHaveBeenCalledWith('user1', PlatformRole.ADMIN);
    });
});
```

### Integration Testing

```typescript
describe('Permission Integration', () => {
    it('should handle complex permission scenarios', async () => {
        const helpers = new PermissionHelpers(realPermissionService);
        
        const result = await helpers.validateComplexPermissions('user1', {
            and: [
                { role: GymRole.STAFF },
                { permission: 'gym.members.manage' }
            ]
        }, 'gym1');
        
        expect(result.allowed).toBe(true);
    });
});
```

## Migration Guide

### From Manual Permission Checks

**Before:**
```typescript
async updateWorkout(userId: string, workoutId: string) {
    const user = await getUserById(userId);
    if (user.role !== 'ADMIN' && user.id !== workout.ownerId) {
        throw new Error('Access denied');
    }
    // Implementation
}
```

**After:**
```typescript
@RequireOwnershipOrAdmin()
async updateWorkout(
    @UserId userId: string, 
    @ResourceId workoutId: string, 
    @OwnerId ownerId: string
) {
    // Implementation - permission check is automatic
}
```

### From Role-Based Middleware

**Before:**
```typescript
router.post('/admin-action', requireAdminRole, async (req, res) => {
    // Implementation
});
```

**After:**
```typescript
@RequiresPermissions(permissionService)
class AdminService {
    @RequirePlatformRole(PlatformRole.ADMIN)
    async adminAction(@UserId userId: string) {
        // Implementation
    }
}
```

## Best Practices

1. **Use Decorators for Method-Level Security**: Apply decorators to service methods rather than controller methods for better separation of concerns.

2. **Combine Helpers for Complex Logic**: Use `PermissionHelpers` and `PermissionComposer` for complex permission scenarios that don't fit standard decorators.

3. **Leverage Role Hierarchies**: Use the built-in role hierarchies instead of checking individual roles.

4. **Custom Validators for Business Logic**: Use `@RequireCustomPermission` for business-specific validation rules.

5. **Error Messages**: Provide clear, user-friendly error messages in decorator options.

6. **Development Mode**: Use `skipInDev` option for decorators that might interfere with development workflow.

7. **Type Safety**: Leverage TypeScript's type system with the compile-time validation utilities.

## Troubleshooting

### Common Issues

1. **"Permission service not available"**: Ensure class is decorated with `@RequiresPermissions`.

2. **Context extraction fails**: Provide custom `contextExtractor` function for non-standard parameter patterns.

3. **Decorator not working**: Check that `reflect-metadata` is imported and decorators are enabled in TypeScript config.

4. **Performance issues**: Consider caching user permissions for request lifecycle and using batch operations.

### Debug Mode

Enable debug logging for permission checks:

```typescript
process.env.PERMISSION_DEBUG = 'true';

// This will log all permission checks and their results
```

## API Reference

See the individual files for complete API documentation:

- [`permissionHelpers.ts`](./permissionHelpers.ts) - Helper functions and utilities
- [`permissionDecorators.ts`](../decorators/permissionDecorators.ts) - TypeScript decorators
- [`permissionDecoratorExamples.ts`](../examples/permissionDecoratorExamples.ts) - Usage examples