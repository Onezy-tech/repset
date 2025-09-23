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
        'gym.pairCode.getPairCode': 30000, // 30 seconds for pair code generation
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
        console.warn('[Timeout] Using extended timeout for unknown operation');
        return 30000; // 30 seconds for unknown operations
    }

    const timeout = config.operationTimeouts[operation] ?? config.defaultTimeout;
    console.log(`[Timeout] Operation '${operation}' using timeout: ${timeout}ms`);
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
    ];
    return slowOperations.includes(operation);
}