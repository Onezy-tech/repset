/**
 * OpenAI-specific logging utilities
 * Provides structured logging for OpenAI operations without exposing sensitive data
 */

import type { ChatMessage, OpenAIModel, TokenUsage } from '../../types/openai';
import { logger } from '../logger';

// ============================================================================
// Logging Types
// ============================================================================

export interface OpenAILogContext {
    requestId: string;
    model: OpenAIModel;
    userId?: string;
    messageCount?: number;
    estimatedTokens?: number;
    actualTokens?: TokenUsage;
    responseTime?: number;
    fromCache?: boolean;
    rateLimited?: boolean;
    errorType?: string;
    retryAttempt?: number;
    circuitBreakerState?: string;
}

export interface SanitizedMessage {
    role: string;
    contentLength: number;
    hasName: boolean;
}

export interface RequestSummary {
    messageCount: number;
    totalContentLength: number;
    roles: string[];
    hasSystemMessage: boolean;
    hasUserMessage: boolean;
    hasAssistantMessage: boolean;
}

// ============================================================================
// OpenAI Logger Class
// ============================================================================

export class OpenAILogger {
    private static instance: OpenAILogger;
    private readonly sensitivePatterns = [
        /sk-[a-zA-Z0-9]{48}/g, // OpenAI API keys
        /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email addresses
        /\b\d{3}-\d{2}-\d{4}\b/g, // SSN patterns
        /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, // Credit card patterns
        /\b\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/g, // Phone numbers
    ];

    private constructor() { }

    public static getInstance(): OpenAILogger {
        if (!OpenAILogger.instance) {
            OpenAILogger.instance = new OpenAILogger();
        }
        return OpenAILogger.instance;
    }

    /**
     * Log OpenAI request initiation
     */
    logRequestStart(context: OpenAILogContext): void {
        const logData = this.sanitizeContext(context);
        logger.info('OpenAI request started', logData);
    }

    /**
     * Log successful OpenAI request completion
     */
    logRequestSuccess(context: OpenAILogContext): void {
        const logData = this.sanitizeContext(context);
        logger.info('OpenAI request completed successfully', {
            ...logData,
            success: true,
        });
    }

    /**
     * Log failed OpenAI request
     */
    logRequestFailure(context: OpenAILogContext, error: Error): void {
        const logData = this.sanitizeContext(context);
        logger.error('OpenAI request failed', error, {
            ...logData,
            success: false,
        });
    }

    /**
     * Log rate limiting events
     */
    logRateLimit(context: OpenAILogContext, retryAfter?: number): void {
        const logData = this.sanitizeContext(context);
        logger.warn('OpenAI rate limit encountered', {
            ...logData,
            rateLimited: true,
            retryAfter,
        });
    }

    /**
     * Log caching events
     */
    logCacheEvent(context: OpenAILogContext, eventType: 'hit' | 'miss' | 'set'): void {
        const logData = this.sanitizeContext(context);
        logger.debug(`OpenAI cache ${eventType}`, {
            ...logData,
            cacheEvent: eventType,
        });
    }

    /**
     * Log circuit breaker events
     */
    logCircuitBreaker(state: 'OPEN' | 'CLOSED' | 'HALF_OPEN', failures?: number): void {
        logger.warn('OpenAI circuit breaker state change', {
            circuitBreakerState: state,
            failures,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Log performance metrics
     */
    logPerformanceMetrics(metrics: {
        totalRequests: number;
        successRate: number;
        averageResponseTime: number;
        cacheHitRate: number;
        totalCost: number;
        tokensUsed: number;
    }): void {
        logger.info('OpenAI performance metrics', {
            ...metrics,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Log cost alerts
     */
    logCostAlert(alertType: string, currentCost: number, threshold: number): void {
        logger.warn('OpenAI cost alert triggered', {
            alertType,
            currentCost: Math.round(currentCost * 10000) / 10000,
            threshold,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Log usage summary (for periodic reporting)
     */
    logUsageSummary(period: string, summary: {
        requests: number;
        tokens: number;
        cost: number;
        errorRate: number;
        averageResponseTime: number;
        topModels: Array<{ model: string; usage: number }>;
    }): void {
        logger.info(`OpenAI usage summary (${period})`, {
            period,
            ...summary,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Sanitize messages for logging (remove sensitive content, keep structure)
     */
    sanitizeMessages(messages: ChatMessage[]): SanitizedMessage[] {
        return messages.map(message => ({
            role: message.role,
            contentLength: message.content.length,
            hasName: !!message.name,
        }));
    }

    /**
     * Create request summary for logging
     */
    createRequestSummary(messages: ChatMessage[]): RequestSummary {
        const roles = messages.map(m => m.role);
        const totalContentLength = messages.reduce((sum, m) => sum + m.content.length, 0);

        return {
            messageCount: messages.length,
            totalContentLength,
            roles: Array.from(new Set(roles)), // Unique roles
            hasSystemMessage: roles.includes('system'),
            hasUserMessage: roles.includes('user'),
            hasAssistantMessage: roles.includes('assistant'),
        };
    }

    /**
     * Log request details without sensitive content
     */
    logRequestDetails(
        requestId: string,
        model: OpenAIModel,
        messages: ChatMessage[],
        options?: {
            temperature?: number;
            maxTokens?: number;
            userId?: string;
        }
    ): void {
        const summary = this.createRequestSummary(messages);
        const sanitizedMessages = this.sanitizeMessages(messages);

        logger.debug('OpenAI request details', {
            requestId,
            model,
            requestSummary: summary,
            messages: sanitizedMessages,
            options: {
                temperature: options?.temperature,
                maxTokens: options?.maxTokens,
                hasUserId: !!options?.userId,
            },
        });
    }

    /**
     * Log streaming events
     */
    logStreamEvent(
        requestId: string,
        eventType: 'start' | 'chunk' | 'complete' | 'error' | 'abort',
        details?: {
            chunkSize?: number;
            totalChunks?: number;
            error?: string;
        }
    ): void {
        logger.debug(`OpenAI stream ${eventType}`, {
            requestId,
            streamEvent: eventType,
            ...details,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Log token usage details
     */
    logTokenUsage(
        requestId: string,
        model: OpenAIModel,
        usage: TokenUsage,
        estimatedCost: number
    ): void {
        logger.info('OpenAI token usage', {
            requestId,
            model,
            promptTokens: usage.promptTokens,
            completionTokens: usage.completionTokens,
            totalTokens: usage.totalTokens,
            estimatedCost: Math.round(estimatedCost * 10000) / 10000,
        });
    }

    // ============================================================================
    // Private Methods
    // ============================================================================

    private sanitizeContext(context: OpenAILogContext): Record<string, any> {
        const sanitized: Record<string, any> = {
            requestId: context.requestId,
            model: context.model,
            hasUserId: !!context.userId, // Don't log actual user ID
        };

        // Add optional fields if present
        if (context.messageCount !== undefined) {
            sanitized.messageCount = context.messageCount;
        }
        if (context.estimatedTokens !== undefined) {
            sanitized.estimatedTokens = context.estimatedTokens;
        }
        if (context.actualTokens !== undefined) {
            sanitized.actualTokens = context.actualTokens;
        }
        if (context.responseTime !== undefined) {
            sanitized.responseTime = context.responseTime;
        }
        if (context.fromCache !== undefined) {
            sanitized.fromCache = context.fromCache;
        }
        if (context.rateLimited !== undefined) {
            sanitized.rateLimited = context.rateLimited;
        }
        if (context.errorType !== undefined) {
            sanitized.errorType = context.errorType;
        }
        if (context.retryAttempt !== undefined) {
            sanitized.retryAttempt = context.retryAttempt;
        }
        if (context.circuitBreakerState !== undefined) {
            sanitized.circuitBreakerState = context.circuitBreakerState;
        }

        return sanitized;
    }

    private sanitizeContent(content: string): string {
        let sanitized = content;

        // Remove sensitive patterns
        this.sensitivePatterns.forEach(pattern => {
            sanitized = sanitized.replace(pattern, '[REDACTED]');
        });

        // Truncate very long content for logging
        if (sanitized.length > 500) {
            sanitized = sanitized.substring(0, 500) + '... [TRUNCATED]';
        }

        return sanitized;
    }
}

// ============================================================================
// Singleton Instance and Convenience Functions
// ============================================================================

export const openaiLogger = OpenAILogger.getInstance();

// Convenience functions for common logging scenarios
export const logOpenAIRequest = {
    start: (context: OpenAILogContext) => openaiLogger.logRequestStart(context),
    success: (context: OpenAILogContext) => openaiLogger.logRequestSuccess(context),
    failure: (context: OpenAILogContext, error: Error) => openaiLogger.logRequestFailure(context, error),
    rateLimit: (context: OpenAILogContext, retryAfter?: number) => openaiLogger.logRateLimit(context, retryAfter),
    cache: (context: OpenAILogContext, eventType: 'hit' | 'miss' | 'set') => openaiLogger.logCacheEvent(context, eventType),
    tokens: (requestId: string, model: OpenAIModel, usage: TokenUsage, cost: number) =>
        openaiLogger.logTokenUsage(requestId, model, usage, cost),
    stream: (requestId: string, eventType: 'start' | 'chunk' | 'complete' | 'error' | 'abort', details?: any) =>
        openaiLogger.logStreamEvent(requestId, eventType, details),
};
