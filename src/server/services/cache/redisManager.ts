import { createClient, RedisClientType } from 'redis';

// Import Upstash Redis with type assertion to avoid module resolution issues
let Redis: any = null;
let upstashAvailable = false;

try {
    Redis = require('@upstash/redis').Redis;
    upstashAvailable = true;
} catch (error) {
    // Upstash Redis not available, will use fallback mode
    console.warn('Upstash Redis module not available, using fallback mode');
    upstashAvailable = false;
}

/**
 * Redis connection configuration interface
 */
export interface RedisConfig {
    host?: string;
    port?: number;
    password?: string;
    db?: number;
    url?: string;
    retryDelayOnFailover?: number;
    maxRetriesPerRequest?: number;
    lazyConnect?: boolean;
    connectTimeout?: number;
    commandTimeout?: number;
}

/**
 * Redis connection result interface
 */
export interface RedisConnectionResult {
    success: boolean;
    client?: RedisClientType | any;
    error?: Error;
    fallbackMode: boolean;
    connectionType: 'standard' | 'upstash' | 'none';
}

/**
 * Redis health status interface
 */
export interface RedisHealthStatus {
    connected: boolean;
    lastConnectionAttempt: Date;
    connectionError?: string;
    latency?: number;
    memoryUsage?: number;
    connectionType: 'standard' | 'upstash' | 'none';
    uptime?: number;
}

/**
 * Configuration validation result interface
 */
export interface ConfigValidationResult {
    isValid: boolean;
    missingVariables: string[];
    invalidVariables: string[];
    errors: string[];
    warnings: string[];
}

/**
 * Redis Connection Manager
 * 
 * Provides centralized Redis connection management with:
 * - Automatic connection initialization and health checking
 * - Environment variable validation
 * - Graceful error handling with fallback behavior
 * - Support for both standard Redis and Upstash Redis
 * - Connection retry logic and monitoring
 */
export class RedisConnectionManager {
    private client: RedisClientType | any | null = null;
    private isConnected = false;
    private isUpstash = false;
    private connectionType: 'standard' | 'upstash' | 'none' = 'none';
    private lastConnectionAttempt: Date = new Date();
    private connectionError?: string;
    private retryCount = 0;
    private maxRetries = 3;
    private retryDelay = 1000; // 1 second
    private healthCheckInterval?: NodeJS.Timeout;
    private readonly logger = console; // Can be replaced with proper logger

    constructor(private config?: RedisConfig) {
        // Validate configuration on initialization
        const validation = this.validateRedisConfig();
        if (!validation.isValid) {
            this.logger.warn('Redis configuration validation failed:', {
                missingVariables: validation.missingVariables,
                errors: validation.errors
            });
        }
    }

    /**
     * Initialize Redis connection with proper error handling
     */
    async initializeConnection(): Promise<RedisConnectionResult> {
        this.lastConnectionAttempt = new Date();
        this.connectionError = undefined;

        try {
            // Determine connection type based on environment variables
            if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN && upstashAvailable && Redis) {
                return await this.initializeUpstashConnection();
            } else if (process.env.REDIS_URL || this.config?.url || this.config?.host) {
                // Use standard Redis if REDIS_URL is set or config is provided
                return await this.initializeStandardConnection();
            } else {
                this.logger.warn('No Redis configuration found, running in fallback mode');
                return {
                    success: false,
                    error: new Error('No Redis configuration provided'),
                    fallbackMode: true,
                    connectionType: 'none'
                };
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.connectionError = errorMessage;

            this.logger.error('Redis connection initialization failed:', {
                error: errorMessage,
                retryCount: this.retryCount,
                connectionType: this.connectionType
            });

            return {
                success: false,
                error: error instanceof Error ? error : new Error(errorMessage),
                fallbackMode: true,
                connectionType: this.connectionType
            };
        }
    }

    /**
     * Initialize Upstash Redis connection
     */
    private async initializeUpstashConnection(): Promise<RedisConnectionResult> {
        try {
            if (!Redis) {
                throw new Error('Upstash Redis module not available');
            }

            this.isUpstash = true;
            this.connectionType = 'upstash';

            this.client = new Redis({
                url: process.env.UPSTASH_REDIS_REST_URL!,
                token: process.env.UPSTASH_REDIS_REST_TOKEN!,
            });

            // Test connection with ping
            await this.client.ping();

            this.isConnected = true;
            this.retryCount = 0;

            this.logger.info('Upstash Redis connection established successfully');

            // Start health monitoring
            this.startHealthMonitoring();

            return {
                success: true,
                client: this.client,
                fallbackMode: false,
                connectionType: 'upstash'
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Upstash connection failed';
            this.connectionError = errorMessage;

            this.logger.error('Upstash Redis connection failed:', {
                error: errorMessage,
                url: process.env.UPSTASH_REDIS_REST_URL ? 'configured' : 'missing'
            });

            throw error;
        }
    }

    /**
     * Initialize standard Redis connection
     */
    private async initializeStandardConnection(): Promise<RedisConnectionResult> {
        try {
            this.isUpstash = false;
            this.connectionType = 'standard';

            const redisConfig = this.buildRedisConfig();

            this.client = createClient(redisConfig);

            // Set up event handlers
            this.setupEventHandlers();

            // Connect to Redis
            await (this.client as RedisClientType).connect();

            // Test connection with ping
            await (this.client as RedisClientType).ping();

            this.isConnected = true;
            this.retryCount = 0;

            this.logger.info('Standard Redis connection established successfully', {
                host: redisConfig.socket?.host || 'localhost',
                port: redisConfig.socket?.port || 6379
            });

            // Start health monitoring
            this.startHealthMonitoring();

            return {
                success: true,
                client: this.client,
                fallbackMode: false,
                connectionType: 'standard'
            };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Standard Redis connection failed';
            this.connectionError = errorMessage;

            this.logger.error('Standard Redis connection failed:', {
                error: errorMessage,
                config: this.sanitizeConfig(this.buildRedisConfig())
            });

            throw error;
        }
    }

    /**
     * Build Redis configuration from environment variables and constructor config
     */
    private buildRedisConfig(): any {
        const url = this.config?.url || process.env.REDIS_URL;

        if (url) {
            return {
                url,
                socket: {
                    reconnectStrategy: (retries: number) => Math.min(retries * this.retryDelay, 5000),
                    connectTimeout: this.config?.connectTimeout || 10000,
                    commandTimeout: this.config?.commandTimeout || 5000
                },
                retryDelayOnFailover: this.config?.retryDelayOnFailover || 100,
                maxRetriesPerRequest: this.config?.maxRetriesPerRequest || this.maxRetries,
                lazyConnect: this.config?.lazyConnect || false
            };
        }

        return {
            socket: {
                host: this.config?.host || process.env.REDIS_HOST || 'localhost',
                port: this.config?.port || parseInt(process.env.REDIS_PORT || '6379'),
                reconnectStrategy: (retries: number) => Math.min(retries * this.retryDelay, 5000),
                connectTimeout: this.config?.connectTimeout || 10000,
                commandTimeout: this.config?.commandTimeout || 5000
            },
            password: this.config?.password || process.env.REDIS_PASSWORD,
            database: this.config?.db || parseInt(process.env.REDIS_DB || '0'),
            retryDelayOnFailover: this.config?.retryDelayOnFailover || 100,
            maxRetriesPerRequest: this.config?.maxRetriesPerRequest || this.maxRetries,
            lazyConnect: this.config?.lazyConnect || false
        };
    }

    /**
     * Set up event handlers for standard Redis client
     */
    private setupEventHandlers(): void {
        if (!this.client || this.isUpstash) return;

        const client = this.client as RedisClientType;

        client.on('error', (error) => {
            this.connectionError = error.message;
            this.isConnected = false;
            this.logger.error('Redis client error:', {
                error: error.message,
                stack: error.stack
            });
        });

        client.on('connect', () => {
            this.logger.info('Redis client connected');
            this.isConnected = true;
            this.connectionError = undefined;
            this.retryCount = 0;
        });

        client.on('disconnect', () => {
            this.logger.warn('Redis client disconnected');
            this.isConnected = false;
        });

        client.on('reconnecting', () => {
            this.logger.info('Redis client reconnecting...');
            this.retryCount++;
        });

        client.on('ready', () => {
            this.logger.info('Redis client ready');
            this.isConnected = true;
        });
    }

    /**
     * Check Redis connection health with retry logic
     */
    async checkConnectionHealth(): Promise<boolean> {
        if (!this.client) {
            return false;
        }

        try {
            const start = Date.now();

            if (this.isUpstash) {
                await this.client.ping();
            } else {
                await (this.client as RedisClientType).ping();
            }

            const latency = Date.now() - start;

            if (!this.isConnected) {
                this.isConnected = true;
                this.connectionError = undefined;
                this.logger.info('Redis connection health check passed', { latency });
            }

            return true;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Health check failed';
            this.connectionError = errorMessage;
            this.isConnected = false;

            this.logger.warn('Redis health check failed:', {
                error: errorMessage,
                connectionType: this.connectionType
            });

            return false;
        }
    }

    /**
     * Get Redis client instance with connection validation
     */
    getClient(): RedisClientType | any | null {
        if (!this.isConnected || !this.client) {
            this.logger.warn('Redis client requested but not connected');
            return null;
        }

        return this.client;
    }

    /**
     * Check if Redis is connected and available
     */
    isRedisConnected(): boolean {
        return this.isConnected && this.client !== null;
    }

    /**
     * Handle connection failures gracefully
     */
    handleConnectionFailure(error: Error): void {
        this.connectionError = error.message;
        this.isConnected = false;

        this.logger.error('Redis connection failure handled:', {
            error: error.message,
            retryCount: this.retryCount,
            maxRetries: this.maxRetries,
            willRetry: this.retryCount < this.maxRetries
        });

        // Attempt reconnection if under retry limit
        if (this.retryCount < this.maxRetries) {
            setTimeout(() => {
                this.logger.info(`Attempting Redis reconnection (${this.retryCount + 1}/${this.maxRetries})`);
                this.initializeConnection().catch((retryError) => {
                    this.logger.error('Redis reconnection attempt failed:', retryError);
                });
            }, this.retryDelay * Math.pow(2, this.retryCount)); // Exponential backoff
        } else {
            this.logger.error('Max Redis reconnection attempts reached, switching to fallback mode');
        }
    }

    /**
     * Validate Redis environment configuration
     */
    validateRedisConfig(): ConfigValidationResult {
        const result: ConfigValidationResult = {
            isValid: true,
            missingVariables: [],
            invalidVariables: [],
            errors: [],
            warnings: []
        };

        // Check for Upstash configuration
        const hasUpstashUrl = !!process.env.UPSTASH_REDIS_REST_URL;
        const hasUpstashToken = !!process.env.UPSTASH_REDIS_REST_TOKEN;

        // Check for standard Redis configuration
        const hasRedisUrl = !!process.env.REDIS_URL;
        const hasRedisHost = !!process.env.REDIS_HOST;
        const hasConfigUrl = !!this.config?.url;
        const hasConfigHost = !!this.config?.host;

        // Validate Upstash configuration
        if (hasUpstashUrl && !hasUpstashToken) {
            result.missingVariables.push('UPSTASH_REDIS_REST_TOKEN');
            result.errors.push('UPSTASH_REDIS_REST_URL is set but UPSTASH_REDIS_REST_TOKEN is missing');
            result.isValid = false;
        }

        if (!hasUpstashUrl && hasUpstashToken) {
            result.missingVariables.push('UPSTASH_REDIS_REST_URL');
            result.errors.push('UPSTASH_REDIS_REST_TOKEN is set but UPSTASH_REDIS_REST_URL is missing');
            result.isValid = false;
        }

        // Check if any Redis configuration is available
        const hasAnyRedisConfig = hasUpstashUrl || hasRedisUrl || hasRedisHost || hasConfigUrl || hasConfigHost;

        if (!hasAnyRedisConfig) {
            result.missingVariables.push('REDIS_URL or REDIS_HOST or UPSTASH_REDIS_REST_URL');
            result.errors.push('No Redis configuration found. Please set REDIS_URL, REDIS_HOST, or Upstash credentials');
            result.isValid = false;
        }

        // Validate Redis URL format if provided
        if (hasRedisUrl) {
            try {
                new URL(process.env.REDIS_URL!);
            } catch {
                result.invalidVariables.push('REDIS_URL');
                result.errors.push('REDIS_URL format is invalid');
                result.isValid = false;
            }
        }

        // Validate Redis port if provided
        if (process.env.REDIS_PORT) {
            const port = parseInt(process.env.REDIS_PORT);
            if (isNaN(port) || port < 1 || port > 65535) {
                result.invalidVariables.push('REDIS_PORT');
                result.errors.push('REDIS_PORT must be a valid port number (1-65535)');
                result.isValid = false;
            }
        }

        // Validate Redis database number if provided
        if (process.env.REDIS_DB) {
            const db = parseInt(process.env.REDIS_DB);
            if (isNaN(db) || db < 0 || db > 15) {
                result.invalidVariables.push('REDIS_DB');
                result.errors.push('REDIS_DB must be a valid database number (0-15)');
                result.isValid = false;
            }
        }

        // Add warnings for missing optional configuration
        if (hasAnyRedisConfig && !process.env.REDIS_PASSWORD && !hasUpstashToken) {
            result.warnings.push('REDIS_PASSWORD is not set - ensure Redis server does not require authentication');
        }

        return result;
    }

    /**
     * Get detailed health status
     */
    async getHealthStatus(): Promise<RedisHealthStatus> {
        const baseStatus: RedisHealthStatus = {
            connected: this.isConnected,
            lastConnectionAttempt: this.lastConnectionAttempt,
            connectionError: this.connectionError,
            connectionType: this.connectionType
        };

        if (!this.client || !this.isConnected) {
            return baseStatus;
        }

        try {
            // Measure latency
            const start = Date.now();
            if (this.isUpstash) {
                await this.client.ping();
            } else {
                await (this.client as RedisClientType).ping();
            }
            baseStatus.latency = Date.now() - start;

            // Get memory usage and uptime for standard Redis
            if (!this.isUpstash) {
                try {
                    const info = await (this.client as RedisClientType).info('memory');
                    const memoryMatch = info.match(/used_memory:(\d+)/);
                    if (memoryMatch && memoryMatch[1]) {
                        baseStatus.memoryUsage = parseInt(memoryMatch[1]);
                    }

                    const serverInfo = await (this.client as RedisClientType).info('server');
                    const uptimeMatch = serverInfo.match(/uptime_in_seconds:(\d+)/);
                    if (uptimeMatch && uptimeMatch[1]) {
                        baseStatus.uptime = parseInt(uptimeMatch[1]);
                    }
                } catch (infoError) {
                    // Info commands might not be available in all Redis configurations
                    this.logger.warn('Could not retrieve Redis info:', infoError);
                }
            }

        } catch (error) {
            baseStatus.connected = false;
            baseStatus.connectionError = error instanceof Error ? error.message : 'Health check failed';
        }

        return baseStatus;
    }

    /**
     * Start periodic health monitoring
     */
    private startHealthMonitoring(): void {
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
        }

        this.healthCheckInterval = setInterval(async () => {
            await this.checkConnectionHealth();
        }, 30000); // Check every 30 seconds
    }

    /**
     * Stop health monitoring
     */
    private stopHealthMonitoring(): void {
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
            this.healthCheckInterval = undefined;
        }
    }

    /**
     * Disconnect from Redis and cleanup resources
     */
    async disconnect(): Promise<void> {
        this.stopHealthMonitoring();

        if (this.client && this.isConnected) {
            try {
                if (this.isUpstash) {
                    // Upstash doesn't need explicit disconnection
                    this.logger.info('Upstash Redis connection closed');
                } else {
                    await (this.client as RedisClientType).disconnect();
                    this.logger.info('Standard Redis connection closed');
                }
            } catch (error) {
                this.logger.error('Error during Redis disconnection:', error);
            }
        }

        this.client = null;
        this.isConnected = false;
        this.connectionError = undefined;
    }

    /**
     * Sanitize configuration for logging (remove sensitive data)
     */
    private sanitizeConfig(config: any): any {
        const sanitized = { ...config };
        if (sanitized.password) {
            sanitized.password = '***';
        }
        if (sanitized.socket?.password) {
            sanitized.socket.password = '***';
        }
        return sanitized;
    }

    /**
     * Get connection statistics
     */
    getConnectionStats(): {
        isConnected: boolean;
        connectionType: string;
        retryCount: number;
        lastConnectionAttempt: Date;
        connectionError?: string;
    } {
        return {
            isConnected: this.isConnected,
            connectionType: this.connectionType,
            retryCount: this.retryCount,
            lastConnectionAttempt: this.lastConnectionAttempt,
            connectionError: this.connectionError
        };
    }
}

// Singleton instance
let redisManagerInstance: RedisConnectionManager | null = null;

/**
 * Get singleton instance of Redis connection manager
 */
export function getRedisManager(config?: RedisConfig): RedisConnectionManager {
    if (!redisManagerInstance) {
        redisManagerInstance = new RedisConnectionManager(config);
    }
    return redisManagerInstance;
}

/**
 * Initialize Redis connection manager
 */
export async function initializeRedisManager(config?: RedisConfig): Promise<RedisConnectionResult> {
    const manager = getRedisManager(config);
    return await manager.initializeConnection();
}

/**
 * Cleanup Redis connection manager
 */
export async function cleanupRedisManager(): Promise<void> {
    if (redisManagerInstance) {
        await redisManagerInstance.disconnect();
        redisManagerInstance = null;
    }
}