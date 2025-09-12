/**
 * Integration tests for OpenAI tRPC streaming router
 * Tests streaming endpoints, authentication, error handling, and cleanup
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openaiRouter } from '../openai';

// Mock OpenAI Service
vi.mock('../../../lib/services/openai', () => ({
    OpenAIService: vi.fn().mockImplementation(() => ({
        streamChatCompletion: vi.fn(),
        chatCompletionWithFallback: vi.fn(),
        chatCompletion: vi.fn(),
        getAvailableModels: vi.fn(),
        healthCheck: vi.fn(),
    })),
}));

// Mock logger
vi.mock('../../../lib/logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

describe('OpenAI tRPC Streaming Router', () => {
    let mockOpenAIService: any;

    beforeEach(() => {
        vi.clearAllMocks();
        const { OpenAIService } = require('../../../lib/services/openai');
        mockOpenAIService = new OpenAIService();
    });

    afterEach(() => {
        vi.clearAllTimers();
    });

    describe('streamChatCompletion subscription', () => {
        const mockStreamRequest = {
            model: 'gpt-3.5-turbo' as const,
            messages: [{ role: 'user' as const, content: 'Hello, world!' }],
            stream: true as const,
            temperature: 0.7,
            maxTokens: 100,
        };

        const mockContext = {
            user: { id: 'user123' },
        };

        it('should handle successful streaming', async () => {
            // Mock successful streaming response
            const mockStream = createMockAsyncGenerator([
                {
                    id: 'chatcmpl-test',
                    object: 'chat.completion.chunk',
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        delta: { content: 'Hello' },
                        finish_reason: null,
                    }],
                },
                {
                    id: 'chatcmpl-test',
                    object: 'chat.completion.chunk',
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        delta: { content: ' there!' },
                        finish_reason: 'stop',
                    }],
                },
            ]);

            mockOpenAIService.streamChatCompletion.mockResolvedValue({
                success: true,
                data: mockStream,
            });

            // Create subscription generator
            const subscription = openaiRouter.createCaller(mockContext).streamChatCompletion(mockStreamRequest);

            const chunks: any[] = [];
            for await (const chunk of subscription) {
                chunks.push(chunk);
            }

            expect(chunks).toHaveLength(2);
            expect(chunks[0].choices[0].delta.content).toBe('Hello');
            expect(chunks[1].choices[0].delta.content).toBe(' there!');
            expect(chunks[1].choices[0].finishReason).toBe('stop');
        });

        it('should handle service errors', async () => {
            mockOpenAIService.streamChatCompletion.mockResolvedValue({
                success: false,
                error: {
                    code: 'OPENAI_API_ERROR',
                    userMessage: 'API request failed',
                    requestId: 'test-request-id',
                },
            });

            const subscription = openaiRouter.createCaller(mockContext).streamChatCompletion(mockStreamRequest);

            const chunks: any[] = [];
            for await (const chunk of subscription) {
                chunks.push(chunk);
            }

            expect(chunks).toHaveLength(1);
            expect(chunks[0].error).toBeDefined();
            expect(chunks[0].error.message).toContain('API request failed');
        });

        it('should handle streaming errors during iteration', async () => {
            // Mock stream that throws error during iteration
            const mockStream = createMockAsyncGenerator([
                {
                    id: 'chatcmpl-test',
                    object: 'chat.completion.chunk',
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        delta: { content: 'Hello' },
                        finish_reason: null,
                    }],
                },
            ], new Error('Stream error'));

            mockOpenAIService.streamChatCompletion.mockResolvedValue({
                success: true,
                data: mockStream,
            });

            const subscription = openaiRouter.createCaller(mockContext).streamChatCompletion(mockStreamRequest);

            const chunks: any[] = [];
            for await (const chunk of subscription) {
                chunks.push(chunk);
            }

            // Should get the first chunk and then an error chunk
            expect(chunks.length).toBeGreaterThanOrEqual(1);
            const lastChunk = chunks[chunks.length - 1];
            expect(lastChunk.error || lastChunk.choices?.[0]?.finish_reason === 'error').toBeTruthy();
        });

        it('should handle client disconnection', async () => {
            const mockStream = createMockAsyncGenerator([
                {
                    id: 'chatcmpl-test',
                    object: 'chat.completion.chunk',
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        delta: { content: 'Hello' },
                        finish_reason: null,
                    }],
                },
            ]);

            // Add abort method to mock stream
            (mockStream as any).abort = vi.fn();

            mockOpenAIService.streamChatCompletion.mockResolvedValue({
                success: true,
                data: mockStream,
            });

            // Create abort controller to simulate client disconnect
            const abortController = new AbortController();

            // Start subscription
            const subscription = openaiRouter.createCaller(mockContext).streamChatCompletion(
                mockStreamRequest,
                { signal: abortController.signal } as any
            );

            // Simulate client disconnect after short delay
            setTimeout(() => {
                abortController.abort();
            }, 10);

            const chunks: any[] = [];
            try {
                for await (const chunk of subscription) {
                    chunks.push(chunk);
                }
            } catch (error) {
                // Expected to be aborted
            }

            // Verify cleanup was called
            expect((mockStream as any).abort).toHaveBeenCalled();
        });

        it('should validate input parameters', async () => {
            const invalidRequest = {
                model: 'gpt-3.5-turbo' as const,
                messages: [], // Empty messages should fail validation
                stream: true as const,
            };

            expect(async () => {
                const subscription = openaiRouter.createCaller(mockContext).streamChatCompletion(invalidRequest);
                for await (const chunk of subscription) {
                    // Should not reach here
                }
            }).rejects.toThrow();
        });

        it('should include user ID in service calls', async () => {
            const mockStream = createMockAsyncGenerator([]);
            mockOpenAIService.streamChatCompletion.mockResolvedValue({
                success: true,
                data: mockStream,
            });

            const subscription = openaiRouter.createCaller(mockContext).streamChatCompletion(mockStreamRequest);

            // Consume the subscription
            for await (const chunk of subscription) {
                // Just consume
            }

            expect(mockOpenAIService.streamChatCompletion).toHaveBeenCalledWith(
                expect.objectContaining({
                    user: 'user123',
                }),
                'user123'
            );
        });
    });

    describe('chatCompletionWithFallback mutation', () => {
        const mockRequest = {
            model: 'gpt-3.5-turbo' as const,
            messages: [{ role: 'user' as const, content: 'Hello, world!' }],
            temperature: 0.7,
            maxTokens: 100,
            preferStreaming: true,
        };

        const mockContext = {
            user: { id: 'user123' },
        };

        it('should handle successful fallback completion', async () => {
            const mockResponse = {
                id: 'chatcmpl-test',
                model: 'gpt-3.5-turbo',
                choices: [{
                    index: 0,
                    message: { role: 'assistant', content: 'Hello there!' },
                    finishReason: 'stop',
                }],
                usage: {
                    promptTokens: 10,
                    completionTokens: 5,
                    totalTokens: 15,
                },
                systemFingerprint: 'test-fingerprint',
            };

            mockOpenAIService.chatCompletionWithFallback.mockResolvedValue({
                success: true,
                data: mockResponse,
            });

            const result = await openaiRouter.createCaller(mockContext).chatCompletionWithFallback(mockRequest);

            expect(result.id).toBe('chatcmpl-test');
            expect(result.model).toBe('gpt-3.5-turbo');
            expect(result.choices[0].message.content).toBe('Hello there!');
            expect(result.usage.totalTokens).toBe(15);
        });

        it('should handle service errors', async () => {
            mockOpenAIService.chatCompletionWithFallback.mockResolvedValue({
                success: false,
                error: {
                    code: 'OPENAI_API_ERROR',
                    userMessage: 'API request failed',
                    requestId: 'test-request-id',
                },
            });

            await expect(
                openaiRouter.createCaller(mockContext).chatCompletionWithFallback(mockRequest)
            ).rejects.toThrow('API request failed');
        });

        it('should pass preferStreaming parameter correctly', async () => {
            const mockResponse = {
                id: 'chatcmpl-test',
                model: 'gpt-3.5-turbo',
                choices: [{
                    index: 0,
                    message: { role: 'assistant', content: 'Hello there!' },
                    finishReason: 'stop',
                }],
                usage: {
                    promptTokens: 10,
                    completionTokens: 5,
                    totalTokens: 15,
                },
            };

            mockOpenAIService.chatCompletionWithFallback.mockResolvedValue({
                success: true,
                data: mockResponse,
            });

            await openaiRouter.createCaller(mockContext).chatCompletionWithFallback({
                ...mockRequest,
                preferStreaming: false,
            });

            expect(mockOpenAIService.chatCompletionWithFallback).toHaveBeenCalledWith(
                expect.objectContaining({
                    model: 'gpt-3.5-turbo',
                    messages: mockRequest.messages,
                    user: 'user123',
                }),
                'user123',
                false // preferStreaming
            );
        });

        it('should validate input parameters', async () => {
            const invalidRequest = {
                model: 'gpt-3.5-turbo' as const,
                messages: [], // Empty messages should fail validation
                preferStreaming: true,
            };

            await expect(
                openaiRouter.createCaller(mockContext).chatCompletionWithFallback(invalidRequest)
            ).rejects.toThrow();
        });
    });

    describe('Authentication', () => {
        it('should require authentication for streaming', async () => {
            const unauthenticatedContext = { user: null };

            await expect(async () => {
                const subscription = openaiRouter.createCaller(unauthenticatedContext).streamChatCompletion({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                    stream: true,
                });

                for await (const chunk of subscription) {
                    // Should not reach here
                }
            }).rejects.toThrow();
        });

        it('should require authentication for fallback completion', async () => {
            const unauthenticatedContext = { user: null };

            await expect(
                openaiRouter.createCaller(unauthenticatedContext).chatCompletionWithFallback({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                })
            ).rejects.toThrow();
        });
    });
});

// Helper function to create mock async generator
function createMockAsyncGenerator(chunks: any[], errorAfter?: Error): AsyncGenerator<any, void, unknown> {
    return (async function* () {
        for (const chunk of chunks) {
            yield chunk;
        }
        if (errorAfter) {
            throw errorAfter;
        }
    })();
}