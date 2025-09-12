# Permission System Performance Optimizations

This document outlines the database query optimizations and bulk permission validation methods implemented to improve the performance of the RBAC system.

## Overview

The permission system has been optimized to handle high-volume permission checks efficiently through:

1. **Database Indexing**: Strategic indexes for common query patterns
2. **Bulk Operations**: Batch processing for multiple permission checks
3. **Materialized Views**: Pre-computed permission summaries
4. **Database Functions**: Server-side validation logic
5. **Query Optimization**: Efficient SQL patterns and statistics

## Database Optimizations

### 1. Performance Indexes

The following indexes have been added to optimize permission lookup queries:

#### User Table Indexes
```sql
-- Optimize platform role lookups for admins
CREATE INDEX idx_user_platform_role_lookup 
ON "User" ("id", "platformRoles") 
WHERE "platformRoles" IN ('ADMIN', 'SUPERADMIN');
```

#### UserRole Table Indexes
```sql
-- Optimize gym permission lookups
CREATE INDEX idx_user_role_gym_permission_lookup 
ON "UserRole" ("userId", "gymId", "role", "createdAt");

-- Optimize role hierarchy checks
CREATE INDEX idx_user_role_hierarchy_check 
ON "UserRole" ("gymId", "role", "userId") 
WHERE "role" IN ('ADMIN', 'STAFF');
```

#### Resource-Specific Indexes
```sql
-- Optimize workout ownership checks
CREATE INDEX idx_workout_routine_permission_lookup 
ON "WorkoutRoutine" ("memberProfileId", "gymId", "status");

-- Optimize class permission checks
CREATE INDEX idx_class_permission_lookup 
ON "Class" ("gymId", "staffProfileId", "status", "startTime");

-- Optimize attendance permission checks
CREATE INDEX idx_attendance_permission_lookup 
ON "Attendance" ("userId", "gymId", "date");
```

### 2. Database Functions

Server-side functions have been implemented for efficient permission validation:

#### Bulk Gym Permission Validation
```sql
CREATE FUNCTION validate_bulk_gym_permissions(
    p_user_id TEXT,
    p_gym_ids TEXT[],
    p_required_role "GymRole"
) RETURNS TABLE(gym_id TEXT, has_permission BOOLEAN)
```

#### Resource Ownership Validation
```sql
CREATE FUNCTION validate_resource_ownership_with_gym_context(
    p_user_id TEXT,
    p_resource_type TEXT,
    p_resource_id TEXT,
    p_gym_id TEXT
) RETURNS BOOLEAN
```

#### Role Hierarchy Checks
```sql
CREATE FUNCTION check_platform_role_hierarchy(
    p_current_role "Role",
    p_required_role "Role"
) RETURNS BOOLEAN

CREATE FUNCTION check_gym_role_hierarchy(
    p_current_role "GymRole",
    p_required_role "GymRole"
) RETURNS BOOLEAN
```

### 3. Materialized View for Permission Summaries

A materialized view provides fast access to user permission summaries:

```sql
CREATE MATERIALIZED VIEW user_permission_summary AS
SELECT 
    u.id as user_id,
    u."platformRoles" as platform_role,
    array_agg(DISTINCT ur."gymId") as gym_ids,
    array_agg(DISTINCT ur.role::TEXT) as gym_roles,
    COUNT(DISTINCT ur."gymId") as gym_count,
    MAX(ur."createdAt") as latest_role_assignment
FROM "User" u
LEFT JOIN "UserRole" ur ON u.id = ur."userId"
LEFT JOIN "Gym" g ON ur."gymId" = g.id AND g."status" = 'ACTIVE'
GROUP BY u.id, u."platformRoles";
```

## Bulk Permission Operations

### 1. BulkPermissionService

The `BulkPermissionService` provides optimized methods for batch permission validation:

#### Validate Multiple Users Against Single Resource
```typescript
async validateBulkUserPermissions(
    userIds: string[],
    resourceType: string,
    resourceId: string,
    action: string,
    gymId?: string
): Promise<BulkPermissionResult[]>
```

**Use Case**: Check if multiple members can access a specific workout.

#### Validate Single User Against Multiple Resources
```typescript
async validateBulkResourcePermissions(
    userId: string,
    resourceType: string,
    resourceIds: string[],
    action: string,
    gymId?: string
): Promise<BulkPermissionResult[]>
```

**Use Case**: Check which workouts in a library a member can access.

#### Validate User Permissions Across Multiple Gyms
```typescript
async validateBulkGymPermissions(
    userId: string,
    gymIds: string[],
    requiredRole: GymRole
): Promise<BulkGymPermissionResult[]>
```

**Use Case**: Check admin permissions across multiple gyms.

### 2. Enhanced PermissionService Methods

The main `PermissionService` has been extended with bulk operation methods:

```typescript
// Bulk user permission validation
async validateBulkUserPermissions(
    userIds: string[],
    resourceType: string,
    resourceId: string,
    action: string,
    gymId?: string
): Promise<Map<string, boolean>>

// Bulk resource permission validation
async validateBulkResourcePermissions(
    userId: string,
    resourceType: string,
    resourceIds: string[],
    action: string,
    gymId?: string
): Promise<Map<string, boolean>>

// Bulk gym permission validation
async validateBulkGymPermissions(
    userId: string,
    gymIds: string[],
    requiredRole: GymRole
): Promise<Map<string, boolean>>
```

## Performance Benefits

### 1. Query Reduction

**Before**: N individual queries for N permission checks
```typescript
// Inefficient: Multiple database round trips
for (const userId of userIds) {
    const hasPermission = await permissionService.hasResourcePermission(
        userId, 'workout', workoutId, 'read'
    );
}
```

**After**: Single optimized query for N permission checks
```typescript
// Efficient: Single database query
const results = await bulkPermissionService.validateBulkUserPermissions(
    userIds, 'workout', workoutId, 'read', gymId
);
```

### 2. Index Utilization

The strategic indexes ensure that common permission queries use efficient execution plans:

- **Platform role checks**: Use partial index on admin/superadmin roles
- **Gym permission lookups**: Use composite index on (userId, gymId, role)
- **Resource ownership**: Use indexes on foreign key relationships

### 3. Materialized View Benefits

The `user_permission_summary` materialized view provides:

- **Fast user lookups**: O(1) access to user permission summaries
- **Reduced joins**: Pre-computed gym membership data
- **Efficient aggregations**: Pre-calculated gym counts and role arrays

## Usage Examples

### Example 1: Bulk Workout Access Validation

```typescript
import { BulkPermissionService } from '@/server/services/permission/bulkPermissionService';

const bulkService = new BulkPermissionService();

// Check if multiple members can access a workout
const memberIds = ['member1', 'member2', 'member3'];
const workoutId = 'workout_123';
const gymId = 'gym_456';

const results = await bulkService.validateBulkUserPermissions(
    memberIds,
    'workout',
    workoutId,
    'read',
    gymId
);

// Process results
results.forEach(result => {
    console.log(`${result.userId}: ${result.hasPermission ? 'Allowed' : 'Denied'}`);
});
```

### Example 2: Admin Dashboard Permission Summary

```typescript
// Get permission summaries for admin dashboard
const userIds = ['user1', 'user2', 'user3'];
const gymId = 'gym_123';

const summaries = await bulkService.getBulkUserPermissionSummaries(userIds, gymId);

summaries.forEach(summary => {
    console.log(`User ${summary.userId}:`);
    console.log(`  Platform Role: ${summary.platformRole}`);
    console.log(`  Gym Count: ${summary.gymCount}`);
    console.log(`  Permissions: ${summary.effectivePermissions.length}`);
});
```

### Example 3: Cross-Gym Operation Validation

```typescript
// Validate cross-gym member transfer permissions
const adminId = 'admin_123';
const sourceGyms = ['gym1', 'gym2'];
const targetGyms = ['gym3', 'gym4'];

const canTransfer = await bulkService.validateBulkCrossGymPermissions(
    adminId,
    sourceGyms,
    targetGyms,
    'transfer_member'
);

if (canTransfer) {
    console.log('✅ Admin can perform cross-gym transfers');
} else {
    console.log('❌ Insufficient permissions for cross-gym transfers');
}
```

## Cache Management

### 1. Permission Cache Refresh

After role changes, refresh the materialized view to ensure consistency:

```typescript
// After role assignments/changes
await bulkPermissionService.refreshPermissionCache();
```

### 2. Automatic Cache Invalidation

The system includes hooks for automatic cache invalidation:

```typescript
// Triggered automatically on role changes
export async function onRoleChange(userId: string, gymId: string) {
    await bulkPermissionService.refreshPermissionCache();
    // Invalidate Redis cache if using CachedPermissionService
    await permissionCache.invalidateUserPermissions(userId);
}
```

## Monitoring and Metrics

### 1. Query Performance Monitoring

Monitor the performance of permission queries:

```sql
-- Check index usage
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
AND indexname LIKE 'idx_%permission%'
ORDER BY idx_scan DESC;

-- Check materialized view refresh performance
SELECT schemaname, matviewname, n_tup_ins, n_tup_upd, n_tup_del
FROM pg_stat_user_tables
WHERE schemaname = 'public'
AND relname = 'user_permission_summary';
```

### 2. Application Metrics

Track permission validation performance in the application:

```typescript
// Example metrics collection
const startTime = Date.now();
const results = await bulkService.validateBulkUserPermissions(userIds, ...);
const duration = Date.now() - startTime;

console.log(`Bulk permission check: ${userIds.length} users in ${duration}ms`);
```

## Best Practices

### 1. Use Bulk Operations When Possible

- **Do**: Use bulk methods for multiple permission checks
- **Don't**: Loop through individual permission checks

### 2. Leverage Database Functions

- **Do**: Use database functions for complex validation logic
- **Don't**: Implement complex logic in application code when database functions are available

### 3. Keep Materialized Views Fresh

- **Do**: Refresh materialized views after role changes
- **Don't**: Let materialized views become stale

### 4. Monitor Index Usage

- **Do**: Regularly check index usage statistics
- **Don't**: Create indexes without monitoring their effectiveness

## Migration and Deployment

### 1. Database Migration

The optimizations are applied through the migration:
```bash
npx prisma migrate deploy
```

### 2. Gradual Rollout

1. Deploy database optimizations
2. Update application code to use bulk operations
3. Monitor performance improvements
4. Gradually migrate existing code to use optimized methods

### 3. Rollback Plan

If issues arise:
1. Revert application code changes
2. Keep database optimizations (they don't break existing functionality)
3. Investigate and fix issues
4. Re-deploy optimized code

## Conclusion

These optimizations provide significant performance improvements for permission validation:

- **Reduced database load**: Fewer queries through bulk operations
- **Faster response times**: Optimized indexes and materialized views
- **Better scalability**: Efficient handling of large datasets
- **Improved user experience**: Faster permission checks in the UI

The optimizations are backward compatible and can be adopted gradually while maintaining existing functionality.