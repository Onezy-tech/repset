/**
 * Bulk Permission Operation Examples
 * 
 * This file demonstrates how to use the optimized bulk permission validation
 * methods for improved performance in scenarios with multiple users or resources.
 */

import { GymRole } from '@/types/types';
import { BulkPermissionService } from '../bulkPermissionService';
import { PermissionService } from '../permissionService';

/**
 * Example: Bulk validate workout access for multiple members
 * 
 * This is useful when displaying a list of workouts and need to check
 * which ones each user can access.
 */
export async function validateWorkoutAccessForMembers() {
    const bulkService = new BulkPermissionService();

    // Scenario: Check if multiple members can access a specific workout
    const memberIds = ['member1', 'member2', 'member3', 'member4'];
    const workoutId = 'workout_123';
    const gymId = 'gym_456';

    const results = await bulkService.validateBulkUserPermissions(
        memberIds,
        'workout',
        workoutId,
        'read',
        gymId
    );

    results.forEach(result => {
        });

    return results;
}

/**
 * Example: Bulk validate member access to multiple workouts
 * 
 * This is useful when a member wants to access their workout library
 * and we need to check permissions for each workout.
 */
export async function validateMemberWorkoutLibrary() {
    const bulkService = new BulkPermissionService();

    // Scenario: Check if a member can access multiple workouts
    const memberId = 'member_123';
    const workoutIds = ['workout1', 'workout2', 'workout3', 'workout4', 'workout5'];
    const gymId = 'gym_456';

    const results = await bulkService.validateBulkResourcePermissions(
        memberId,
        'workout',
        workoutIds,
        'read',
        gymId
    );

    results.forEach(result => {
        console.log(`Workout ${result.resourceId}: ${result.hasPermission ? 'Accessible' : 'Not Accessible'}`);
    });

    // Filter accessible workouts
    const accessibleWorkouts = results
        .filter(result => result.hasPermission)
        .map(result => result.resourceId);

    return { results, accessibleWorkouts };
}

/**
 * Example: Bulk validate admin permissions across multiple gyms
 * 
 * This is useful for platform administrators who need to manage
 * multiple gyms and need to check their permissions in each.
 */
export async function validateAdminGymAccess() {
    const bulkService = new BulkPermissionService();

    // Scenario: Check admin permissions across multiple gyms
    const adminId = 'admin_123';
    const gymIds = ['gym1', 'gym2', 'gym3', 'gym4', 'gym5'];
    const requiredRole = GymRole.ADMIN;

    const results = await bulkService.validateBulkGymPermissions(
        adminId,
        gymIds,
        requiredRole
    );

    results.forEach(result => {
        const roleInfo = result.userRole ? ` (${result.userRole})` : '';
        console.log(`Gym ${result.gymId}: ${result.hasPermission ? 'Access Granted' : 'Access Denied'}${roleInfo}`);
    });

    // Get manageable gyms
    const manageableGyms = results
        .filter(result => result.hasPermission)
        .map(result => result.gymId);

    return { results, manageableGyms };
}

/**
 * Example: Bulk validate cross-gym member transfer permissions
 * 
 * This is useful when an admin wants to transfer members between gyms
 * and needs to verify they have permissions in both source and target gyms.
 */
export async function validateCrossGymMemberTransfer() {
    const bulkService = new BulkPermissionService();

    // Scenario: Validate permissions for cross-gym member transfers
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
        console.log('Cross-gym member transfer is allowed');
    } else {
        console.log('Cross-gym member transfer is not allowed');
        // Get detailed permissions for troubleshooting
        const allGyms = [...sourceGyms, ...targetGyms];
        const gymPermissions = await bulkService.validateBulkGymPermissions(
            adminId,
            allGyms,
            GymRole.ADMIN
        );

        gymPermissions.forEach(result => {
            console.log(`Gym ${result.gymId}: ${result.hasPermission ? 'Admin Access' : 'No Admin Access'} (${result.userRole || 'No Role'})`);
        });
    }

    return canTransfer;
}

/**
 * Example: Get permission summaries for multiple users efficiently
 * 
 * This is useful for admin dashboards that need to display user permissions
 * and roles across multiple users at once.
 */
export async function getUserPermissionDashboard() {
    const bulkService = new BulkPermissionService();

    // Scenario: Get permission summaries for admin dashboard
    const userIds = ['user1', 'user2', 'user3', 'user4', 'user5'];
    const gymId = 'gym_123'; // Optional: scope to specific gym

    const summaries = await bulkService.getBulkUserPermissionSummaries(userIds, gymId);

    summaries.forEach(summary => {
        console.log(`User ${summary.userId} in gyms ${summary.gymIds.join(', ')}: Roles ${summary.gymRoles.join(', ') || 'None'}`);
    });

    return summaries;
}

/**
 * Example: Performance comparison between individual and bulk operations
 * 
 * This demonstrates the performance benefits of using bulk operations
 * versus individual permission checks.
 */
export async function performanceComparison() {
    const permissionService = new PermissionService();
    const bulkService = new BulkPermissionService();

    const userIds = Array.from({ length: 100 }, (_, i) => `user_${i}`);
    const resourceId = 'workout_123';
    const gymId = 'gym_456';

    // Individual operations (simulated - would be slower)
    console.time('Individual Operations');
    const individualResults = [];
    for (const userId of userIds.slice(0, 10)) { // Only test first 10 to avoid timeout
        try {
            const hasPermission = await permissionService.hasResourcePermission(
                userId,
                'workout',
                resourceId,
                'read'
            );
            individualResults.push({ userId, hasPermission });
        } catch (error) {
            individualResults.push({ userId, hasPermission: false });
        }
    }
    console.timeEnd('Individual Operations');

    // Bulk operations
    console.time('Bulk Operations');
    const bulkResults = await bulkService.validateBulkUserPermissions(
        userIds,
        'workout',
        resourceId,
        'read',
        gymId
    );
    console.timeEnd('Bulk Operations');

    return { individualResults, bulkResults };
}

/**
 * Example: Cache refresh after role changes
 * 
 * This shows how to refresh the permission cache after making role changes
 * to ensure consistency.
 */
export async function refreshPermissionCacheExample() {
    const bulkService = new BulkPermissionService();

    // Simulate role changes (this would be done by admin operations)
    // Refresh the materialized view to ensure cache consistency
    await bulkService.refreshPermissionCache();

    return true;
}

/**
 * Example: Find users with specific permissions for notifications
 * 
 * This is useful when you need to send notifications to all users
 * who have specific permissions in a gym.
 */
export async function findUsersForNotification() {
    const bulkService = new BulkPermissionService();

    // Scenario: Find all admins in a gym to notify about a policy change
    const gymId = 'gym_123';
    const requiredPermission = 'admin.manage';
    const limit = 50;

    const adminUserIds = await bulkService.getUsersWithPermission(
        gymId,
        requiredPermission,
        limit
    );

    adminUserIds.forEach(userId => {
        console.log(`Admin user ${userId} will receive notification`);
    });

    // This list can now be used to send targeted notifications
    return adminUserIds;
}

// Export all examples for easy testing
export const bulkOperationExamples = {
    validateWorkoutAccessForMembers,
    validateMemberWorkoutLibrary,
    validateAdminGymAccess,
    validateCrossGymMemberTransfer,
    getUserPermissionDashboard,
    performanceComparison,
    refreshPermissionCacheExample,
    findUsersForNotification
};

// Example usage
if (require.main === module) {
    // Run examples (commented out to avoid execution in production)
    // validateWorkoutAccessForMembers();
    // validateMemberWorkoutLibrary();
    // validateAdminGymAccess();
    // validateCrossGymMemberTransfer();
    // getUserPermissionDashboard();
    // performanceComparison();
    // refreshPermissionCacheExample();
    // findUsersForNotification();
}