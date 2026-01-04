/**
 * OpenAI Service Layer
 * Provides centralized OpenAI API integration with error handling, rate limiting, and caching
 */

import OpenAI from 'openai';
import type {
    ChatCompletionRequest,
    ChatCompletionResponse,
    ChatCompletionServiceResponse,
    OpenAIModel,
    OpenAIServiceConfig,
    RateLimitInfo,
    StreamCompletionRequest,
    StreamServiceResponse
} from '../../types/openai';
import { openaiConfig } from '../env';
import {
    OpenAIAPIError,
    OpenAIRateLimitError,
    createOpenAIError
} from '../errors/openai-errors';
import { logger } from '../logger';
import { logOpenAIRequest } from '../monitoring/openai-logger';
import { openaiUsageTracker } from '../monitoring/openai-usage-tracker';

/**
 * Enhanced rate limiter with sliding window and burst handling
 */
class RateLimiter {
    private requestWindows: Map<number, number> = new Map(); // window -> count
    private tokenWindows: Map<number, number> = new Map(); // window -> tokens
    private readonly requestsPerMinute: number;
    private readonly tokensPerMinute: number;
    private readonly windowSizeMs = 10000; // 10-second windows for smoother rate limiting
    private readonly burstMultiplier = 1.5; // Allow 50% burst capacity

    constructor(requestsPerMinute: number, tokensPerMinute: number) {
        this.requestsPerMinute = requestsPerMinute;
        this.tokensPerMinute = tokensPerMinute;

        // Clean up old windows every 30 seconds
        setInterval(() => this.cleanupOldWindows(), 30000);
    }

    private getCurrentWindow(): number {
        return Math.floor(Date.now() / this.windowSizeMs);
    }

    private cleanupOldWindows(): void {
        const currentWindow = this.getCurrentWindow();
        const cutoffWindow = currentWindow - 6; // Keep last 6 windows (1 minute)

        const requestWindowsToDelete: number[] = [];
        this.requestWindows.forEach((_, window) => {
            if (window < cutoffWindow) {
                requestWindowsToDelete.push(window);
            }
        });
        requestWindowsToDelete.forEach(window => this.requestWindows.delete(window));

        const tokenWindowsToDelete: number[] = [];
        this.tokenWindows.forEach((_, window) => {
            if (window < cutoffWindow) {
                tokenWindowsToDelete.push(window);
            }
        });
        tokenWindowsToDelete.forEach(window => this.tokenWindows.delete(window));
    }

    private getRecentUsage(): { requests: number; tokens: number } {
        const currentWindow = this.getCurrentWindow();
        const windowsToCheck = 6; // Last 6 windows (1 minute)

        let totalRequests = 0;
        let totalTokens = 0;

        for (let i = 0; i < windowsToCheck; i++) {
            const window = currentWindow - i;
            totalRequests += this.requestWindows.get(window) || 0;
            totalTokens += this.tokenWindows.get(window) || 0;
        }

        return { requests: totalRequests, tokens: totalTokens };
    }

    canMakeRequest(estimatedTokens: number = 1000): boolean {
        const usage = this.getRecentUsage();
        const maxRequests = Math.floor(this.requestsPerMinute * this.burstMultiplier);
        const maxTokens = Math.floor(this.tokensPerMinute * this.burstMultiplier);

        return (
            usage.requests < maxRequests &&
            usage.tokens + estimatedTokens <= maxTokens
        );
    }

    recordRequest(tokensUsed: number): void {
        const currentWindow = this.getCurrentWindow();

        // Record request
        const currentRequests = this.requestWindows.get(currentWindow) || 0;
        this.requestWindows.set(currentWindow, currentRequests + 1);

        // Record tokens
        const currentTokens = this.tokenWindows.get(currentWindow) || 0;
        this.tokenWindows.set(currentWindow, currentTokens + tokensUsed);
    }

    getRateLimitInfo(): RateLimitInfo {
        const usage = this.getRecentUsage();
        const nextResetWindow = this.getCurrentWindow() + 1;
        const resetTime = new Date(nextResetWindow * this.windowSizeMs);

        return {
            requestsRemaining: Math.max(0, this.requestsPerMinute - usage.requests),
            tokensRemaining: Math.max(0, this.tokensPerMinute - usage.tokens),
            resetTime,
        };
    }

    getUsagePercentage(): { requests: number; tokens: number } {
        const usage = this.getRecentUsage();
        return {
            requests: Math.min(100, (usage.requests / this.requestsPerMinute) * 100),
            tokens: Math.min(100, (usage.tokens / this.tokensPerMinute) * 100),
        };
    }
}

/**
 * Enhanced cache with LRU eviction and smart TTL management
 */
class ResponseCache {
    private cache = new Map<string, {
        data: any;
        timestamp: number;
        ttl: number;
        accessCount: number;
        lastAccessed: number;
    }>();
    private readonly maxEntries = 200;
    private readonly defaultTTL = 300000; // 5 minutes
    private readonly maxTTL = 3600000; // 1 hour
    private readonly minTTL = 60000; // 1 minute

    constructor() {
        // Cleanup expired entries every 2 minutes
        setInterval(() => this.cleanupExpired(), 120000);
    }

    private generateKey(request: ChatCompletionRequest): string {
        // Create a cache key based on model, messages, and key parameters
        const keyData = {
            model: request.model,
            messages: request.messages,
            temperature: request.temperature || 0.7,
            maxTokens: request.maxTokens || 1000,
            topP: request.topP,
            frequencyPenalty: request.frequencyPenalty,
            presencePenalty: request.presencePenalty,
        };

        // Use a more efficient hash for the key
        const jsonStr = JSON.stringify(keyData);
        let hash = 0;
        for (let i = 0; i < jsonStr.length; i++) {
            const char = jsonStr.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return `openai_${hash.toString(36)}`;
    }

    private calculateSmartTTL(request: ChatCompletionRequest, response: ChatCompletionResponse): number {
        // Longer TTL for simpler requests that are likely to be repeated
        let ttl = this.defaultTTL;

        // Shorter messages might be repeated more often
        const messageLength = request.messages.reduce((sum, msg) => sum + msg.content.length, 0);
        if (messageLength < 100) {
            ttl = Math.min(this.maxTTL, ttl * 2);
        }

        // Lower temperature suggests more deterministic responses
        if ((request.temperature || 0.7) < 0.3) {
            ttl = Math.min(this.maxTTL, ttl * 1.5);
        }

        // Shorter responses might be more cacheable
        const responseLength = response.choices[0]?.message.content?.length || 0;
        if (responseLength < 200) {
            ttl = Math.min(this.maxTTL, ttl * 1.3);
        }

        return Math.max(this.minTTL, ttl);
    }

    private cleanupExpired(): void {
        const now = Date.now();
        const expiredKeys: string[] = [];

        this.cache.forEach((entry, key) => {
            if (now - entry.timestamp > entry.ttl) {
                expiredKeys.push(key);
            }
        });

        expiredKeys.forEach(key => this.cache.delete(key));

        if (expiredKeys.length > 0) {
            logger.debug(`Cleaned up ${expiredKeys.length} expired cache entries`);
        }
    }

    private evictLRU(): void {
        if (this.cache.size === 0) return;

        let oldestKey = '';
        let oldestTime = Date.now();

        // Find least recently used entry
        this.cache.forEach((entry, key) => {
            if (entry.lastAccessed < oldestTime) {
                oldestTime = entry.lastAccessed;
                oldestKey = key;
            }
        });

        if (oldestKey) {
            this.cache.delete(oldestKey);
        }
    }

    get(request: ChatCompletionRequest): ChatCompletionResponse | null {
        const key = this.generateKey(request);
        const entry = this.cache.get(key);

        if (!entry) return null;

        // Check if entry has expired
        if (Date.now() - entry.timestamp > entry.ttl) {
            this.cache.delete(key);
            return null;
        }

        // Update access statistics
        entry.accessCount++;
        entry.lastAccessed = Date.now();

        return entry.data;
    }

    set(request: ChatCompletionRequest, response: ChatCompletionResponse, customTTL?: number): void {
        // Don't cache streaming requests, user-specific content, or very long responses
        if (request.stream || request.user) return;

        const responseLength = response.choices[0]?.message.content?.length || 0;
        if (responseLength > 5000) return; // Don't cache very long responses

        const key = this.generateKey(request);
        const ttl = customTTL || this.calculateSmartTTL(request, response);

        // Evict entries if cache is full
        while (this.cache.size >= this.maxEntries) {
            this.evictLRU();
        }

        this.cache.set(key, {
            data: response,
            timestamp: Date.now(),
            ttl,
            accessCount: 1,
            lastAccessed: Date.now(),
        });
    }

    clear(): void {
        this.cache.clear();
    }

    getStats(): { size: number; hitRate: number; avgTTL: number } {
        const entries = Array.from(this.cache.values());
        const totalAccess = entries.reduce((sum, entry) => sum + entry.accessCount, 0);
        const avgTTL = entries.length > 0
            ? entries.reduce((sum, entry) => sum + entry.ttl, 0) / entries.length
            : 0;

        return {
            size: this.cache.size,
            hitRate: totalAccess > entries.length ? ((totalAccess - entries.length) / totalAccess) * 100 : 0,
            avgTTL: Math.round(avgTTL / 1000), // Convert to seconds
        };
    }
}

/**
 * Circuit breaker for handling API failures
 */
class CircuitBreaker {
    private failures = 0;
    private lastFailureTime = 0;
    private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
    private readonly failureThreshold = 5;
    private readonly recoveryTimeout = 60000; // 1 minute
    private readonly halfOpenMaxCalls = 3;
    private halfOpenCalls = 0;

    async execute<T>(operation: () => Promise<T>): Promise<T> {
        if (this.state === 'OPEN') {
            if (Date.now() - this.lastFailureTime > this.recoveryTimeout) {
                this.state = 'HALF_OPEN';
                this.halfOpenCalls = 0;
                logger.info('Circuit breaker transitioning to HALF_OPEN state');
            } else {
                throw new Error('Circuit breaker is OPEN - service temporarily unavailable');
            }
        }

        if (this.state === 'HALF_OPEN' && this.halfOpenCalls >= this.halfOpenMaxCalls) {
            throw new Error('Circuit breaker HALF_OPEN limit exceeded');
        }

        try {
            const result = await operation();
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    private onSuccess(): void {
        this.failures = 0;
        if (this.state === 'HALF_OPEN') {
            this.state = 'CLOSED';
            logger.info('Circuit breaker recovered - transitioning to CLOSED state');
        }
    }

    private onFailure(): void {
        this.failures++;
        this.lastFailureTime = Date.now();

        if (this.state === 'HALF_OPEN') {
            this.halfOpenCalls++;
        }

        if (this.failures >= this.failureThreshold) {
            this.state = 'OPEN';
            logger.warn(`Circuit breaker OPEN - ${this.failures} consecutive failures`);
        }
    }

    getState(): { state: string; failures: number; lastFailure: Date | null } {
        return {
            state: this.state,
            failures: this.failures,
            lastFailure: this.lastFailureTime > 0 ? new Date(this.lastFailureTime) : null,
        };
    }
}

/**
 * Performance metrics collector
 */
class PerformanceMetrics {
    private metrics = {
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        cacheHits: 0,
        totalTokensUsed: 0,
        totalCost: 0,
        avgResponseTime: 0,
        responseTimeSum: 0,
    };

    recordRequest(success: boolean, responseTime: number, tokensUsed: number = 0, fromCache: boolean = false): void {
        this.metrics.totalRequests++;
        this.metrics.responseTimeSum += responseTime;
        this.metrics.avgResponseTime = this.metrics.responseTimeSum / this.metrics.totalRequests;

        if (success) {
            this.metrics.successfulRequests++;
        } else {
            this.metrics.failedRequests++;
        }

        if (fromCache) {
            this.metrics.cacheHits++;
        }

        if (tokensUsed > 0) {
            this.metrics.totalTokensUsed += tokensUsed;
            // Rough cost estimation (GPT-3.5-turbo pricing)
            this.metrics.totalCost += (tokensUsed / 1000) * 0.002;
        }
    }

    getMetrics() {
        return {
            ...this.metrics,
            successRate: this.metrics.totalRequests > 0
                ? (this.metrics.successfulRequests / this.metrics.totalRequests) * 100
                : 0,
            cacheHitRate: this.metrics.totalRequests > 0
                ? (this.metrics.cacheHits / this.metrics.totalRequests) * 100
                : 0,
            estimatedCost: Math.round(this.metrics.totalCost * 100) / 100, // Round to 2 decimal places
        };
    }

    reset(): void {
        Object.keys(this.metrics).forEach(key => {
            (this.metrics as any)[key] = 0;
        });
    }
}

/**
 * OpenAI Service Class
 */
export class OpenAIService {
    private client: OpenAI;
    private rateLimiter: RateLimiter;
    private cache: ResponseCache;
    private circuitBreaker: CircuitBreaker;
    private metrics: PerformanceMetrics;
    private config: Required<OpenAIServiceConfig>;
    private static hasLoggedInit: boolean = false; // Track if we've logged initialization

    constructor(config?: Partial<OpenAIServiceConfig>) {
        this.config = {
            apiKey: config?.apiKey || openaiConfig.apiKey,
            baseURL: config?.baseURL || openaiConfig.baseURL,
            timeout: config?.timeout || openaiConfig.timeout,
            maxRetries: config?.maxRetries || openaiConfig.maxRetries,
        };

        // Validate required configuration
        if (!this.config.apiKey) {
            throw new Error('OpenAI API key is required');
        }

        // Initialize OpenAI client
        this.client = new OpenAI({
            apiKey: this.config.apiKey,
            baseURL: this.config.baseURL,
            timeout: this.config.timeout,
            maxRetries: 0, // We handle retries ourselves
        });

        // Initialize rate limiter, cache, circuit breaker, and metrics
        this.rateLimiter = new RateLimiter(
            openaiConfig.rateLimits.requestsPerMinute,
            openaiConfig.rateLimits.tokensPerMinute
        );
        this.cache = new ResponseCache();
        this.circuitBreaker = new CircuitBreaker();
        this.metrics = new PerformanceMetrics();

        // Only log once to avoid spam in development mode (unless custom config is provided)
        if (!OpenAIService.hasLoggedInit || config) {
            logger.info('OpenAI service initialized', {
                baseURL: this.config.baseURL,
                timeout: this.config.timeout,
                maxRetries: this.config.maxRetries,
            });
            if (!config) {
                OpenAIService.hasLoggedInit = true;
            }
        }
    }

    /**
     * Estimate tokens for a request (rough estimation)
     */
    private estimateTokens(request: ChatCompletionRequest): number {
        const messageText = request.messages.map(m => m.content).join(' ');
        // Rough estimation: ~4 characters per token
        const inputTokens = Math.ceil(messageText.length / 4);
        const maxOutputTokens = request.maxTokens || 1000;
        return inputTokens + maxOutputTokens;
    }

    /**
     * Generate unique request ID
     */
    private generateRequestId(): string {
        return `openai_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    }

    /**
     * Enhanced retry logic with exponential backoff and timeout handling
     */
    private async withRetry<T>(
        operation: () => Promise<T>,
        requestId: string,
        maxRetries: number = this.config.maxRetries,
        timeoutMs: number = this.config.timeout
    ): Promise<T> {
        let lastError: Error;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                // Wrap operation with timeout and circuit breaker
                const result = await this.circuitBreaker.execute(async () => {
                    return await Promise.race([
                        operation(),
                        new Promise<never>((_, reject) => {
                            setTimeout(() => reject(new Error(`Request timeout after ${timeoutMs}ms`)), timeoutMs);
                        })
                    ]);
                });

                return result;
            } catch (error) {
                lastError = error as Error;

                // Don't retry certain types of errors
                if (error instanceof OpenAIAPIError) {
                    if (['authentication', 'invalid_request', 'content_policy'].includes(error.errorType)) {
                        throw error;
                    }
                }

                // Don't retry circuit breaker errors
                if (lastError.message.includes('Circuit breaker')) {
                    throw lastError;
                }

                // Don't retry on the last attempt
                if (attempt === maxRetries) {
                    break;
                }

                // Enhanced exponential backoff with jitter and rate limit awareness
                const baseDelay = 1000; // 1 second
                let delay = Math.min(30000, baseDelay * Math.pow(2, attempt)); // Cap at 30 seconds

                // If it's a rate limit error, use the retry-after header if available
                if (error instanceof OpenAIRateLimitError && error.retryAfter) {
                    delay = Math.max(delay, error.retryAfter * 1000);
                }

                // Add jitter (±25% of delay)
                const jitter = delay * 0.25 * (Math.random() * 2 - 1);
                const totalDelay = Math.max(500, delay + jitter); // Minimum 500ms delay

                logger.warn(`OpenAI request failed, retrying in ${Math.round(totalDelay)}ms`, {
                    requestId,
                    attempt: attempt + 1,
                    maxRetries,
                    error: lastError.message,
                    errorType: error instanceof OpenAIAPIError ? error.errorType : 'unknown',
                    delay: Math.round(totalDelay),
                });

                await new Promise(resolve => setTimeout(resolve, totalDelay));
            }
        }

        throw lastError!;
    }

    /**
     * Create a timeout wrapper for operations
     */
    private withTimeout<T>(promise: Promise<T>, timeoutMs: number, operation: string): Promise<T> {
        return Promise.race([
            promise,
            new Promise<never>((_, reject) => {
                setTimeout(() => {
                    reject(new Error(`${operation} timeout after ${timeoutMs}ms`));
                }, timeoutMs);
            })
        ]);
    }

    /**
     * Chat completion method
     */
    async chatCompletion(
        request: ChatCompletionRequest,
        userId?: string
    ): Promise<ChatCompletionServiceResponse> {
        const requestId = this.generateRequestId();
        const startTime = Date.now();

        try {
            // Validate request
            if (!request.model || !request.messages || request.messages.length === 0) {
                throw new OpenAIAPIError(
                    'Invalid chat completion request',
                    'invalid_request',
                    400,
                    {
                        requestId,
                        userId,
                        userMessage: 'Invalid request parameters',
                    }
                );
            }

            // Check cache first (only for non-streaming, non-user-specific requests)
            if (!request.stream && !request.user) {
                const cachedResponse = this.cache.get(request);
                if (cachedResponse) {
                    const responseTime = Date.now() - startTime;
                    this.metrics.recordRequest(true, responseTime, cachedResponse.usage.totalTokens, true);

                    // Record cached usage for monitoring
                    openaiUsageTracker.recordUsage({
                        requestId,
                        userId,
                        model: request.model as OpenAIModel,
                        success: true,
                        responseTime,
                        tokensUsed: cachedResponse.usage,
                        fromCache: true,
                        rateLimited: false,
                    });

                    // Log cache hit
                    logOpenAIRequest.cache({
                        requestId,
                        model: request.model as OpenAIModel,
                        userId,
                        messageCount: request.messages.length,
                        actualTokens: cachedResponse.usage,
                        responseTime,
                        fromCache: true,
                    }, 'hit');

                    logger.debug('Returning cached OpenAI response', { requestId, responseTime });
                    return { success: true, data: cachedResponse };
                }
            }

            // Check rate limits
            const estimatedTokens = this.estimateTokens(request);
            if (!this.rateLimiter.canMakeRequest(estimatedTokens)) {
                const rateLimitInfo = this.rateLimiter.getRateLimitInfo();
                throw new OpenAIRateLimitError(
                    'Rate limit exceeded',
                    Math.ceil((rateLimitInfo.resetTime.getTime() - Date.now()) / 1000),
                    { requestId, userId }
                );
            }

            logger.info('Making OpenAI chat completion request', {
                requestId,
                model: request.model,
                messageCount: request.messages.length,
                userId,
                estimatedTokens,
            });

            // Make the API request with retry logic
            const response = await this.withRetry(async () => {
                try {
                    const apiResponse = await this.client.chat.completions.create({
                        model: request.model,
                        messages: request.messages,
                        temperature: request.temperature,
                        max_tokens: request.maxTokens,
                        stream: false,
                        user: request.user || userId,
                        top_p: request.topP,
                        frequency_penalty: request.frequencyPenalty,
                        presence_penalty: request.presencePenalty,
                        stop: request.stop,
                    });

                    // Convert OpenAI SDK response to our type
                    return {
                        id: apiResponse.id,
                        object: apiResponse.object as 'chat.completion',
                        created: apiResponse.created,
                        model: apiResponse.model,
                        choices: apiResponse.choices.map(choice => ({
                            index: choice.index,
                            message: {
                                role: choice.message.role as 'assistant' | 'user' | 'system',
                                content: choice.message.content || '',
                            },
                            finishReason: choice.finish_reason as 'stop' | 'length' | 'content_filter' | 'tool_calls' | null,
                        })),
                        usage: {
                            promptTokens: apiResponse.usage?.prompt_tokens || 0,
                            completionTokens: apiResponse.usage?.completion_tokens || 0,
                            totalTokens: apiResponse.usage?.total_tokens || 0,
                        },
                        systemFingerprint: apiResponse.system_fingerprint,
                    } as ChatCompletionResponse;
                } catch (error) {
                    throw createOpenAIError(error, requestId, userId);
                }
            }, requestId);

            // Record usage for rate limiting
            const tokensUsed = response.usage.totalTokens;
            this.rateLimiter.recordRequest(tokensUsed);

            // Cache the response
            this.cache.set(request, response);

            const responseTime = Date.now() - startTime;
            this.metrics.recordRequest(true, responseTime, tokensUsed, false);

            // Record usage for monitoring and cost tracking
            openaiUsageTracker.recordUsage({
                requestId,
                userId,
                model: request.model as OpenAIModel,
                success: true,
                responseTime,
                tokensUsed: response.usage,
                fromCache: false,
                rateLimited: false,
            });

            // Log successful request
            logOpenAIRequest.success({
                requestId,
                model: request.model as OpenAIModel,
                userId,
                messageCount: request.messages.length,
                actualTokens: response.usage,
                responseTime,
                fromCache: false,
            });

            logger.info('OpenAI chat completion successful', {
                requestId,
                model: response.model,
                tokensUsed,
                responseTime,
                finishReason: response.choices[0]?.finishReason,
                rateLimitUsage: this.rateLimiter.getUsagePercentage(),
            });

            return { success: true, data: response };

        } catch (error) {
            const responseTime = Date.now() - startTime;
            this.metrics.recordRequest(false, responseTime, 0, false);

            // Record failed usage for monitoring
            const isRateLimited = error instanceof OpenAIRateLimitError;
            const errorType = error instanceof OpenAIAPIError ? error.errorType : 'unknown';

            openaiUsageTracker.recordUsage({
                requestId,
                userId,
                model: request.model as OpenAIModel,
                success: false,
                responseTime,
                tokensUsed: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
                fromCache: false,
                rateLimited: isRateLimited,
                errorType,
            });

            // Log failed request
            logOpenAIRequest.failure({
                requestId,
                model: request.model as OpenAIModel,
                userId,
                messageCount: request.messages.length,
                responseTime,
                errorType,
                rateLimited: isRateLimited,
            }, error as Error);

            logger.error('OpenAI chat completion failed', error, {
                requestId,
                model: request.model,
                userId,
                responseTime,
                circuitBreakerState: this.circuitBreaker.getState(),
                rateLimitUsage: this.rateLimiter.getUsagePercentage(),
            });

            if (error instanceof OpenAIAPIError) {
                return {
                    success: false, error: {
                        code: error.code,
                        userMessage: error.userMessage || error.message,
                        requestId,
                        context: {
                            model: request.model,
                            errorType: error.errorType,
                            retryAfter: error.retryAfter,
                        },
                    }
                };
            }

            // Handle unexpected errors
            const openaiError = createOpenAIError(error, requestId, userId);
            return {
                success: false, error: {
                    code: openaiError.code,
                    userMessage: openaiError.userMessage || openaiError.message,
                    requestId,
                    context: {
                        model: request.model,
                        errorType: openaiError.errorType,
                    },
                }
            };
        }
    }

    /**
     * Streaming chat completion method with enhanced error handling and cleanup
     */
    async streamChatCompletion(
        request: StreamCompletionRequest,
        userId?: string
    ): Promise<StreamServiceResponse> {
        const requestId = this.generateRequestId();
        const startTime = Date.now();

        try {
            // Validate request
            if (!request.model || !request.messages || request.messages.length === 0) {
                throw new OpenAIAPIError(
                    'Invalid streaming chat completion request',
                    'invalid_request',
                    400,
                    {
                        requestId,
                        userId,
                        userMessage: 'Invalid request parameters',
                    }
                );
            }

            // Check rate limits
            const estimatedTokens = this.estimateTokens(request);
            if (!this.rateLimiter.canMakeRequest(estimatedTokens)) {
                const rateLimitInfo = this.rateLimiter.getRateLimitInfo();
                throw new OpenAIRateLimitError(
                    'Rate limit exceeded',
                    Math.ceil((rateLimitInfo.resetTime.getTime() - Date.now()) / 1000),
                    { requestId, userId }
                );
            }

            logger.info('Making OpenAI streaming chat completion request', {
                requestId,
                model: request.model,
                messageCount: request.messages.length,
                userId,
                estimatedTokens,
            });

            // Make the streaming API request with enhanced error handling
            const stream = await this.withRetry(async () => {
                try {
                    return await this.client.chat.completions.create({
                        model: request.model,
                        messages: request.messages,
                        temperature: request.temperature,
                        max_tokens: request.maxTokens,
                        stream: true,
                        user: request.user || userId,
                        top_p: request.topP,
                        frequency_penalty: request.frequencyPenalty,
                        presence_penalty: request.presencePenalty,
                        stop: request.stop,
                    });
                } catch (error) {
                    throw createOpenAIError(error, requestId, userId);
                }
            }, requestId);

            // Record initial request for rate limiting (estimate tokens)
            this.rateLimiter.recordRequest(estimatedTokens);

            // Create enhanced stream wrapper with cleanup and error handling
            const enhancedStream = this.createEnhancedStream(stream, requestId, startTime, request.model, userId);

            logger.info('OpenAI streaming chat completion started', {
                requestId,
                model: request.model,
                estimatedTokens,
                rateLimitUsage: this.rateLimiter.getUsagePercentage(),
            });

            return { success: true, data: enhancedStream };

        } catch (error) {
            const responseTime = Date.now() - startTime;
            this.metrics.recordRequest(false, responseTime, 0, false);

            // Record failed streaming usage for monitoring
            const isRateLimited = error instanceof OpenAIRateLimitError;
            const errorType = error instanceof OpenAIAPIError ? error.errorType : 'unknown';

            openaiUsageTracker.recordUsage({
                requestId,
                userId,
                model: request.model as OpenAIModel,
                success: false,
                responseTime,
                tokensUsed: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
                fromCache: false,
                rateLimited: isRateLimited,
                errorType,
            });

            // Log failed streaming request
            logOpenAIRequest.failure({
                requestId,
                model: request.model as OpenAIModel,
                userId,
                messageCount: request.messages.length,
                responseTime,
                errorType,
                rateLimited: isRateLimited,
            }, error as Error);

            logger.error('OpenAI streaming chat completion failed', error, {
                requestId,
                model: request.model,
                userId,
                responseTime,
                circuitBreakerState: this.circuitBreaker.getState(),
                rateLimitUsage: this.rateLimiter.getUsagePercentage(),
            });

            if (error instanceof OpenAIAPIError) {
                return {
                    success: false, error: {
                        code: error.code,
                        userMessage: error.userMessage || error.message,
                        requestId,
                        context: {
                            model: request.model,
                            errorType: error.errorType,
                            retryAfter: error.retryAfter,
                        },
                    }
                };
            }

            // Handle unexpected errors
            const openaiError = createOpenAIError(error, requestId, userId);
            return {
                success: false, error: {
                    code: openaiError.code,
                    userMessage: openaiError.userMessage || openaiError.message,
                    requestId,
                    context: {
                        model: request.model,
                        errorType: openaiError.errorType,
                    },
                }
            };
        }
    }

    /**
     * Create enhanced stream wrapper with proper cleanup and error handling
     */
    private createEnhancedStream(
        originalStream: any,
        requestId: string,
        startTime: number,
        model: string,
        userId?: string
    ) {
        let totalTokens = 0;
        let isCompleted = false;
        let isAborted = false;

        // Create async generator that wraps the original stream
        const self = this;
        const enhancedGenerator = async function* () {
            try {
                for await (const chunk of originalStream) {
                    // Check if stream was aborted
                    if (isAborted) {
                        logger.info('Stream aborted by client', { requestId, model, userId });
                        break;
                    }

                    // Track token usage from stream chunks
                    if (chunk.usage?.total_tokens) {
                        totalTokens = chunk.usage.total_tokens;
                    }

                    // Yield the chunk
                    yield chunk;
                }

                isCompleted = true;
                const responseTime = Date.now() - startTime;

                // Record successful completion metrics
                self.metrics.recordRequest(true, responseTime, totalTokens, false);

                // Record successful streaming usage for monitoring
                openaiUsageTracker.recordUsage({
                    requestId,
                    userId,
                    model: model as OpenAIModel,
                    success: true,
                    responseTime,
                    tokensUsed: {
                        promptTokens: 0, // Not available in streaming
                        completionTokens: totalTokens,
                        totalTokens,
                    },
                    fromCache: false,
                    rateLimited: false,
                });

                // Log successful streaming completion
                logOpenAIRequest.stream(requestId, 'complete', {
                    totalTokens,
                    responseTime,
                });

                logger.info('OpenAI streaming chat completion completed successfully', {
                    requestId,
                    model,
                    userId,
                    totalTokens,
                    responseTime,
                    rateLimitUsage: self.rateLimiter.getUsagePercentage(),
                });

            } catch (error) {
                const responseTime = Date.now() - startTime;
                self.metrics.recordRequest(false, responseTime, totalTokens, false);

                // Record failed streaming usage for monitoring
                openaiUsageTracker.recordUsage({
                    requestId,
                    userId,
                    model: model as OpenAIModel,
                    success: false,
                    responseTime,
                    tokensUsed: {
                        promptTokens: 0,
                        completionTokens: totalTokens,
                        totalTokens,
                    },
                    fromCache: false,
                    rateLimited: false,
                    errorType: 'stream_error',
                });

                // Log streaming error
                logOpenAIRequest.stream(requestId, 'error', {
                    error: error instanceof Error ? error.message : String(error),
                    totalTokens,
                    responseTime,
                });

                logger.error('OpenAI streaming chat completion error during iteration', error, {
                    requestId,
                    model,
                    userId,
                    totalTokens,
                    responseTime,
                });

                // Yield error chunk to client
                yield {
                    id: requestId,
                    object: 'chat.completion.chunk' as const,
                    created: Math.floor(Date.now() / 1000),
                    model,
                    choices: [{
                        index: 0,
                        delta: {},
                        finish_reason: 'error' as any,
                    }],
                    error: {
                        message: error instanceof Error ? error.message : 'Stream processing error',
                        type: 'stream_error',
                    }
                };
            }
        };

        // Add cleanup method to the generator
        const generator = enhancedGenerator();
        (generator as any).abort = () => {
            isAborted = true;
            logger.info('Stream cleanup initiated', { requestId, model, userId, isCompleted });
        };

        return generator;
    }

    /**
     * Chat completion with automatic fallback to non-streaming
     */
    async chatCompletionWithFallback(
        request: ChatCompletionRequest,
        userId?: string,
        preferStreaming: boolean = false
    ): Promise<ChatCompletionServiceResponse> {
        // If streaming is preferred and supported, try streaming first
        if (preferStreaming && this.isStreamingSupported(request)) {
            try {
                logger.info('Attempting streaming chat completion with fallback', {
                    model: request.model,
                    userId,
                });

                // Convert to streaming request
                const streamRequest: StreamCompletionRequest = {
                    ...request,
                    stream: true,
                };

                const streamResponse = await this.streamChatCompletion(streamRequest, userId);

                if (streamResponse.success && streamResponse.data) {
                    // Convert stream to single response for compatibility
                    const response = await this.streamToSingleResponse(streamResponse.data, request);
                    return { success: true, data: response };
                }
            } catch (error) {
                logger.warn('Streaming failed, falling back to non-streaming', {
                    error: error instanceof Error ? error.message : String(error),
                    model: request.model,
                    userId,
                });
            }
        }

        // Fallback to regular chat completion
        logger.info('Using non-streaming chat completion', {
            model: request.model,
            userId,
            fallback: preferStreaming,
        });

        return this.chatCompletion(request, userId);
    }

    /**
     * Check if streaming is supported for the given request
     */
    private isStreamingSupported(request: ChatCompletionRequest): boolean {
        // Streaming is supported for most models, but we can add restrictions here
        const streamingSupportedModels: OpenAIModel[] = [
            'gpt-3.5-turbo',
            'gpt-4',
            'gpt-4-turbo',
            'gpt-4o-mini',
            'gpt-4o',
        ];

        return streamingSupportedModels.includes(request.model);
    }

    /**
     * Convert stream response to single response for fallback compatibility
     */
    private async streamToSingleResponse(
        stream: AsyncGenerator<any>,
        originalRequest: ChatCompletionRequest
    ): Promise<ChatCompletionResponse> {
        let fullContent = '';
        let lastChunk: any = null;
        let totalTokens = 0;

        try {
            for await (const chunk of stream) {
                lastChunk = chunk;

                // Accumulate content from delta
                if (chunk.choices?.[0]?.delta?.content) {
                    fullContent += chunk.choices[0].delta.content;
                }

                // Track token usage
                if (chunk.usage?.total_tokens) {
                    totalTokens = chunk.usage.total_tokens;
                }
            }

            // Construct single response from accumulated stream data
            return {
                id: lastChunk?.id || `chatcmpl-${Date.now()}`,
                object: 'chat.completion',
                created: lastChunk?.created || Math.floor(Date.now() / 1000),
                model: lastChunk?.model || originalRequest.model,
                choices: [{
                    index: 0,
                    message: {
                        role: 'assistant',
                        content: fullContent,
                    },
                    finishReason: lastChunk?.choices?.[0]?.finish_reason || 'stop',
                }],
                usage: {
                    promptTokens: Math.max(0, totalTokens - fullContent.length / 4), // Rough estimate
                    completionTokens: Math.ceil(fullContent.length / 4), // Rough estimate
                    totalTokens: totalTokens || Math.ceil(fullContent.length / 4),
                },
                systemFingerprint: lastChunk?.system_fingerprint,
            };
        } catch (error) {
            logger.error('Error converting stream to single response', error);
            throw new OpenAIAPIError(
                'Failed to process streaming response',
                'api_error',
                500,
                { userMessage: 'Error processing AI response' }
            );
        }
    }

    /**
     * Get available models
     */
    async getAvailableModels(): Promise<OpenAIModel[]> {
        try {
            const models = await this.client.models.list();

            // Filter to only chat completion models we support
            const supportedModels: OpenAIModel[] = [
                'gpt-3.5-turbo',
                'gpt-4',
                'gpt-4-turbo',
                'gpt-4o-mini',
                'gpt-4o',
            ];

            const availableModels = models.data
                .filter(model => supportedModels.includes(model.id as OpenAIModel))
                .map(model => model.id as OpenAIModel);

            return availableModels;
        } catch (error) {
            logger.error('Failed to fetch OpenAI models', error);
            // Return default models if API call fails
            return ['gpt-3.5-turbo', 'gpt-4o-mini'];
        }
    }

    /**
     * Get rate limit information
     */
    getRateLimitInfo(): RateLimitInfo {
        return this.rateLimiter.getRateLimitInfo();
    }

    /**
     * Clear response cache
     */
    clearCache(): void {
        this.cache.clear();
        logger.info('OpenAI response cache cleared');
    }

    /**
     * Health check method with detailed status
     */
    async healthCheck(): Promise<{
        healthy: boolean;
        details: {
            circuitBreaker: ReturnType<CircuitBreaker['getState']>;
            rateLimit: RateLimitInfo;
            cache: ReturnType<ResponseCache['getStats']>;
            metrics: ReturnType<PerformanceMetrics['getMetrics']>;
        }
    }> {
        const details = {
            circuitBreaker: this.circuitBreaker.getState(),
            rateLimit: this.rateLimiter.getRateLimitInfo(),
            cache: this.cache.getStats(),
            metrics: this.metrics.getMetrics(),
        };

        try {
            // Make a minimal request to check if the service is working
            const response = await this.chatCompletion({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: 'ping' }],
                maxTokens: 5,
            });

            return {
                healthy: response.success,
                details,
            };
        } catch (error) {
            logger.error('OpenAI health check failed', error);
            return {
                healthy: false,
                details,
            };
        }
    }

    /**
     * Get performance metrics
     */
    getMetrics(): ReturnType<PerformanceMetrics['getMetrics']> {
        return this.metrics.getMetrics();
    }

    /**
     * Get cache statistics
     */
    getCacheStats(): ReturnType<ResponseCache['getStats']> {
        return this.cache.getStats();
    }

    /**
     * Get circuit breaker status
     */
    getCircuitBreakerStatus(): ReturnType<CircuitBreaker['getState']> {
        return this.circuitBreaker.getState();
    }

    /**
     * Get rate limit usage percentage
     */
    getRateLimitUsage(): ReturnType<RateLimiter['getUsagePercentage']> {
        return this.rateLimiter.getUsagePercentage();
    }

    /**
     * Reset performance metrics
     */
    resetMetrics(): void {
        this.metrics.reset();
        logger.info('OpenAI service metrics reset');
    }

    /**
     * Warm up the service by making a test request
     */
    async warmUp(): Promise<boolean> {
        try {
            logger.info('Warming up OpenAI service...');
            const response = await this.chatCompletion({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: 'test' }],
                maxTokens: 1,
            });

            const success = response.success;
            logger.info(`OpenAI service warm-up ${success ? 'successful' : 'failed'}`);
            return success;
        } catch (error) {
            logger.error('OpenAI service warm-up failed', error);
            return false;
        }
    }
}

// Export a singleton instance
export const openaiService = new OpenAIService();