/**
 * OpenAI tRPC Router
 * Provides protected endpoints for OpenAI API integration
 */

import { logger } from "@/lib/logger";
import { OpenAIService } from "@/lib/services/openai";
import { protectedProcedure, router } from "@/server/api/trpc";
import type {
    ChatCompletionRequest
} from "@/types/openai";
import { z } from "zod";

// ============================================================================
// Validation Schemas
// ============================================================================

const chatMessageSchema = z.object({
    role: z.enum(['system', 'user', 'assistant']),
    content: z.string().min(1, "Message content cannot be empty"),
    name: z.string().optional(),
});

const openAIModelSchema = z.enum([
    'gpt-3.5-turbo',
    'gpt-4',
    'gpt-4-turbo',
    'gpt-4o-mini',
    'gpt-4o'
]);

const chatCompletionSchema = z.object({
    model: openAIModelSchema,
    messages: z.array(chatMessageSchema).min(1, "At least one message is required"),
    temperature: z.number().min(0).max(2).optional(),
    maxTokens: z.number().min(1).max(4096).optional(),
    topP: z.number().min(0).max(1).optional(),
    frequencyPenalty: z.number().min(-2).max(2).optional(),
    presencePenalty: z.number().min(-2).max(2).optional(),
    stop: z.union([z.string(), z.array(z.string())]).optional(),
});

const streamChatCompletionSchema = chatCompletionSchema.extend({
    stream: z.literal(true),
});

// ============================================================================
// Router Implementation
// ============================================================================

export const openaiRouter = router({
    /**
     * Chat completion endpoint
     * Generates AI responses using OpenAI's chat completion API
     */
    chatCompletion: protectedProcedure
        .input(chatCompletionSchema)
        .mutation(async ({ input, ctx }) => {
            const requestId = `chat_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

            try {
                logger.info('tRPC OpenAI chat completion request', {
                    requestId,
                    userId: ctx.user?.id,
                    model: input.model,
                    messageCount: input.messages.length,
                });

                // Initialize OpenAI service
                const openaiService = new OpenAIService();

                // Prepare request
                const request: ChatCompletionRequest = {
                    model: input.model,
                    messages: input.messages,
                    temperature: input.temperature,
                    maxTokens: input.maxTokens,
                    topP: input.topP,
                    frequencyPenalty: input.frequencyPenalty,
                    presencePenalty: input.presencePenalty,
                    stop: input.stop,
                    stream: false,
                    user: ctx.user?.id, // Track usage per user
                };

                // Make the API call
                const response = await openaiService.chatCompletion(request, ctx.user?.id);

                if (!response.success || !response.data) {
                    logger.error('OpenAI chat completion failed', {
                        requestId,
                        userId: ctx.user?.id,
                        error: response.error,
                    });

                    throw new Error(response.error?.userMessage || 'Chat completion failed');
                }

                logger.info('tRPC OpenAI chat completion successful', {
                    requestId,
                    userId: ctx.user?.id,
                    model: response.data.model,
                    tokensUsed: response.data.usage.totalTokens,
                    finishReason: response.data.choices[0]?.finishReason,
                });

                return {
                    id: response.data.id,
                    model: response.data.model,
                    choices: response.data.choices,
                    usage: response.data.usage,
                    systemFingerprint: response.data.systemFingerprint,
                };

            } catch (error) {
                logger.error('tRPC OpenAI chat completion error', error, {
                    requestId,
                    userId: ctx.user?.id,
                    model: input.model,
                });

                // Re-throw with user-friendly message
                if (error instanceof Error) {
                    throw new Error(error.message);
                }

                throw new Error('An unexpected error occurred while processing your request');
            }
        }),

    /**
     * Streaming chat completion endpoint
     * Provides real-time streaming responses from OpenAI with enhanced error handling
     */
    streamChatCompletion: protectedProcedure
        .input(streamChatCompletionSchema)
        .subscription(async function* ({ input, ctx }) {
            const requestId = `stream_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
            let stream: any = null;

            try {
                logger.info('tRPC OpenAI streaming chat completion request', {
                    requestId,
                    userId: ctx.user?.id,
                    model: input.model,
                    messageCount: input.messages.length,
                });

                // Initialize OpenAI service
                const openaiService = new OpenAIService();

                // Prepare streaming request
                const request = {
                    model: input.model,
                    messages: input.messages,
                    temperature: input.temperature,
                    maxTokens: input.maxTokens,
                    topP: input.topP,
                    frequencyPenalty: input.frequencyPenalty,
                    presencePenalty: input.presencePenalty,
                    stop: input.stop,
                    stream: true as const,
                    user: ctx.user?.id,
                };

                // Get the streaming response
                const streamResponse = await openaiService.streamChatCompletion(request, ctx.user?.id);

                if (!streamResponse.success || !streamResponse.data) {
                    logger.error('OpenAI streaming chat completion failed', {
                        requestId,
                        userId: ctx.user?.id,
                        error: streamResponse.error,
                    });

                    throw new Error(streamResponse.error?.userMessage || 'Streaming chat completion failed');
                }

                stream = streamResponse.data;

                let chunkCount = 0;
                const startTime = Date.now();

                // Yield streaming chunks with enhanced error handling
                try {
                    for await (const chunk of stream) {

                        chunkCount++;

                        // Handle error chunks from the service
                        if (chunk.error) {
                            logger.error('Error chunk received from OpenAI service', {
                                requestId,
                                userId: ctx.user?.id,
                                error: chunk.error,
                                chunkCount,
                            });

                            yield {
                                error: {
                                    message: chunk.error.message || 'Stream processing error',
                                    type: chunk.error.type || 'stream_error',
                                    requestId,
                                }
                            };
                            break;
                        }

                        // Yield normal chunk
                        yield {
                            id: chunk.id,
                            object: chunk.object,
                            created: chunk.created,
                            model: chunk.model,
                            choices: chunk.choices?.map((choice: any) => ({
                                index: choice.index,
                                delta: choice.delta,
                                finishReason: choice.finish_reason,
                            })) || [],
                            systemFingerprint: chunk.system_fingerprint,
                        };

                        // Add small delay to prevent overwhelming the client
                        if (chunkCount % 10 === 0) {
                            await new Promise(resolve => setTimeout(resolve, 1));
                        }
                    }

                    const duration = Date.now() - startTime;
                    logger.info('tRPC OpenAI streaming chat completion completed', {
                        requestId,
                        userId: ctx.user?.id,
                        model: input.model,
                        chunkCount,
                        duration,
                    });

                } finally {
                    // Cleanup
                    if (stream && typeof stream.abort === 'function') {
                        stream.abort();
                    }
                }

            } catch (error) {
                logger.error('tRPC OpenAI streaming chat completion error', error, {
                    requestId,
                    userId: ctx.user?.id,
                    model: input.model,
                });

                // Cleanup stream on error
                if (stream && typeof stream.abort === 'function') {
                    stream.abort();
                }

                // Yield error to client
                yield {
                    error: {
                        message: error instanceof Error ? error.message : 'An unexpected error occurred',
                        type: 'subscription_error',
                        requestId,
                    }
                };
            }
        }),

    /**
     * Get available OpenAI models
     * Returns list of available models for the current API key
     */
    getModels: protectedProcedure
        .query(async ({ ctx }) => {
            const requestId = `models_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

            try {
                logger.info('tRPC OpenAI get models request', {
                    requestId,
                    userId: ctx.user?.id,
                });

                // Initialize OpenAI service
                const openaiService = new OpenAIService();

                // Get available models
                const models = await openaiService.getAvailableModels();

                logger.info('tRPC OpenAI get models successful', {
                    requestId,
                    userId: ctx.user?.id,
                    modelCount: models.length,
                });

                return {
                    models: models.map(modelId => ({
                        id: modelId,
                        object: 'model' as const,
                        available: true,
                    })),
                };

            } catch (error) {
                logger.error('tRPC OpenAI get models error', error, {
                    requestId,
                    userId: ctx.user?.id,
                });

                // Re-throw with user-friendly message
                if (error instanceof Error) {
                    throw new Error(error.message);
                }

                throw new Error('An unexpected error occurred while retrieving models');
            }
        }),

    /**
     * Chat completion with automatic fallback to non-streaming
     * Attempts streaming first if preferred, falls back to regular completion
     */
    chatCompletionWithFallback: protectedProcedure
        .input(chatCompletionSchema.extend({
            preferStreaming: z.boolean().optional().default(false),
        }))
        .mutation(async ({ input, ctx }) => {
            const requestId = `fallback_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

            try {
                logger.info('tRPC OpenAI chat completion with fallback request', {
                    requestId,
                    userId: ctx.user?.id,
                    model: input.model,
                    messageCount: input.messages.length,
                    preferStreaming: input.preferStreaming,
                });

                // Initialize OpenAI service
                const openaiService = new OpenAIService();

                // Prepare request (without preferStreaming field)
                const { preferStreaming, ...request } = input;
                const chatRequest: ChatCompletionRequest = {
                    ...request,
                    stream: false,
                    user: ctx.user?.id,
                };

                // Use fallback method
                const response = await openaiService.chatCompletionWithFallback(
                    chatRequest,
                    ctx.user?.id,
                    preferStreaming
                );

                if (!response.success || !response.data) {
                    logger.error('OpenAI chat completion with fallback failed', {
                        requestId,
                        userId: ctx.user?.id,
                        error: response.error,
                    });

                    throw new Error(response.error?.userMessage || 'Chat completion failed');
                }

                logger.info('tRPC OpenAI chat completion with fallback successful', {
                    requestId,
                    userId: ctx.user?.id,
                    model: response.data.model,
                    tokensUsed: response.data.usage.totalTokens,
                    finishReason: response.data.choices[0]?.finishReason,
                });

                return {
                    id: response.data.id,
                    model: response.data.model,
                    choices: response.data.choices,
                    usage: response.data.usage,
                    systemFingerprint: response.data.systemFingerprint,
                };

            } catch (error) {
                logger.error('tRPC OpenAI chat completion with fallback error', error, {
                    requestId,
                    userId: ctx.user?.id,
                    model: input.model,
                });

                // Re-throw with user-friendly message
                if (error instanceof Error) {
                    throw new Error(error.message);
                }

                throw new Error('An unexpected error occurred while processing your request');
            }
        }),

    /**
     * Get service health and usage statistics
     * Returns current rate limit status and service metrics
     */
    getServiceHealth: protectedProcedure
        .query(async ({ ctx }) => {
            const requestId = `health_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

            try {
                logger.info('tRPC OpenAI service health request', {
                    requestId,
                    userId: ctx.user?.id,
                });

                // Initialize OpenAI service
                const openaiService = new OpenAIService();

                // Get service health information
                const health = await openaiService.healthCheck();

                logger.info('tRPC OpenAI service health successful', {
                    requestId,
                    userId: ctx.user?.id,
                    healthy: health.healthy,
                });

                return {
                    healthy: health.healthy,
                    rateLimits: health.details.rateLimit,
                    metrics: health.details.metrics,
                    cache: health.details.cache,
                    circuitBreaker: health.details.circuitBreaker,
                };

            } catch (error) {
                logger.error('tRPC OpenAI service health error', error, {
                    requestId,
                    userId: ctx.user?.id,
                });

                // Return basic health info even if service check fails
                return {
                    healthy: false,
                    rateLimits: {
                        requestsRemaining: 0,
                        tokensRemaining: 0,
                        resetTime: new Date(),
                    },
                    metrics: {
                        totalRequests: 0,
                        successRate: 0,
                        avgResponseTime: 0,
                    },
                    cache: {
                        size: 0,
                        hitRate: 0,
                        avgTTL: 0,
                    },
                    circuitBreaker: {
                        state: 'UNKNOWN',
                        failures: 0,
                        lastFailure: null,
                    },
                };
            }
        }),
});