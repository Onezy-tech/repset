/**
 * Tests for OpenAI streaming functionality
 * Covers streaming chat completion, error handling, cleanup, and fallback mechanisms
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatCompletionRequest, StreamCompletionRequest } from '../../../types/openai';
import { OpenAIService } from '../openai';

// Mock OpenAI SDK
vi.mock('openai', () => {
    return {
        default: vi.fn().mockImplementation(() => ({
            chat: {
                completions: {
                    create: vi.fn(),
                },
            },
            models: {
                list: vi.fn(),
            },
        })),
    };
});

// Mock logger
vi.mock('../../logger', () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
        warn: vi.fn(),
        debug: vi.fn(),
    },
}));

// Mock environment config
vi.mock('../../env', () => ({
    openaiConfig: {
        apiKey: 'test-api-key',
        baseURL: 'https://api.openai.com/v1',
        timeout: 30000,
        maxRetries: 3,
        rateLimits: {
            requestsPerMinute: 60,
            tokensPerMinute: 90000,
        },
    },
}));

describe('OpenAI Streaming Service', () => {
    let openaiService: OpenAIService;
    let mockOpenAIClient: any;

    beforeEach(() => {
        vi.clearAllMocks();
        openaiService = new OpenAIService();
        mockOpenAIClient = (openaiService as any).client;
    });

    afterEach(() => {
        vi.clearAllTimers();
    });

    describe('streamChatCompletion', () => {
        const mockStreamRequest: StreamCompletionRequest = {
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: 'Hello, world!' }],
            stream: true,
            temperature: 0.7,
            maxTokens: 100,
        };

        it('should successfully create a streaming response', async () => {
            // Mock successful streaming response
            const mockStream = createMockStream([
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

            mockOpenAIClient.chat.completions.create.mockResolvedValue(mockStream);

            const response = await openaiService.streamChatCompletion(mockStreamRequest);

            expect(response.success).toBe(true);
            expect(response.data).toBeDefined();
            expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledWith({
                model: 'gpt-3.5-turbo',
                messages: mockStreamRequest.messages,
                temperature: 0.7,
                max_tokens: 100,
                stream: true,
                user: undefined,
                top_p: undefined,
                frequency_penalty: undefined,
                presence_penalty: undefined,
                stop: undefined,
            });
        });

        it('should handle streaming errors gracefully', async () => {
            const mockError = new Error('API Error');
            mockOpenAIClient.chat.completions.create.mockRejectedValue(mockError);

            const response = await openaiService.streamChatCompletion(mockStreamRequest);

            expect(response.success).toBe(false);
            expect(response.error).toBeDefined();
            expect(response.error?.userMessage).toContain('error');
        });

        it('should validate request parameters', async () => {
            const invalidRequest = {
                model: 'gpt-3.5-turbo',
                messages: [],
                stream: true,
            } as StreamCompletionRequest;

            const response = await openaiService.streamChatCompletion(invalidRequest);

            expect(response.success).toBe(false);
            expect(response.error?.code).toBe('OPENAI_INVALID_REQUEST');
        });

        it('should handle rate limiting', async () => {
            // Simulate rate limit exceeded by making many requests
            const requests = Array(100).fill(mockStreamRequest);

            // First request should succeed
            mockOpenAIClient.chat.completions.create.mockResolvedValue(createMockStream([]));

            const firstResponse = await openaiService.streamChatCompletion(mockStreamRequest);
            expect(firstResponse.success).toBe(true);

            // Subsequent requests should be rate limited
            const responses = await Promise.all(
                requests.map(req => openaiService.streamChatCompletion(req))
            );

            const rateLimitedResponses = responses.filter(r => !r.success);
            expect(rateLimitedResponses.length).toBeGreaterThan(0);
        });

        it('should provide stream cleanup functionality', async () => {
            const mockStream = createMockStream([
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

            mockOpenAIClient.chat.completions.create.mockResolvedValue(mockStream);

            const response = await openaiService.streamChatCompletion(mockStreamRequest);

            expect(response.success).toBe(true);
            expect(response.data).toBeDefined();

            // Check that abort method is available
            const stream = response.data as any;
            expect(typeof stream.abort).toBe('function');

            // Test cleanup
            stream.abort();
            // Should not throw error
        });
    });

    describe('chatCompletionWithFallback', () => {
        const mockRequest: ChatCompletionRequest = {
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: 'Hello, world!' }],
            temperature: 0.7,
            maxTokens: 100,
        };

        it('should use streaming when preferred and supported', async () => {
            const mockStreamResponse = {
                id: 'chatcmpl-test',
                object: 'chat.completion',
                created: Date.now(),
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

            // Mock streaming to work
            const mockStream = createMockStream([
                {
                    id: 'chatcmpl-test',
                    object: 'chat.completion.chunk',
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        delta: { content: 'Hello there!' },
                        finish_reason: 'stop',
                    }],
                    usage: { total_tokens: 15 },
                },
            ]);

            mockOpenAIClient.chat.completions.create.mockResolvedValue(mockStream);

            const response = await openaiService.chatCompletionWithFallback(
                mockRequest,
                'user123',
                true // prefer streaming
            );

            expect(response.success).toBe(true);
            expect(response.data?.choices[0]?.message.content).toBe('Hello there!');
        });

        it('should fallback to non-streaming when streaming fails', async () => {
            const mockNonStreamResponse = {
                id: 'chatcmpl-test',
                object: 'chat.completion',
                created: Date.now(),
                model: 'gpt-3.5-turbo',
                choices: [{
                    index: 0,
                    message: { role: 'assistant', content: 'Hello there!' },
                    finish_reason: 'stop',
                }],
                usage: {
                    prompt_tokens: 10,
                    completion_tokens: 5,
                    total_tokens: 15,
                },
            };

            // First call (streaming) fails, second call (non-streaming) succeeds
            mockOpenAIClient.chat.completions.create
                .mockRejectedValueOnce(new Error('Streaming failed'))
                .mockResolvedValueOnce(mockNonStreamResponse);

            const response = await openaiService.chatCompletionWithFallback(
                mockRequest,
                'user123',
                true // prefer streaming
            );

            expect(response.success).toBe(true);
            expect(response.data?.choices[0]?.message.content).toBe('Hello there!');
            expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(2);
        });

        it('should use non-streaming when not preferred', async () => {
            const mockNonStreamResponse = {
                id: 'chatcmpl-test',
                object: 'chat.completion',
                created: Date.now(),
                model: 'gpt-3.5-turbo',
                choices: [{
                    index: 0,
                    message: { role: 'assistant', content: 'Hello there!' },
                    finish_reason: 'stop',
                }],
                usage: {
                    prompt_tokens: 10,
                    completion_tokens: 5,
                    total_tokens: 15,
                },
            };

            mockOpenAIClient.chat.completions.create.mockResolvedValue(mockNonStreamResponse);

            const response = await openaiService.chatCompletionWithFallback(
                mockRequest,
                'user123',
                false // don't prefer streaming
            );

            expect(response.success).toBe(true);
            expect(response.data?.choices[0]?.message.content).toBe('Hello there!');
            expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(1);
            expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledWith(
                expect.objectContaining({ stream: false })
            );
        });
    });

    describe('isStreamingSupported', () => {
        it('should return true for supported models', () => {
            const supportedModels = [
                'gpt-3.5-turbo',
                'gpt-4',
                'gpt-4-turbo',
                'gpt-4o-mini',
                'gpt-4o',
            ];

            supportedModels.forEach(model => {
                const request = { model, messages: [] } as ChatCompletionRequest;
                const isSupported = (openaiService as any).isStreamingSupported(request);
                expect(isSupported).toBe(true);
            });
        });
    });

    describe('streamToSingleResponse', () => {
        it('should convert stream chunks to single response', async () => {
            const mockChunks = [
                {
                    id: 'chatcmpl-test',
                    object: 'chat.completion.chunk',
                    created: 1234567890,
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
                    created: 1234567890,
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        delta: { content: ' there!' },
                        finish_reason: 'stop',
                    }],
                    usage: { total_tokens: 15 },
                },
            ];

            const mockStream = createMockStream(mockChunks);
            const originalRequest = {
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: 'Hi' }],
            } as ChatCompletionRequest;

            const response = await (openaiService as any).streamToSingleResponse(
                mockStream,
                originalRequest
            );

            expect(response.id).toBe('chatcmpl-test');
            expect(response.model).toBe('gpt-3.5-turbo');
            expect(response.choices[0]?.message.content).toBe('Hello there!');
            expect(response.choices[0]?.finishReason).toBe('stop');
            expect(response.usage.totalTokens).toBe(15);
        });

        it('should handle empty streams', async () => {
            const mockStream = createMockStream([]);
            const originalRequest = {
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: 'Hi' }],
            } as ChatCompletionRequest;

            const response = await (openaiService as any).streamToSingleResponse(
                mockStream,
                originalRequest
            );

            expect(response.choices[0]?.message.content).toBe('');
            expect(response.model).toBe('gpt-3.5-turbo');
        });
    });
});

// Helper function to create mock async generator stream
function createMockStream(chunks: any[]): AsyncGenerator<any, void, unknown> {
    return (async function* () {
        for (const chunk of chunks) {
            yield chunk;
        }
    })();
}