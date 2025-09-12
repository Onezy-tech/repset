import { prisma } from '@/db';
import { GymRole, PlatformRole } from '@/types/types';
import { getCachedPermissionService } from '../permission/cachedPermissionService';
import { getPermissionCache } from './permissionCache';

/**
 * Cache warming service for proactively loading frequently accessed permissions
 * Improves performance by pre-loading permissions before they're needed
 */
export class CacheWarmingService {
    private permissionService = getCachedPermissionService();
    private cache = getPermissionCache();

    // =====================================
    // Application Startup Warming
    // =====================================

    /**
     * Warm cache during application startup
     */
    async warmStartupCache(): Promise<void> {
        try {
            console.log('Starting cache warming process...');

            const startTime = Date.now();

            // Warm most active users' permissions
            await this.warmActiveUsersCache();

            // Warm frequently accessed gym permissions
            await this.warmPopularGymsCache();

            // Warm common platform permissions
            await this.warmCommonPlatformPermissions();

            const duration = Date.now() - startTime;
            console.log(`Cache warming completed in ${duration}ms`);
        } catch (error) {
            console.error('Error during startup cache warming:', error);
        }
    }

    /**
     * Warm cache for most active users (based on recent activity)
     */
    private async warmActiveUsersCache(): Promise<void> {
        try {
            // Get users who have been active in the last 24 hours
            // This is a simplified query - in production you'd track actual user activity
            const activeUsers = await prisma.user.findMany({
                where: {
                    updatedAt: {
                        gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
                    }
                },
                select: {
                    id: true,
                    platformRoles: true
                },
                take: 100 // Limit to top 100 active users
            });

            console.log(`Warming cache for ${activeUsers.length} active users`);

            for (const user of activeUsers) {
                await this.warmUserSessionCache(user.id);
            }
        } catch (error) {
            console.error('Error warming active users cache:', error);
        }
    }

    /**
     * Warm cache for popular gyms (based on member count)
     */
    private async warmPopularGymsCache(): Promise<void> {
        try {
            // Get gyms with the most members
            const popularGyms = await prisma.gym.findMany({
                where: {
                    status: 'ACTIVE'
                },
                select: {
                    id: true,
                    name: true,
                    _count: {
                        select: {
                            userRoles: true
                        }
                    }
                },
                orderBy: {
                    userRoles: {
                        _count: 'desc'
                    }
                },
                take: 20 // Top 20 gyms by member count
            });

            console.log(`Warming cache for ${popularGyms.length} popular gyms`);

            for (const gym of popularGyms) {
                await this.warmGymCache(gym.id);
            }
        } catch (error) {
            console.error('Error warming popular gyms cache:', error);
        }
    }

    /**
     * Warm common platform permissions
     */
    private async warmCommonPlatformPermissions(): Promise<void> {
        try {
            const commonPermissions = [
                'platform.read',
                'platform.write',
                'user.read',
                'user.write',
                'gym.read',
                'gym.create'
            ];

            // Get a sample of users with different platform roles
            const platformUsers = await prisma.user.findMany({
                select: {
                    id: true,
                    platformRoles: true
                },
                take: 50
            });

            console.log(`Warming platform permissions for ${platformUsers.length} users`);

            for (const user of platformUsers) {
                for (const permission of commonPermissions) {
                    // This will cache the result
                    await this.permissionService.hasPlatformPermission(user.id, permission);
                }

                // Warm platform role validations
                for (const role of Object.values(PlatformRole)) {
                    await this.permissionService.validatePlatformRole(user.id, role);
                }
            }
        } catch (error) {
            console.error('Error warming platform permissions:', error);
        }
    }

    // =====================================
    // User Session Warming
    // =====================================

    /**
     * Warm cache when user logs in
     */
    async warmUserSessionCache(userId: string): Promise<void> {
        try {
            // Get user's gym memberships
            const userRoles = await prisma.userRole.findMany({
                where: { userId },
                include: {
                    gym: {
                        select: {
                            id: true,
                            status: true
                        }
                    }
                }
            });

            const activeGymIds = userRoles
                .filter(role => role.gym.status === 'ACTIVE')
                .map(role => role.gymId);

            // Warm frequently accessed permissions
            await this.cache.warmFrequentPermissions(userId, activeGymIds);

            // Pre-load user permissions for each gym
            for (const gymId of activeGymIds) {
                await this.permissionService.getUserPermissions(userId, gymId);
            }

            // Pre-load platform permissions
            await this.permissionService.getUserPermissions(userId);

            // Warm common permission checks
            await this.warmCommonUserPermissions(userId, activeGymIds);
        } catch (error) {
            console.error(`Error warming user session cache for ${userId}:`, error);
        }
    }

    /**
     * Warm common permissions for a user
     */
    private async warmCommonUserPermissions(userId: string, gymIds: string[]): Promise<void> {
        const commonPermissions = [
            'workout.read',
            'workout.write',
            'member.read',
            'class.read',
            'attendance.read'
        ];

        // Warm platform permissions
        for (const permission of commonPermissions) {
            await this.permissionService.hasPlatformPermission(userId, permission);
        }

        // Warm gym permissions
        for (const gymId of gymIds) {
            for (const permission of commonPermissions) {
                await this.permissionService.hasGymPermission(userId, gymId, permission);
            }

            // Warm gym role validations
            for (const role of Object.values(GymRole)) {
                await this.permissionService.validateGymRole(userId, gymId, role);
            }
        }
    }

    // =====================================
    // Gym-Specific Warming
    // =====================================

    /**
     * Warm cache for a specific gym
     */
    async warmGymCache(gymId: string): Promise<void> {
        try {
            // Get gym members
            const gymMembers = await prisma.userRole.findMany({
                where: { gymId },
                select: {
                    userId: true,
                    role: true
                },
                take: 50 // Limit to avoid overwhelming the cache
            });

            console.log(`Warming cache for gym ${gymId} with ${gymMembers.length} members`);

            const commonPermissions = [
                'workout.read',
                'workout.write',
                'member.read',
                'class.read',
                'attendance.read'
            ];

            // Warm permissions for all members
            for (const member of gymMembers) {
                for (const permission of commonPermissions) {
                    await this.permissionService.hasGymPermission(member.userId, gymId, permission);
                }

                // Warm role validations
                for (const role of Object.values(GymRole)) {
                    await this.permissionService.validateGymRole(member.userId, gymId, role);
                }
            }
        } catch (error) {
            console.error(`Error warming gym cache for ${gymId}:`, error);
        }
    }

    // =====================================
    // Scheduled Warming
    // =====================================

    /**
     * Scheduled cache warming (run periodically)
     */
    async scheduledCacheWarming(): Promise<void> {
        try {
            console.log('Starting scheduled cache warming...');

            const startTime = Date.now();

            // Warm cache for recently active users
            await this.warmRecentlyActiveUsers();

            // Warm cache for upcoming classes/events
            await this.warmUpcomingEventsCache();

            // Refresh frequently accessed permissions
            await this.refreshHotCache();

            const duration = Date.now() - startTime;
            console.log(`Scheduled cache warming completed in ${duration}ms`);
        } catch (error) {
            console.error('Error during scheduled cache warming:', error);
        }
    }

    /**
     * Warm cache for recently active users
     */
    private async warmRecentlyActiveUsers(): Promise<void> {
        try {
            // Get users active in the last 4 hours
            const recentUsers = await prisma.user.findMany({
                where: {
                    updatedAt: {
                        gte: new Date(Date.now() - 4 * 60 * 60 * 1000) // Last 4 hours
                    }
                },
                select: { id: true },
                take: 50
            });

            for (const user of recentUsers) {
                await this.warmUserSessionCache(user.id);
            }
        } catch (error) {
            console.error('Error warming recently active users cache:', error);
        }
    }

    /**
     * Warm cache for upcoming events (classes, bookings, etc.)
     */
    private async warmUpcomingEventsCache(): Promise<void> {
        try {
            // This would warm cache for users who have upcoming classes or bookings
            // Implementation depends on your specific class/booking system

            // Example: Get users with classes in the next 2 hours
            const upcomingClasses = await prisma.class.findMany({
                where: {
                    startTime: {
                        gte: new Date(),
                        lte: new Date(Date.now() + 2 * 60 * 60 * 1000) // Next 2 hours
                    }
                },
                select: {
                    gymId: true,
                    registrations: {
                        select: { userId: true }
                    }
                }
            });

            for (const classItem of upcomingClasses) {
                // Warm gym cache
                await this.warmGymCache(classItem.gymId);

                // Warm attendee permissions
                for (const registration of classItem.registrations) {
                    await this.warmUserSessionCache(registration.userId);
                }
            }
        } catch (error) {
            console.error('Error warming upcoming events cache:', error);
        }
    }

    /**
     * Refresh frequently accessed cache entries
     */
    private async refreshHotCache(): Promise<void> {
        try {
            // Get cache statistics to identify hot keys
            const stats = await this.cache.getCacheStats();

            // This is a simplified implementation
            // In production, you'd track access patterns and refresh the most accessed keys

            console.log('Refreshing hot cache entries based on usage patterns');

            // Refresh common platform permissions for active users
            const activeUsers = await prisma.user.findMany({
                where: {
                    updatedAt: {
                        gte: new Date(Date.now() - 60 * 60 * 1000) // Last hour
                    }
                },
                select: { id: true },
                take: 20
            });

            for (const user of activeUsers) {
                // Refresh most common permissions
                await this.permissionService.hasPlatformPermission(user.id, 'workout.read');
                await this.permissionService.hasPlatformPermission(user.id, 'member.read');
            }
        } catch (error) {
            console.error('Error refreshing hot cache:', error);
        }
    }

    // =====================================
    // Cache Warming Strategies
    // =====================================

    /**
     * Intelligent cache warming based on usage patterns
     */
    async intelligentCacheWarming(): Promise<void> {
        try {
            // This would implement ML-based cache warming based on historical access patterns
            // For now, we'll use heuristics

            console.log('Starting intelligent cache warming...');

            // Warm based on time of day patterns
            const hour = new Date().getHours();

            if (hour >= 6 && hour <= 10) {
                // Morning rush - warm workout permissions
                await this.warmWorkoutPermissions();
            } else if (hour >= 17 && hour <= 21) {
                // Evening rush - warm class and attendance permissions
                await this.warmClassPermissions();
            } else {
                // Off-peak - warm admin permissions for staff
                await this.warmAdminPermissions();
            }
        } catch (error) {
            console.error('Error during intelligent cache warming:', error);
        }
    }

    /**
     * Warm workout-related permissions
     */
    private async warmWorkoutPermissions(): Promise<void> {
        const workoutPermissions = ['workout.read', 'workout.write', 'workout.delete'];

        const activeGyms = await prisma.gym.findMany({
            where: { status: 'ACTIVE' },
            select: { id: true },
            take: 10
        });

        for (const gym of activeGyms) {
            const members = await prisma.userRole.findMany({
                where: { gymId: gym.id },
                select: { userId: true },
                take: 20
            });

            for (const member of members) {
                for (const permission of workoutPermissions) {
                    await this.permissionService.hasGymPermission(member.userId, gym.id, permission);
                }
            }
        }
    }

    /**
     * Warm class-related permissions
     */
    private async warmClassPermissions(): Promise<void> {
        const classPermissions = ['class.read', 'class.book', 'attendance.read'];

        const activeGyms = await prisma.gym.findMany({
            where: { status: 'ACTIVE' },
            select: { id: true },
            take: 10
        });

        for (const gym of activeGyms) {
            const members = await prisma.userRole.findMany({
                where: { gymId: gym.id },
                select: { userId: true },
                take: 20
            });

            for (const member of members) {
                for (const permission of classPermissions) {
                    await this.permissionService.hasGymPermission(member.userId, gym.id, permission);
                }
            }
        }
    }

    /**
     * Warm admin permissions for staff
     */
    private async warmAdminPermissions(): Promise<void> {
        const adminPermissions = ['member.write', 'gym.manage', 'class.write'];

        const staffMembers = await prisma.userRole.findMany({
            where: {
                role: {
                    in: [GymRole.ADMIN, GymRole.STAFF]
                }
            },
            select: { userId: true, gymId: true },
            take: 50
        });

        for (const staff of staffMembers) {
            for (const permission of adminPermissions) {
                await this.permissionService.hasGymPermission(staff.userId, staff.gymId, permission);
            }
        }
    }

    // =====================================
    // Cache Warming Monitoring
    // =====================================

    /**
     * Monitor cache warming effectiveness
     */
    async monitorWarmingEffectiveness(): Promise<{
        warmingSuccess: boolean;
        hitRateImprovement: number;
        keysWarmed: number;
        errors: string[];
    }> {
        try {
            const beforeStats = await this.cache.getCacheStats();

            // Perform a small warming operation
            await this.warmRecentlyActiveUsers();

            const afterStats = await this.cache.getCacheStats();

            const hitRateImprovement = (afterStats?.hitRate ?? 0) - (beforeStats?.hitRate ?? 0);
            const keysWarmed = (afterStats?.totalKeys ?? 0) - (beforeStats?.totalKeys ?? 0);

            return {
                warmingSuccess: hitRateImprovement >= 0,
                hitRateImprovement,
                keysWarmed,
                errors: []
            };
        } catch (error) {
            return {
                warmingSuccess: false,
                hitRateImprovement: 0,
                keysWarmed: 0,
                errors: [error instanceof Error ? error.message : 'Unknown error']
            };
        }
    }
}

// =====================================
// Singleton and Factory
// =====================================

let cacheWarmingServiceInstance: CacheWarmingService | null = null;

/**
 * Get singleton instance of cache warming service
 */
export function getCacheWarmingService(): CacheWarmingService {
    if (!cacheWarmingServiceInstance) {
        cacheWarmingServiceInstance = new CacheWarmingService();
    }
    return cacheWarmingServiceInstance;
}

/**
 * Initialize cache warming service and start background warming
 */
export async function initializeCacheWarming(): Promise<void> {
    const service = getCacheWarmingService();

    // Warm startup cache
    await service.warmStartupCache();

    // Set up periodic warming (every 30 minutes)
    setInterval(async () => {
        try {
            await service.scheduledCacheWarming();
        } catch (error) {
            console.error('Error in scheduled cache warming:', error);
        }
    }, 30 * 60 * 1000); // 30 minutes

    // Set up intelligent warming (every 2 hours)
    setInterval(async () => {
        try {
            await service.intelligentCacheWarming();
        } catch (error) {
            console.error('Error in intelligent cache warming:', error);
        }
    }, 2 * 60 * 60 * 1000); // 2 hours
}