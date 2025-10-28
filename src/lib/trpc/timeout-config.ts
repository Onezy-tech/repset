/**
 * Timeout configuration for tRPC operations
 */
export interface TimeoutConfig {
    defaultTimeout: number;
    operationTimeouts: Record<string, number>;
    retryStrategy: {
        maxRetries: number;
        backoffMultiplier: number;
        maxBackoffDelay: number;
    };
}

/**
 * Default timeout configuration
 */
export const DEFAULT_TIMEOUT_CONFIG: TimeoutConfig = {
    defaultTimeout: 20000, // 20 seconds (increased from 10s)
    operationTimeouts: {
        // Gym-related operations (potentially slower due to external APIs)
        'gym.getAll': 15000,
        'gym.getById': 12000,
        'gym.search': 20000,
        'gym.checkAccess': 8000,
        'gym.create.createMinimal': 30000, // 30 seconds for gym creation (includes DB transaction + email)
        'gym.create.create': 35000, // 35 seconds for full gym creation
        'gym.attendanceStats': 25000, // 25 seconds for attendance stats
        'gym.invites.getAll': 15000, // 15 seconds for invites
        'gym.my.getMyGyms': 12000, // 12 seconds for user's gyms

        // Admin/WhatsApp operations (potentially slower due to external services)
        'admin.whatsapp.getConnectionStatus': 30000, // 30 seconds for WhatsApp status check
        'admin.whatsapp.sendMessage': 20000,
        'admin.whatsapp.getBotStatus': 15000,

        // Platform queries (generally faster)
        'user.getProfile': 5000,
        'user.updateProfile': 8000,
        'subscription.getStatus': 6000,
        'subscription.update': 10000,

        // Workout operations
        'workout.create': 12000,
        'workout.update': 10000,
        'workout.getHistory': 8000,
        'workout.delete': 5000,

        // Exercise operations
        'exercise.search': 15000,
        'exercise.getById': 8000,
        'exercise.getAll': 20000,

        // Analytics and reporting (can be slower)
        'analytics.getStats': 25000,
        'analytics.generateReport': 30000,

        // Migration operations (AI processing can be very slow)
        'migration.processWithAI': 120000, // 2 minutes for AI processing
        'migration.generateSeed': 60000, // 1 minute for seed generation
        'migration.getDetailedById': 15000, // 15 seconds for detailed migration data
        'migration.getAllRequests': 20000, // 20 seconds for all requests
        'migration.getStats': 15000, // 15 seconds for migration stats
        'migration.updateStatus': 10000, // 10 seconds for status updates
        'migration.create': 15000, // 15 seconds for creating migration request
        'migration.addFiles': 30000, // 30 seconds for adding files

        // SuperAdmin operations (can be slower due to complex queries)
        'superAdmin.features.getAllFeatureDefinitions': 30000, // 30 seconds for feature definitions
        'superAdmin.getPlatformPlans.getAllPlatformPlans': 25000, // 25 seconds for platform plans
        'superAdmin.features.assignFeatureToPlan': 15000,
        'superAdmin.features.removeFeatureFromPlan': 15000,
        'superAdmin.features.bulkAssignFeaturesToPlan': 45000, // 45 seconds for bulk operations
        'superAdmin.features.bulkMoveFeaturesToPlan': 45000,
        'superAdmin.features.moveFeatureBetweenPlans': 20000,
        'superAdmin.features.updateFeatureDefinition': 15000,
        'superAdmin.features.createFeatureDefinition': 15000,
        'superAdmin.features.deleteFeatureDefinition': 15000,
        'superAdmin.features.getPlanFeatures': 20000,
        'superAdmin.features.getFeatureUsageAnalytics': 35000,
        'superAdmin.features.getPlanFeatureStatistics': 30000,
    },
    retryStrategy: {
        maxRetries: 3,
        backoffMultiplier: 2,
        maxBackoffDelay: 30000, // 30 seconds max delay
    },
};

/**
 * Get timeout for a specific operation
 */
export function getOperationTimeout(operation: string, config: TimeoutConfig = DEFAULT_TIMEOUT_CONFIG): number {
    // Handle unknown operations with a longer timeout
    if (operation === 'unknown') {
        return 30000; // 30 seconds for unknown operations
    }

    const timeout = config.operationTimeouts[operation] ?? config.defaultTimeout;
    return timeout;
}

/**
 * Check if an operation should have extended timeout
 */
export function isSlowOperation(operation: string): boolean {
    const slowOperations = [
        'gym.search',
        'exercise.search',
        'exercise.getAll',
        'analytics.getStats',
        'analytics.generateReport',
        'migration.processWithAI', // AI processing is inherently slow
        'migration.generateSeed',
        'migration.addFiles',
    ];
    return slowOperations.includes(operation);
}