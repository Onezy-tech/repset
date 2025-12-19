/**
 * Enhanced timeout configuration for workout API operations
 * Implements requirements 4.1, 4.2, 4.3 for better reliability
 */

export interface TimeoutConfig {
    defaultTimeout: number;
    operationTimeouts: Record<string, number>;
    retryStrategy: RetryConfig;
    adaptiveTimeout: AdaptiveTimeoutConfig;
    progressFeedback: ProgressFeedbackConfig;
}

export interface RetryConfig {
    maxRetries: number;
    backoffMultiplier: number;
    maxBackoffDelay: number;
    showProgressFeedback: boolean;
}

export interface AdaptiveTimeoutConfig {
    enabled: boolean;
    slowNetworkThreshold: number;
    slowNetworkMultiplier: number;
    networkSpeedSamples: number;
    adaptationEnabled: boolean;
}

export interface ProgressFeedbackConfig {
    showProgressAfter: number; // ms
    updateInterval: number; // ms
    showTimeoutWarning: number; // ms before timeout
    enableDetailedProgress: boolean;
}

export interface NetworkCondition {
    averageResponseTime: number;
    isSlowNetwork: boolean;
    adaptedTimeout: number;
    confidence: number;
}

/**
 * Enhanced timeout configuration with operation-specific values
 * Requirements: 4.1 - Increase default timeout to 20s and exercise listing to 25s
 * Requirements: 4.2 - Implement adaptive timeout behavior for slow network detection  
 * Requirements: 4.3 - Add operation-specific timeout configurations for different API calls
 */
export const ENHANCED_TIMEOUT_CONFIG: TimeoutConfig = {
    // Requirement 4.1: Increased default timeout to 20s
    defaultTimeout: 20000, // 20 seconds (increased from 15s)

    // Requirement 4.3: Operation-specific timeout configurations
    operationTimeouts: {
        // Exercise operations
        'workout.exercises.list': 25000, // 25s for paginated exercise listing (requirement 4.1)
        'workout.exercises.search': 30000, // 30s for filtered search operations
        'workout.exercises.getById': 15000, // 15s for single exercise fetch
        'workout.exercises.getFilterOptions': 12000, // 12s for filter options

        // Filter operations
        'workout.filters.muscles': 12000, // 12s for muscle list
        'workout.filters.equipment': 12000, // 12s for equipment list
        'workout.filters.bodyParts': 12000, // 12s for body parts list

        // Cache operations
        'workout.cache.get': 5000, // 5s for cache retrieval
        'workout.cache.set': 8000, // 8s for cache storage

        // Health check operations
        'workout.health.check': 10000, // 10s for health checks
        'workout.health.status': 8000, // 8s for status checks
    },

    // Enhanced retry strategy with progress feedback
    retryStrategy: {
        maxRetries: 4, // Increased retry attempts for better reliability
        backoffMultiplier: 1.5, // Gentler backoff for slow connections
        maxBackoffDelay: 60000, // 60s max delay for very slow networks
        showProgressFeedback: true, // Requirement 4.2: Progress indicators
    },

    // Requirement 4.2: Adaptive timeout behavior for slow network detection
    adaptiveTimeout: {
        enabled: true,
        slowNetworkThreshold: 5000, // 5s response time indicates slow network
        slowNetworkMultiplier: 1.8, // Increase timeouts by 80% for slow networks
        networkSpeedSamples: 5, // Sample last 5 requests for network speed
        adaptationEnabled: true,
    },

    // Requirement 4.2: Progress feedback configuration
    progressFeedback: {
        showProgressAfter: 2000, // Show progress after 2s
        updateInterval: 1000, // Update progress every 1s
        showTimeoutWarning: 5000, // Warn 5s before timeout
        enableDetailedProgress: true,
    },
};

/**
 * Network condition tracker for adaptive timeout behavior
 */
export class NetworkConditionTracker {
    private responseTimes: number[] = [];
    private readonly maxSamples: number;

    constructor(maxSamples: number = ENHANCED_TIMEOUT_CONFIG.adaptiveTimeout.networkSpeedSamples) {
        this.maxSamples = maxSamples;
    }

    /**
     * Record a response time sample
     */
    recordResponseTime(responseTime: number): void {
        this.responseTimes.push(responseTime);

        // Keep only the most recent samples
        if (this.responseTimes.length > this.maxSamples) {
            this.responseTimes.shift();
        }
    }

    /**
     * Get current network condition assessment
     */
    getNetworkCondition(): NetworkCondition {
        if (this.responseTimes.length === 0) {
            return {
                averageResponseTime: 0,
                isSlowNetwork: false,
                adaptedTimeout: ENHANCED_TIMEOUT_CONFIG.defaultTimeout,
                confidence: 0,
            };
        }

        const averageResponseTime = this.responseTimes.reduce((sum, time) => sum + time, 0) / this.responseTimes.length;
        const isSlowNetwork = averageResponseTime > ENHANCED_TIMEOUT_CONFIG.adaptiveTimeout.slowNetworkThreshold;

        const adaptedTimeout = isSlowNetwork
            ? Math.round(ENHANCED_TIMEOUT_CONFIG.defaultTimeout * ENHANCED_TIMEOUT_CONFIG.adaptiveTimeout.slowNetworkMultiplier)
            : ENHANCED_TIMEOUT_CONFIG.defaultTimeout;

        const confidence = Math.min(this.responseTimes.length / this.maxSamples, 1);

        return {
            averageResponseTime,
            isSlowNetwork,
            adaptedTimeout,
            confidence,
        };
    }

    /**
     * Reset network condition tracking
     */
    reset(): void {
        this.responseTimes = [];
    }

    /**
     * Get adaptive timeout for a specific operation
     */
    getAdaptiveTimeout(operation: string): number {
        const baseTimeout = ENHANCED_TIMEOUT_CONFIG.operationTimeouts[operation] || ENHANCED_TIMEOUT_CONFIG.defaultTimeout;

        if (!ENHANCED_TIMEOUT_CONFIG.adaptiveTimeout.enabled) {
            return baseTimeout;
        }

        const networkCondition = this.getNetworkCondition();

        if (networkCondition.isSlowNetwork && networkCondition.confidence > 0.6) {
            return Math.round(baseTimeout * ENHANCED_TIMEOUT_CONFIG.adaptiveTimeout.slowNetworkMultiplier);
        }

        return baseTimeout;
    }
}

/**
 * Progress feedback tracker for long-running operations
 */
export class ProgressTracker {
    private startTime: number = 0;
    private operation: string = '';
    private timeout: number = 0;
    private progressCallback?: (progress: ProgressUpdate) => void;
    private intervalId?: NodeJS.Timeout;

    /**
     * Start tracking progress for an operation
     */
    start(operation: string, timeout: number, callback?: (progress: ProgressUpdate) => void): void {
        this.startTime = Date.now();
        this.operation = operation;
        this.timeout = timeout;
        this.progressCallback = callback;

        // Start progress updates if callback is provided
        if (callback && ENHANCED_TIMEOUT_CONFIG.progressFeedback.enableDetailedProgress) {
            this.intervalId = setInterval(() => {
                this.updateProgress();
            }, ENHANCED_TIMEOUT_CONFIG.progressFeedback.updateInterval);
        }
    }

    /**
     * Stop tracking progress
     */
    stop(): void {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = undefined;
        }
    }

    /**
     * Update progress and call callback if needed
     */
    private updateProgress(): void {
        if (!this.progressCallback) return;

        const elapsed = Date.now() - this.startTime;
        const progress = Math.min(elapsed / this.timeout, 1);
        const remaining = Math.max(this.timeout - elapsed, 0);

        const isNearTimeout = remaining <= ENHANCED_TIMEOUT_CONFIG.progressFeedback.showTimeoutWarning;

        this.progressCallback({
            operation: this.operation,
            elapsed,
            remaining,
            progress,
            isNearTimeout,
            message: this.getProgressMessage(elapsed, remaining, isNearTimeout),
        });
    }

    /**
     * Generate progress message based on current state
     */
    private getProgressMessage(elapsed: number, remaining: number, isNearTimeout: boolean): string {
        if (isNearTimeout) {
            return `Operation taking longer than expected. ${Math.ceil(remaining / 1000)}s remaining...`;
        }

        if (elapsed > ENHANCED_TIMEOUT_CONFIG.progressFeedback.showProgressAfter) {
            return `Loading exercises... ${Math.ceil(elapsed / 1000)}s elapsed`;
        }

        return 'Loading exercises...';
    }
}

/**
 * Progress update interface for UI feedback
 */
export interface ProgressUpdate {
    operation: string;
    elapsed: number;
    remaining: number;
    progress: number; // 0-1
    isNearTimeout: boolean;
    message: string;
}

/**
 * Timeout utility functions
 */
export class TimeoutUtils {
    private static networkTracker = new NetworkConditionTracker();

    /**
     * Get timeout for a specific operation with adaptive behavior
     */
    static getTimeoutForOperation(operation: string): number {
        return this.networkTracker.getAdaptiveTimeout(operation);
    }

    /**
     * Record response time for network condition tracking
     */
    static recordResponseTime(responseTime: number): void {
        this.networkTracker.recordResponseTime(responseTime);
    }

    /**
     * Get current network condition
     */
    static getNetworkCondition(): NetworkCondition {
        return this.networkTracker.getNetworkCondition();
    }

    /**
     * Reset network condition tracking
     */
    static resetNetworkTracking(): void {
        this.networkTracker.reset();
    }

    /**
     * Create AbortSignal with adaptive timeout
     */
    static createAbortSignal(operation: string): AbortSignal {
        const timeout = this.getTimeoutForOperation(operation);
        return AbortSignal.timeout(timeout);
    }

    /**
     * Create progress tracker for an operation
     */
    static createProgressTracker(): ProgressTracker {
        return new ProgressTracker();
    }
}

/**
 * Export singleton instances for global use
 */
export const networkTracker = new NetworkConditionTracker();
export const timeoutUtils = TimeoutUtils;
