/**
 * Example usage of permission decorators
 * This file demonstrates how to use the various permission decorators
 * in real-world scenarios
 */

import {
    CustomPermissionValidator,
    GymId,
    OwnerId,
    RequireCustomPermission,
    RequireGymRole,
    RequireMultiplePermissions,
    RequireOwnershipOrAdmin,
    RequirePermissions,
    RequirePlatformRole,
    RequiresPermissions,
    ResourceId,
    UserId
} from "@/server/decorators/permissionDecorators";
import { PermissionService } from "@/server/services/permission/permissionService";
import { PERMISSION_PATTERNS } from "@/server/utils/permissionHelpers";
import { GymRole, PlatformRole } from "@/types/types";

// Example service class using permission decorators
@RequiresPermissions(new PermissionService())
export class WorkoutService {
    /**
     * Example: Platform admin only method
     */
    @RequirePlatformRole(PlatformRole.ADMIN, {
        errorMessage: "Only platform administrators can manage system workouts"
    })
    async createSystemWorkout(
        @UserId userId: string,
        workoutData: { name: string; description: string }
    ) {
        // Implementation for creating system-wide workout templates
        return { id: 'workout-1', ...workoutData };
    }

    /**
     * Example: Gym admin method with custom context extraction
     */
    @RequireGymRole(GymRole.ADMIN, {
        contextExtractor: (args) => ({
            userId: args[0].userId,
            gymId: args[0].gymId
        })
    })
    async manageGymWorkouts(context: { userId: string; gymId: string }) {
        // Implementation for managing gym-specific workouts
        return { message: `Managing workouts for gym ${context.gymId}` };
    }

    /**
     * Example: Multiple permission requirements
     */
    @RequirePermissions([
        PERMISSION_PATTERNS.WORKOUT.CREATE,
        PERMISSION_PATTERNS.GYM.MANAGE_MEMBERS
    ], true) // Require ALL permissions
    async createWorkoutForMember(
        @UserId userId: string,
        @GymId gymId: string,
        @ResourceId memberId: string,
        workoutData: any
    ) {
        // Implementation for creating workouts for gym members
        return { workoutId: 'new-workout', memberId, gymId };
    }

    /**
     * Example: Ownership or admin access
     */
    @RequireOwnershipOrAdmin({
        errorMessage: "You can only modify your own workouts or must be an admin"
    })
    async updateWorkout(
        @UserId userId: string,
        @ResourceId workoutId: string,
        @OwnerId ownerId: string,
        @GymId gymId: string,
        updates: any
    ) {
        // Implementation for updating workouts
        return { workoutId, updates, updatedBy: userId };
    }

    /**
     * Example: Custom permission validation
     */
    @RequireCustomPermission(async (context, permissionService) => {
        // Custom logic: Allow if user is workout owner OR gym staff OR platform admin
        if (context.userId === context.ownerId) {
            return true;
        }

        if (context.gymId) {
            try {
                await permissionService.validateGymRole(context.userId, context.gymId, GymRole.STAFF);
                return true;
            } catch {
                // Not gym staff, check platform admin
            }
        }

        try {
            await permissionService.validatePlatformRole(context.userId, PlatformRole.ADMIN);
            return true;
        } catch {
            return false;
        }
    })
    async shareWorkout(
        @UserId userId: string,
        @ResourceId workoutId: string,
        @OwnerId ownerId: string,
        @GymId gymId: string,
        shareSettings: any
    ) {
        // Implementation for sharing workouts
        return { workoutId, shared: true, sharedBy: userId };
    }

    /**
     * Example: Multiple decorators combined
     */
    @RequireMultiplePermissions(
        RequirePlatformRole(PlatformRole.USER), // Must be authenticated user
        RequireGymRole(GymRole.MEMBER),         // Must be gym member
        RequirePermissions([PERMISSION_PATTERNS.WORKOUT.READ]) // Must have read permission
    )
    async viewWorkout(
        @UserId userId: string,
        @GymId gymId: string,
        @ResourceId workoutId: string
    ) {
        // Implementation for viewing workouts
        return { workoutId, viewedBy: userId, gym: gymId };
    }

    /**
     * Example: Development mode skip for testing
     */
    @RequirePlatformRole(PlatformRole.SUPERADMIN, {
        skipInDev: true, // Skip validation in development
        errorMessage: "This is a super admin only feature"
    })
    async dangerousSystemOperation(@UserId userId: string) {
        // Implementation for dangerous operations
        return { message: "Dangerous operation completed", performedBy: userId };
    }
}

// Example service with gym-specific operations
@RequiresPermissions(new PermissionService())
export class GymManagementService {
    /**
     * Example: Gym admin with specific permissions
     */
    @RequireGymRole(GymRole.ADMIN)
    @RequirePermissions([PERMISSION_PATTERNS.GYM.MANAGE_STAFF])
    async addStaffMember(
        @UserId adminUserId: string,
        @GymId gymId: string,
        staffData: { userId: string; role: GymRole }
    ) {
        // Implementation for adding staff members
        return {
            staffId: staffData.userId,
            gymId,
            role: staffData.role,
            addedBy: adminUserId
        };
    }

    /**
     * Example: Cross-gym operation requiring platform admin
     */
    @RequirePlatformRole(PlatformRole.ADMIN)
    async transferMemberBetweenGyms(
        @UserId adminUserId: string,
        memberId: string,
        fromGymId: string,
        toGymId: string
    ) {
        // Implementation for transferring members between gyms
        return {
            memberId,
            fromGym: fromGymId,
            toGym: toGymId,
            transferredBy: adminUserId
        };
    }

    /**
     * Example: Staff or admin access
     */
    @RequireGymRole(GymRole.STAFF) // Staff role includes admin via hierarchy
    async viewGymReports(
        @UserId userId: string,
        @GymId gymId: string,
        reportType: string
    ) {
        // Implementation for viewing gym reports
        return { reportType, gymId, requestedBy: userId };
    }
}

// Example service with resource-level permissions
@RequiresPermissions(new PermissionService())
export class MemberProfileService {
    /**
     * Example: Member can view own profile, staff can view any member profile
     */
    @RequireCustomPermission(async (context, permissionService) => {
        // Allow if viewing own profile
        if (context.userId === context.resourceId) {
            return true;
        }

        // Allow if gym staff or admin
        if (context.gymId) {
            try {
                await permissionService.validateGymRole(context.userId, context.gymId, GymRole.STAFF);
                return true;
            } catch {
                return false;
            }
        }

        return false;
    })
    async viewMemberProfile(
        @UserId userId: string,
        @ResourceId memberId: string,
        @GymId gymId: string
    ) {
        // Implementation for viewing member profiles
        return { memberId, viewedBy: userId, gym: gymId };
    }

    /**
     * Example: Only member can edit own profile
     */
    @RequireOwnershipOrAdmin()
    async updateMemberProfile(
        @UserId userId: string,
        @ResourceId memberId: string,
        @OwnerId profileOwnerId: string,
        profileUpdates: any
    ) {
        // Implementation for updating member profiles
        return { memberId, updates: profileUpdates, updatedBy: userId };
    }
}

// Example of advanced custom validator
const businessHoursValidator: CustomPermissionValidator = async (context, permissionService) => {
    const currentHour = new Date().getHours();
    const isBusinessHours = currentHour >= 6 && currentHour <= 22; // 6 AM to 10 PM

    if (!isBusinessHours) {
        // Outside business hours, require admin access
        try {
            if (context.gymId) {
                await permissionService.validateGymRole(context.userId, context.gymId, GymRole.ADMIN);
            } else {
                await permissionService.validatePlatformRole(context.userId, PlatformRole.ADMIN);
            }
            return true;
        } catch {
            return false;
        }
    }

    // During business hours, allow staff access
    if (context.gymId) {
        try {
            await permissionService.validateGymRole(context.userId, context.gymId, GymRole.STAFF);
            return true;
        } catch {
            return false;
        }
    }

    return false;
};

@RequiresPermissions(new PermissionService())
export class SchedulingService {
    /**
     * Example: Business hours validation
     */
    @RequireCustomPermission(businessHoursValidator, {
        errorMessage: "Class scheduling outside business hours requires admin approval"
    })
    async scheduleClass(
        @UserId userId: string,
        @GymId gymId: string,
        classData: any
    ) {
        // Implementation for scheduling classes
        return { classId: 'new-class', gymId, scheduledBy: userId };
    }
}

// Example of compile-time validation usage
export class TypeSafeService {
    private permissionService: PermissionService;

    constructor(permissionService: PermissionService) {
        this.permissionService = permissionService;
    }

    // Example method that uses compile-time validation
    async processRequest<T extends { userId: string }>(request: T) {
        // Use type guard to ensure we have permission service
        if (!CompileTimeValidation.hasPermissionService(this)) {
            throw new Error('Permission service required');
        }

        // Type-safe permission context extraction
        type ContextType = CompileTimeValidation.ExtractPermissionContext<typeof this.processRequest>;

        const context: ContextType = {
            userId: request.userId
        };

        // Process with type safety
        return { processed: true, context };
    }
}

// Export examples for documentation and testing
export {
    GymManagementService,
    MemberProfileService,
    SchedulingService,
    TypeSafeService, WorkoutService, businessHoursValidator
};
