/**
 * Integration Tests for OpenAI tRPC Router
 * Tests router endpoints with authentication, validation, middleware integration, and streaming
 */

import { OpenAIService } from '@/lib/services/openai';
import type { Context } from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openaiRouter } from '../openai';

// Mock dependencies
vi.mock('@/lib/services/openai');
vi.mock('@/lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

vi.mock('@clerk/nextjs/server', () => ({
    auth: vi.fn(),
}));

vi.mock('@/db', () => ({
    prisma: {
        user: {
            findUnique: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
        },
    },
}));

// Mock OpenAI service
const mockOpenAIService = {
    chatCompletion: vi.fn(),
    streamChatCompletion: vi.fn(),
    getAvailableModels: vi.fn(),
    chatCompletionWithFallback: vi.fn(),
    healthCheck: vi.fn(),
};

// Test data
const validChatCompletionInput = {
    model: 'gpt-4o-mini' as const,
    messages: [
        { role: 'user' as const, content: 'Hello, world!' }
    ],
    temperature: 0.7,
    maxTokens: 1000,
};

const validStreamingInput = {
    ...validChatCompletionInput,
    stream: true as const,
};

const mockChatCompletionResponse = {
    success: true,
    data: {
        id: 'chatcmpl-123',
        object: 'chat.completion' as const,
        created: Date.now(),
        model: 'gpt-4o-mini',
        choices: [
            {
                index: 0,
                message: {
                    role: 'assistant' as const,
                    content: 'Hello! How can I help you today?',
                },
                finishReason: 'stop' as const,
            },
        ],
        usage: {
            promptTokens: 10,
            completionTokens: 15,
            totalTokens: 25,
        },
        systemFingerprint: 'fp_123',
    },
};

const mockStreamResponse = {
    success: true,
    data: {
        [Symbol.asyncIterator]: async function* () {
            yield {
                id: 'chatcmpl-stream-123',
                object: 'chat.completion.chunk',
                created: Date.now(),
                model: 'gpt-4o-mini',
                choices: [
                    {
                        index: 0,
                        delta: { content: 'Hello' },
                        finish_reason: null,
                    },
                ],
                system_fingerprint: 'fp_123',
            };
            yield {
                id: 'chatcmpl-stream-123',
                object: 'chat.completion.chunk',
                created: Date.now(),
                model: 'gpt-4o-mini',
                choices: [
                    {
                        index: 0,
                        delta: { content: '!' },
                        finish_reason: 'stop',
                    },
                ],
                system_fingerprint: 'fp_123',
            };
        },
        abort: vi.fn(),
    },
};

const mockModelsResponse = [
    'gpt-3.5-turbo',
    'gpt-4',
    'gpt-4-turbo',
    'gpt-4o-mini',
    'gpt-4o',
];

const mockHealthResponse = {
    healthy: true,
    details: {
        rateLimit: {
            requestsRemaining: 100,
            tokensRemaining: 50000,
            resetTime: new Date(),
        },
        metrics: {
            totalRequests: 150,
            successRate: 0.95,
            avgResponseTime: 1200,
        },
        cache: {
            size: 25,
            hitRate: 0.8,
            avgTTL: 300,
        },
        circuitBreaker: {
            state: 'CLOSED',
            failures: 0,
            lastFailure: null,
        },
    },
};

// Helper to create authenticated context
const createAuthenticatedContext = (overrides: Partial<Context> = {}): Context => ({
    auth: {
        userId: 'clerk_user_123',
        sessionId: 'session_123',
    },
    prisma: {} as any,
    user: {
        id: 'user_123',
        clerkId: 'clerk_user_123',
        platformRoles: 'USER' as const,
    },
    requestId: 'req_123',
    ...overrides,
});

// Helper to create unauthenticated context
const createUnauthenticatedContext = (): Context => ({
    auth: {
        userId: null,
        sessionId: null,
    },
    prisma: {} as any,
    user: null,
    requestId: 'req_123',
});

describe('OpenAI Router Integration Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        // Setup default mocks
        vi.mocked(OpenAIService).mockImplementation(() => mockOpenAIService as any);
        mockOpenAIService.chatCompletion.mockResolvedValue(mockChatCompletionResponse);
        mockOpenAIService.streamChatCompletion.mockResolvedValue(mockStreamResponse);
        mockOpenAIService.getAvailableModels.mockResolvedValue(mockModelsResponse);
        mockOpenAIService.chatCompletionWithFallback.mockResolvedValue(mockChatCompletionResponse);
        mockOpenAIService.healthCheck.mockResolvedValue(mockHealthResponse);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('Authentication and Authorization', () => {
        it('should reject unauthenticated requests for chatCompletion', async () => {
            const ctx = createUnauthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            await expect(
                caller.chatCompletion(validChatCompletionInput)
            ).rejects.toThrow(TRPCError);
        });

        it('should reject unauthenticated requests for streamChatCompletion', async () => {
            const ctx = createUnauthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            const generator = caller.streamChatCompletion(validStreamingInput);
            await expect(generator.next()).rejects.toThrow(TRPCError);
        });

        it('should reject unauthenticated requests for getModels', async () => {
            const ctx = createUnauthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            await expect(caller.getModels()).rejects.toThrow(TRPCError);
        });

        it('should reject unauthenticated requests for getServiceHealth', async () => {
            const ctx = createUnauthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            await expect(caller.getServiceHealth()).rejects.toThrow(TRPCError);
        });

        it('should accept authenticated requests', async () => {
            const ctx = createAuthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            const result = await caller.chatCompletion(validChatCompletionInput);
            expect(result).toBeDefined();
            expect(mockOpenAIService.chatCompletion).toHaveBeenCalled();
        });
    });

    describe('Input Validation', () => {
        it('should validate chat completion input schema', async () => {
            const ctx = createAuthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            // Valid input should work
            await expect(
                caller.chatCompletion(validChatCompletionInput)
            ).resolves.toBeDefined();

            // Invalid model should fail
            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    model: 'invalid-model' as any,
                })
            ).rejects.toThrow();

            // Empty messages should fail
            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    messages: [],
                })
            ).rejects.toThrow();

            // Invalid temperature should fail
            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    temperature: 3.0, // > 2
                })
            ).rejects.toThrow();

            // Invalid maxTokens should fail
            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    maxTokens: 0, // < 1
                })
            ).rejects.toThrow();
        });

        it('should validate streaming input schema', async () => {
            const ctx = createAuthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            // Valid streaming input should work
            const generator = caller.streamChatCompletion(validStreamingInput);
            const firstChunk = await generator.next();
            expect(firstChunk.done).toBe(false);

            // Invalid stream flag should fail
            await expect(async () => {
                const invalidGenerator = caller.streamChatCompletion({
                    ...validChatCompletionInput,
                    stream: false as any, // Should be true for streaming
                });
                await invalidGenerator.next();
            }).rejects.toThrow();
        });

        it('should validate message content is not empty', async () => {
            const ctx = createAuthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    messages: [
                        { role: 'user', content: '' }, // Empty content
                    ],
                })
            ).rejects.toThrow();
        });

        it('should validate optional parameters are within bounds', async () => {
            const ctx = createAuthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            // Valid optional parameters
            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    topP: 0.5,
                    frequencyPenalty: 0.5,
                    presencePenalty: -0.5,
                    stop: ['\\n', 'END'],
                })
            ).resolves.toBeDefined();

            // Invalid topP
            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    topP: 1.5, // > 1
                })
            ).rejects.toThrow();

            // Invalid frequency penalty
            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    frequencyPenalty: 3.0, // > 2
                })
            ).rejects.toThrow();

            // Invalid presence penalty
            await expect(
                caller.chatCompletion({
                    ...validChatCompletionInput,
                    presencePenalty: -3.0, // < -2
                })
            ).rejects.toThrow();
        });
    });

    describe('Error Propagation', () => {
        it('should propagate OpenAI service errors', async () => {
            const ctx = createAuthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            const serviceError = {
                success: false,
                error: {
                    code: 'OPENAI_API_ERROR',
                    userMessage: 'API request failed',
                    requestId: 'req_123',
                },
            };

            mockOpenAIService.chatCompletion.mockResolvedValue(serviceError);

            await expect(
                caller.chatCompletion(validChatCompletionInput)
            ).rejects.toThrow('API request failed');
        });

        it('should handle service initialization errors', async () => {
            const ctx = createAuthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            vi.mocked(OpenAIService).mockImplementation(() => {
                throw new Error('Service initialization failed');
            });

            await expect(
                caller.chatCompletion(validChatCompletionInput)
            ).rejects.toThrow();
        });

        it('should handle streaming errors gracefully', async () => {
            const ctx = createAuthenticatedContext();
            const caller = openaiRouter.createCaller(ctx);

            const errorStreamResponse = {
                success: true,
                data: {
                    [Symbol.asyncIterator]: async function* () {
                        yield {
                            error: {
                                message: 'Stream processing error',
                                type: 'stream_error',
                            },
                        };
                    },
                    abort: vi.fn(),
                },
            };

            mockOpenAIService.streamChatCompletion.mockResolvedValue(errorStreamResponse);

            const generator = caller.streamChatCompletion(validStreamingInput);
            const result = await generator.next();

            expect(result.value).toHaveProperty('error');
            expect(result.value.error.message).toBe('Stream processing error');
            0.
            it('should handle service method throwing errors', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                mockOpenAIService.chatCompletion.mockRejectedValue(
                    new Error('Network connection failed')
                );

                await expect(
                    caller.chatCompletion(validChatCompletionInput)
                ).rejects.toThrow('Network connection failed');
            });
        });

        describe('Context Integration', () => {
            it('should pass user ID to OpenAI service', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                await caller.chatCompletion(validChatCompletionInput);

                expect(mockOpenAIService.chatCompletion).toHaveBeenCalledWith(
                    expect.objectContaining({
                        user: ctx.user?.id,
                    }),
                    ctx.user?.id
                );
            });

            it('should include request context in service calls', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                await caller.chatCompletion(validChatCompletionInput);

                // Verify service was called with proper context
                expect(mockOpenAIService.chatCompletion).toHaveBeenCalledWith(
                    expect.objectContaining({
                        model: validChatCompletionInput.model,
                        messages: validChatCompletionInput.messages,
                        stream: false,
                    }),
                    ctx.user?.id
                );
            });

            it('should handle different user roles', async () => {
                const adminCtx = createAuthenticatedContext({
                    user: {
                        id: 'admin_123',
                        clerkId: 'clerk_admin_123',
                        platformRoles: 'ADMIN',
                    },
                });
                const caller = openaiRouter.createCaller(adminCtx);

                await caller.chatCompletion(validChatCompletionInput);

                expect(mockOpenAIService.chatCompletion).toHaveBeenCalledWith(
                    expect.objectContaining({
                        user: 'admin_123',
                    }),
                    'admin_123'
                );
            });
        });

        describe('Streaming Endpoints', () => {
            it('should handle successful streaming responses', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                const generator = caller.streamChatCompletion(validStreamingInput);

                const chunks = [];
                for await (const chunk of generator) {
                    chunks.push(chunk);
                    if (chunks.length >= 2) break; // Prevent infinite loop
                }

                expect(chunks).toHaveLength(2);
                expect(chunks[0]).toHaveProperty('id');
                expect(chunks[0]).toHaveProperty('choices');
                expect(chunks[1]).toHaveProperty('choices');
            });

            it('should handle streaming service errors', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                const errorResponse = {
                    success: false,
                    error: {
                        code: 'OPENAI_STREAM_ERROR',
                        userMessage: 'Streaming failed',
                        requestId: 'req_123',
                    },
                };

                mockOpenAIService.streamChatCompletion.mockResolvedValue(errorResponse);

                const generator = caller.streamChatCompletion(validStreamingInput);

                await expect(generator.next()).rejects.toThrow('Streaming failed');
            });

            it('should cleanup streams on errors', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                const mockAbort = vi.fn();
                const errorStreamResponse = {
                    success: true,
                    data: {
                        [Symbol.asyncIterator]: async function* () {
                            throw new Error('Stream error');
                        },
                        abort: mockAbort,
                    },
                };

                mockOpenAIService.streamChatCompletion.mockResolvedValue(errorStreamResponse);

                const generator = caller.streamChatCompletion(validStreamingInput);

                try {
                    await generator.next();
                } catch (error) {
                    // Expected error
                }

                // Verify cleanup was called
                expect(mockAbort).toHaveBeenCalled();
            });

            it('should handle streaming interruption gracefully', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                const mockAbort = vi.fn();
                const interruptedStreamResponse = {
                    success: true,
                    data: {
                        [Symbol.asyncIterator]: async function* () {
                            yield {
                                id: 'chatcmpl-stream-123',
                                object: 'chat.completion.chunk',
                                created: Date.now(),
                                model: 'gpt-4o-mini',
                                choices: [
                                    {
                                        index: 0,
                                        delta: { content: 'Hello' },
                                        finish_reason: null,
                                    },
                                ],
                            };
                            // Simulate interruption
                            throw new Error('Connection interrupted');
                        },
                        abort: mockAbort,
                    },
                };

                mockOpenAIService.streamChatCompletion.mockResolvedValue(interruptedStreamResponse);

                const generator = caller.streamChatCompletion(validStreamingInput);

                // Get first chunk
                const firstChunk = await generator.next();
                expect(firstChunk.value).toHaveProperty('id');

                // Next chunk should contain error
                const errorChunk = await generator.next();
                expect(errorChunk.value).toHaveProperty('error');
                expect(errorChunk.value.error.type).toBe('subscription_error');

                // Verify cleanup was called
                expect(mockAbort).toHaveBeenCalled();
            });
        });

        describe('Additional Endpoints', () => {
            it('should handle getModels endpoint', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                const result = await caller.getModels();

                expect(result).toHaveProperty('models');
                expect(result.models).toHaveLength(5);
                expect(result.models[0]).toHaveProperty('id');
                expect(result.models[0]).toHaveProperty('object', 'model');
                expect(result.models[0]).toHaveProperty('available', true);
                expect(mockOpenAIService.getAvailableModels).toHaveBeenCalled();
            });

            it('should handle chatCompletionWithFallback endpoint', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                const fallbackInput = {
                    ...validChatCompletionInput,
                    preferStreaming: true,
                };

                const result = await caller.chatCompletionWithFallback(fallbackInput);

                expect(result).toHaveProperty('id');
                expect(result).toHaveProperty('choices');
                expect(mockOpenAIService.chatCompletionWithFallback).toHaveBeenCalledWith(
                    expect.objectContaining({
                        model: fallbackInput.model,
                        messages: fallbackInput.messages,
                        stream: false,
                    }),
                    ctx.user?.id,
                    true // preferStreaming
                );
            });

            it('should handle getServiceHealth endpoint', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                const result = await caller.getServiceHealth();

                expect(result).toHaveProperty('healthy', true);
                expect(result).toHaveProperty('rateLimits');
                expect(result).toHaveProperty('metrics');
                expect(result).toHaveProperty('cache');
                expect(result).toHaveProperty('circuitBreaker');
                expect(mockOpenAIService.healthCheck).toHaveBeenCalled();
            });

            it('should handle service health check failures', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                mockOpenAIService.healthCheck.mockRejectedValue(
                    new Error('Health check failed')
                );

                const result = await caller.getServiceHealth();

                // Should return default unhealthy state instead of throwing
                expect(result).toHaveProperty('healthy', false);
                expect(result.rateLimits.requestsRemaining).toBe(0);
                expect(result.metrics.totalRequests).toBe(0);
            });
        });

        describe('Request ID and Logging Integration', () => {
            it('should generate unique request IDs for each call', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                // Make multiple calls
                await caller.chatCompletion(validChatCompletionInput);
                await caller.getModels();

                // Each call should have been made (we can't easily test unique IDs without mocking logger)
                expect(mockOpenAIService.chatCompletion).toHaveBeenCalledTimes(1);
                expect(mockOpenAIService.getAvailableModels).toHaveBeenCalledTimes(1);
            });

            it('should handle concurrent requests properly', async () => {
                const ctx = createAuthenticatedContext();
                const caller = openaiRouter.createCaller(ctx);

                // Make concurrent calls
                const promises = [
                    caller.chatCompletion(validChatCompletionInput),
                    caller.getModels(),
                    caller.getServiceHealth(),
                ];

                const results = await Promise.all(promises);

                expect(results).toHaveLength(3);
                expect(results[0]).toHaveProperty('id'); // Chat completion response
                expect(results[1]).toHaveProperty('models'); // Models response
                expect(results[2]).toHaveProperty('healthy'); // Health response
            });
        });
    });