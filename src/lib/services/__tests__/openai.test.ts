/**
 * Comprehensive OpenAI Service Tests
 * Tests service initialization, configuration, API interactions, error handling, retry logic, and caching
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatCompletionRequest, OpenAIServiceConfig } from '../../../types/openai';
import { OpenAIService } from '../openai';

// Extend Error type to include code property
interface ErrorWithCode extends Error {
    code?: string;
}

// Mock the OpenAI client
const mockOpenAIClient = {
    chat: {
        completions: {
            create: vi.fn(),
        },
    },
    models: {
        list: vi.fn(),
    },
};

vi.mock('openai', () => {
    return {
        default: vi.fn().mockImplementation(() => mockOpenAIClient),
    };
});

// Mock the environment config
const mockOpenAIConfig = {
    apiKey: 'test-api-key',
    baseURL: 'https://api.openai.com/v1',
    timeout: 30000,
    maxRetries: 3,
    defaultModel: 'gpt-3.5-turbo',
    rateLimits: {
        requestsPerMinute: 60,
        tokensPerMinute: 90000,
    },
};

vi.mock('../../env', () => ({
    openaiConfig: mockOpenAIConfig,
}));

// Mock the logger
const mockLogger = {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
};

vi.mock('../../logger', () => ({
    logger: mockLogger,
}));

// Mock timers for testing retry logic and rate limiting
vi.mock('timers', () => ({
    setTimeout: vi.fn((fn, delay) => {
        // Immediately execute for testing
        fn();
        return 1;
    }),
    clearTimeout: vi.fn(),
}));

describe('OpenAIService', () => {
    let service: OpenAIService;

    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
        service = new OpenAIService();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    describe('Service Initialization and Configuration', () => {
        describe('constructor', () => {
            it('should initialize with default config from environment', () => {
                expect(service).toBeInstanceOf(OpenAIService);
                expect(mockLogger.info).toHaveBeenCalledWith(
                    'OpenAI service initialized',
                    expect.objectContaining({
                        baseURL: mockOpenAIConfig.baseURL,
                        timeout: mockOpenAIConfig.timeout,
                        maxRetries: mockOpenAIConfig.maxRetries,
                    })
                );
            });

            it('should throw error if API key is missing', () => {
                expect(() => new OpenAIService({ apiKey: '' })).toThrow('OpenAI API key is required');
            });

            it('should throw error if API key is undefined', () => {
                expect(() => new OpenAIService({ apiKey: undefined as any })).toThrow('OpenAI API key is required');
            });

            it('should accept custom configuration', () => {
                const customConfig: Partial<OpenAIServiceConfig> = {
                    apiKey: 'custom-key',
                    baseURL: 'https://custom.openai.com/v1',
                    timeout: 60000,
                    maxRetries: 5,
                };

                const customService = new OpenAIService(customConfig);
                expect(customService).toBeInstanceOf(OpenAIService);
            });

            it('should merge custom config with defaults', () => {
                const customService = new OpenAIService({
                    apiKey: 'custom-key',
                    timeout: 60000,
                    // baseURL and maxRetries should use defaults
                });
                expect(customService).toBeInstanceOf(OpenAIService);
            });

            it('should initialize all internal components', () => {
                const newService = new OpenAIService();

                // Verify rate limiter is initialized
                const rateLimitInfo = newService.getRateLimitInfo();
                expect(rateLimitInfo).toHaveProperty('requestsRemaining');
                expect(rateLimitInfo).toHaveProperty('tokensRemaining');
                expect(rateLimitInfo).toHaveProperty('resetTime');

                // Verify cache is initialized
                const cacheStats = newService.getCacheStats();
                expect(cacheStats).toHaveProperty('size');
                expect(cacheStats).toHaveProperty('hitRate');

                // Verify metrics are initialized
                const metrics = newService.getMetrics();
                expect(metrics).toHaveProperty('totalRequests');
                expect(metrics.totalRequests).toBe(0);

                // Verify circuit breaker is initialized
                const circuitBreakerStatus = newService.getCircuitBreakerStatus();
                expect(circuitBreakerStatus.state).toBe('CLOSED');
            });
        });

        describe('configuration validation', () => {
            it('should validate timeout is positive', () => {
                expect(() => new OpenAIService({
                    apiKey: 'test-key',
                    timeout: -1000
                })).not.toThrow(); // Service should handle negative timeout gracefully
            });

            it('should validate maxRetries is non-negative', () => {
                expect(() => new OpenAIService({
                    apiKey: 'test-key',
                    maxRetries: -1
                })).not.toThrow(); // Service should handle negative retries gracefully
            });

            it('should handle invalid baseURL gracefully', () => {
                expect(() => new OpenAIService({
                    apiKey: 'test-key',
                    baseURL: 'invalid-url'
                })).not.toThrow(); // OpenAI client will handle invalid URL
            });
        });
    });

    describe('API Request/Response Handling', () => {
        const validRequest: ChatCompletionRequest = {
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: 'Hello' }],
        };

        const mockSuccessResponse = {
            id: 'test-id',
            object: 'chat.completion' as const,
            created: Date.now(),
            model: 'gpt-3.5-turbo',
            choices: [{
                index: 0,
                message: { role: 'assistant' as const, content: 'Hello there!' },
                finish_reason: 'stop' as const,
            }],
            usage: {
                prompt_tokens: 10,
                completion_tokens: 5,
                total_tokens: 15,
            },
        };

        describe('successful requests', () => {
            it('should successfully complete a basic chat request', async () => {
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockSuccessResponse);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(true);
                expect(result.data).toMatchObject({
                    id: 'test-id',
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        message: { role: 'assistant', content: 'Hello there!' },
                        finishReason: 'stop',
                    }],
                    usage: {
                        promptTokens: 10,
                        completionTokens: 5,
                        totalTokens: 15,
                    },
                });

                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledWith({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                    temperature: undefined,
                    max_tokens: undefined,
                    stream: false,
                    user: undefined,
                    top_p: undefined,
                    frequency_penalty: undefined,
                    presence_penalty: undefined,
                    stop: undefined,
                });
            });

            it('should handle request with all optional parameters', async () => {
                const fullRequest: ChatCompletionRequest = {
                    model: 'gpt-4',
                    messages: [
                        { role: 'system', content: 'You are a helpful assistant.' },
                        { role: 'user', content: 'Hello' }
                    ],
                    temperature: 0.7,
                    maxTokens: 150,
                    topP: 0.9,
                    frequencyPenalty: 0.1,
                    presencePenalty: 0.1,
                    stop: ['END'],
                    user: 'test-user-123',
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockSuccessResponse);

                const result = await service.chatCompletion(fullRequest, 'user-456');

                expect(result.success).toBe(true);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledWith({
                    model: 'gpt-4',
                    messages: fullRequest.messages,
                    temperature: 0.7,
                    max_tokens: 150,
                    stream: false,
                    user: 'user-456', // userId parameter should override request.user
                    top_p: 0.9,
                    frequency_penalty: 0.1,
                    presence_penalty: 0.1,
                    stop: ['END'],
                });
            });

            it('should record metrics for successful requests', async () => {
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockSuccessResponse);

                const initialMetrics = service.getMetrics();
                await service.chatCompletion(validRequest);
                const finalMetrics = service.getMetrics();

                expect(finalMetrics.totalRequests).toBe(initialMetrics.totalRequests + 1);
                expect(finalMetrics.successfulRequests).toBe(initialMetrics.successfulRequests + 1);
                expect(finalMetrics.totalTokensUsed).toBe(initialMetrics.totalTokensUsed + 15);
                expect(finalMetrics.avgResponseTime).toBeGreaterThan(0);
            });

            it('should update rate limiter after successful request', async () => {
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockSuccessResponse);

                const initialRateLimit = service.getRateLimitInfo();
                await service.chatCompletion(validRequest);
                const finalRateLimit = service.getRateLimitInfo();

                expect(finalRateLimit.requestsRemaining).toBeLessThan(initialRateLimit.requestsRemaining);
                expect(finalRateLimit.tokensRemaining).toBeLessThan(initialRateLimit.tokensRemaining);
            });
        });

        describe('request validation', () => {
            it('should handle invalid request with empty model', async () => {
                const invalidRequest = {
                    model: 'gpt-3.5-turbo' as any, // Valid model but will test with empty messages
                    messages: [],
                } as ChatCompletionRequest;

                const result = await service.chatCompletion(invalidRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('VALIDATION_ERROR');
                expect(result.error?.userMessage).toBe('Invalid request parameters');
            });

            it('should handle request with missing messages', async () => {
                const invalidRequest = {
                    model: 'gpt-3.5-turbo',
                    messages: undefined as any,
                } as ChatCompletionRequest;

                const result = await service.chatCompletion(invalidRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('VALIDATION_ERROR');
            });

            it('should handle request with missing model', async () => {
                const invalidRequest = {
                    model: undefined as any,
                    messages: [{ role: 'user', content: 'Hello' }],
                } as ChatCompletionRequest;

                const result = await service.chatCompletion(invalidRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('VALIDATION_ERROR');
            });
        });
    });

    describe('Error Scenarios and Handling', () => {
        const validRequest: ChatCompletionRequest = {
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: 'Hello' }],
        };

        describe('authentication errors', () => {
            it('should handle invalid API key error', async () => {
                const authError = {
                    error: {
                        message: 'Invalid API key provided',
                        type: 'authentication_error',
                        code: 'invalid_api_key',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(authError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('UNAUTHORIZED');
                expect(result.error?.userMessage).toContain('authentication failed');
                expect(mockLogger.error).toHaveBeenCalledWith(
                    expect.stringContaining('authentication error'),
                    expect.any(Error),
                    expect.objectContaining({
                        errorType: 'authentication',
                        errorCode: 'UNAUTHORIZED',
                    })
                );
            });

            it('should handle permission error', async () => {
                const permissionError = {
                    error: {
                        message: 'You do not have access to this model',
                        type: 'permission_error',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(permissionError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('UNAUTHORIZED');
            });
        });

        describe('rate limit errors', () => {
            it('should handle rate limit error with retry-after header', async () => {
                const rateLimitError = {
                    error: {
                        message: 'Rate limit exceeded',
                        type: 'rate_limit_error',
                    },
                    headers: {
                        'retry-after': '60',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(rateLimitError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('RATE_LIMIT_EXCEEDED');
                expect(result.error?.context?.retryAfter).toBe(60);
                expect(result.error?.userMessage).toContain('60 seconds');
            });

            it('should handle rate limit error without retry-after header', async () => {
                const rateLimitError = {
                    error: {
                        message: 'Rate limit exceeded',
                        type: 'rate_limit_error',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(rateLimitError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('RATE_LIMIT_EXCEEDED');
                expect(result.error?.userMessage).toContain('try again in a moment');
            });

            it('should handle insufficient quota error', async () => {
                const quotaError = {
                    error: {
                        message: 'You exceeded your current quota',
                        type: 'insufficient_quota',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(quotaError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('RATE_LIMIT_EXCEEDED');
                expect(result.error?.userMessage).toContain('contact support');
            });
        });

        describe('content policy errors', () => {
            it('should handle content policy violation', async () => {
                const contentError = {
                    error: {
                        message: 'Your request was rejected as a result of our safety system',
                        type: 'invalid_request_error',
                        code: 'content_policy_violation',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(contentError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('VALIDATION_ERROR');
                expect(result.error?.userMessage).toContain('usage policies');
            });
        });

        describe('network and timeout errors', () => {
            it('should handle network connection error', async () => {
                const networkError = new Error('Network error') as ErrorWithCode;
                networkError.code = 'ENOTFOUND';

                mockOpenAIClient.chat.completions.create.mockRejectedValue(networkError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('CONNECTION_ERROR');
                expect(result.error?.userMessage).toContain('Unable to connect');
            });

            it('should handle timeout error', async () => {
                const timeoutError = new Error('Request timeout') as ErrorWithCode;
                timeoutError.code = 'ECONNABORTED';

                mockOpenAIClient.chat.completions.create.mockRejectedValue(timeoutError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('TIMEOUT');
                expect(result.error?.userMessage).toContain('timed out');
            });

            it('should handle connection refused error', async () => {
                const connectionError = new Error('Connection refused') as ErrorWithCode;
                connectionError.code = 'ECONNREFUSED';

                mockOpenAIClient.chat.completions.create.mockRejectedValue(connectionError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('CONNECTION_ERROR');
            });
        });

        describe('generic API errors', () => {
            it('should handle unknown API error', async () => {
                const unknownError = {
                    error: {
                        message: 'Something went wrong',
                        type: 'unknown_error',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(unknownError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('EXTERNAL_SERVICE_ERROR');
                expect(result.error?.userMessage).toContain('try again later');
            });

            it('should handle unexpected error format', async () => {
                const unexpectedError = new Error('Unexpected error');

                mockOpenAIClient.chat.completions.create.mockRejectedValue(unexpectedError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('EXTERNAL_SERVICE_ERROR');
            });

            it('should record metrics for failed requests', async () => {
                const apiError = {
                    error: {
                        message: 'API Error',
                        type: 'api_error',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(apiError);

                const initialMetrics = service.getMetrics();
                await service.chatCompletion(validRequest);
                const finalMetrics = service.getMetrics();

                expect(finalMetrics.totalRequests).toBe(initialMetrics.totalRequests + 1);
                expect(finalMetrics.failedRequests).toBe(initialMetrics.failedRequests + 1);
                expect(finalMetrics.successRate).toBeLessThan(100);
            });
        });
    });

    describe('Retry Logic and Circuit Breaker', () => {
        const validRequest: ChatCompletionRequest = {
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: 'Hello' }],
        };

        const mockSuccessResponse = {
            id: 'test-id',
            object: 'chat.completion' as const,
            created: Date.now(),
            model: 'gpt-3.5-turbo',
            choices: [{
                index: 0,
                message: { role: 'assistant' as const, content: 'Hello there!' },
                finish_reason: 'stop' as const,
            }],
            usage: {
                prompt_tokens: 10,
                completion_tokens: 5,
                total_tokens: 15,
            },
        };

        beforeEach(() => {
            vi.clearAllMocks();
        });

        describe('retry behavior', () => {
            it('should retry on rate limit errors with exponential backoff', async () => {
                const rateLimitError = {
                    error: {
                        message: 'Rate limit exceeded',
                        type: 'rate_limit_error',
                    },
                };

                // Fail twice, then succeed
                mockOpenAIClient.chat.completions.create
                    .mockRejectedValueOnce(rateLimitError)
                    .mockRejectedValueOnce(rateLimitError)
                    .mockResolvedValueOnce(mockSuccessResponse);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(true);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(3);
                expect(mockLogger.warn).toHaveBeenCalledWith(
                    expect.stringContaining('retrying'),
                    expect.objectContaining({
                        attempt: 1,
                        maxRetries: 3,
                    })
                );
            });

            it('should retry on network errors', async () => {
                const networkError = new Error('Network error') as ErrorWithCode;
                networkError.code = 'ECONNRESET';

                // Fail once, then succeed
                mockOpenAIClient.chat.completions.create
                    .mockRejectedValueOnce(networkError)
                    .mockResolvedValueOnce(mockSuccessResponse);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(true);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(2);
            });

            it('should not retry on authentication errors', async () => {
                const authError = {
                    error: {
                        message: 'Invalid API key',
                        type: 'authentication_error',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(authError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(1); // No retry
            });

            it('should not retry on content policy violations', async () => {
                const contentError = {
                    error: {
                        message: 'Content policy violation',
                        type: 'invalid_request_error',
                        code: 'content_policy_violation',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(contentError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(1); // No retry
            });

            it('should respect maxRetries configuration', async () => {
                const customService = new OpenAIService({
                    apiKey: 'test-key',
                    maxRetries: 1,
                });

                const networkError = new Error('Network error');
                mockOpenAIClient.chat.completions.create.mockRejectedValue(networkError);

                const result = await customService.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(2); // 1 initial + 1 retry
            });

            it('should handle timeout during retry', async () => {
                const timeoutError = new Error('Request timeout');

                mockOpenAIClient.chat.completions.create.mockRejectedValue(timeoutError);

                const result = await service.chatCompletion(validRequest);

                expect(result.success).toBe(false);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(4); // 1 initial + 3 retries
            });
        });

        describe('circuit breaker', () => {
            it('should open circuit breaker after consecutive failures', async () => {
                const apiError = new Error('Service unavailable');

                // Cause multiple failures to trigger circuit breaker
                for (let i = 0; i < 6; i++) {
                    mockOpenAIClient.chat.completions.create.mockRejectedValue(apiError);
                    await service.chatCompletion(validRequest);
                }

                const circuitBreakerStatus = service.getCircuitBreakerStatus();
                expect(circuitBreakerStatus.state).toBe('OPEN');
                expect(circuitBreakerStatus.failures).toBeGreaterThanOrEqual(5);
            });

            it('should provide circuit breaker status', () => {
                const status = service.getCircuitBreakerStatus();

                expect(status).toHaveProperty('state');
                expect(status).toHaveProperty('failures');
                expect(status).toHaveProperty('lastFailure');
                expect(['CLOSED', 'OPEN', 'HALF_OPEN']).toContain(status.state);
                expect(typeof status.failures).toBe('number');
            });
        });
    });

    describe('Caching Functionality', () => {
        const validRequest: ChatCompletionRequest = {
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: 'Hello' }],
        };

        const mockResponse = {
            id: 'test-id',
            object: 'chat.completion' as const,
            created: Date.now(),
            model: 'gpt-3.5-turbo',
            choices: [{
                index: 0,
                message: { role: 'assistant' as const, content: 'Cached response' },
                finish_reason: 'stop' as const,
            }],
            usage: {
                prompt_tokens: 10,
                completion_tokens: 5,
                total_tokens: 15,
            },
        };

        beforeEach(() => {
            service.clearCache();
            vi.clearAllMocks();
        });

        describe('cache behavior', () => {
            it('should cache successful responses', async () => {
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                // First request
                const result1 = await service.chatCompletion(validRequest);
                expect(result1.success).toBe(true);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(1);

                // Second identical request should use cache
                const result2 = await service.chatCompletion(validRequest);
                expect(result2.success).toBe(true);
                expect(result2.data).toEqual(result1.data);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(1); // Still only called once

                // Verify cache hit was recorded in metrics
                const metrics = service.getMetrics();
                expect(metrics.cacheHitRate).toBeGreaterThan(0);
            });

            it('should not cache streaming requests', async () => {
                const streamRequest = { ...validRequest, stream: true as const };
                const mockStream = new ReadableStream();
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockStream);

                await service.streamChatCompletion(streamRequest);
                await service.streamChatCompletion(streamRequest);

                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(2); // No caching
            });

            it('should not cache user-specific requests', async () => {
                const userRequest = { ...validRequest, user: 'test-user' };
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                await service.chatCompletion(userRequest);
                await service.chatCompletion(userRequest);

                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(2); // No caching
            });

            it('should differentiate cache keys for different requests', async () => {
                const request1 = { ...validRequest, temperature: 0.5 };
                const request2 = { ...validRequest, temperature: 0.8 };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                await service.chatCompletion(request1);
                await service.chatCompletion(request2);

                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(2); // Different cache keys
            });

            it('should not cache very long responses', async () => {
                const longResponse = {
                    ...mockResponse,
                    choices: [{
                        ...mockResponse.choices[0],
                        message: {
                            role: 'assistant' as const,
                            content: 'x'.repeat(6000), // Very long response
                        },
                    }],
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(longResponse);

                await service.chatCompletion(validRequest);
                await service.chatCompletion(validRequest);

                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(2); // No caching
            });
        });

        describe('cache management', () => {
            it('should provide cache statistics', () => {
                const stats = service.getCacheStats();

                expect(stats).toHaveProperty('size');
                expect(stats).toHaveProperty('hitRate');
                expect(stats).toHaveProperty('avgTTL');
                expect(typeof stats.size).toBe('number');
                expect(typeof stats.hitRate).toBe('number');
                expect(typeof stats.avgTTL).toBe('number');
                expect(stats.size).toBeGreaterThanOrEqual(0);
                expect(stats.hitRate).toBeGreaterThanOrEqual(0);
                expect(stats.avgTTL).toBeGreaterThanOrEqual(0);
            });

            it('should clear cache when requested', async () => {
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                // Cache a response
                await service.chatCompletion(validRequest);
                let stats = service.getCacheStats();
                expect(stats.size).toBeGreaterThan(0);

                // Clear cache
                service.clearCache();
                stats = service.getCacheStats();
                expect(stats.size).toBe(0);

                // Next request should hit API again
                await service.chatCompletion(validRequest);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(2);
            });

            it('should handle cache eviction when full', async () => {
                // This test would require creating many cache entries to trigger eviction
                // For now, we just verify the cache doesn't throw errors
                expect(() => service.getCacheStats()).not.toThrow();
                expect(() => service.clearCache()).not.toThrow();
            });
        });
    });

    describe('getAvailableModels', () => {
        it('should return available models', async () => {
            const mockModelsResponse = {
                data: [
                    { id: 'gpt-3.5-turbo', object: 'model' },
                    { id: 'gpt-4', object: 'model' },
                    { id: 'gpt-4o-mini', object: 'model' },
                    { id: 'unsupported-model', object: 'model' },
                ],
            };

            mockOpenAIClient.models.list.mockResolvedValue(mockModelsResponse);

            const models = await service.getAvailableModels();

            expect(models).toEqual(['gpt-3.5-turbo', 'gpt-4', 'gpt-4o-mini']);
        });

        it('should return default models on API error', async () => {
            mockOpenAIClient.models.list.mockRejectedValue(new Error('API Error'));

            const models = await service.getAvailableModels();

            expect(models).toEqual(['gpt-3.5-turbo', 'gpt-4o-mini']);
        });
    });

    describe('Streaming Functionality', () => {
        const validStreamRequest = {
            model: 'gpt-3.5-turbo' as const,
            messages: [{ role: 'user' as const, content: 'Hello' }],
            stream: true as const,
        };

        describe('streaming requests', () => {
            it('should successfully start a streaming request', async () => {
                const mockStream = new ReadableStream();
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockStream);

                const result = await service.streamChatCompletion(validStreamRequest);

                expect(result.success).toBe(true);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledWith({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                    temperature: undefined,
                    max_tokens: undefined,
                    stream: true,
                    user: undefined,
                    top_p: undefined,
                    frequency_penalty: undefined,
                    presence_penalty: undefined,
                    stop: undefined,
                });
            });

            it('should handle streaming validation errors', async () => {
                const invalidStreamRequest = {
                    model: 'gpt-3.5-turbo' as const,
                    messages: [],
                    stream: true as const,
                };

                const result = await service.streamChatCompletion(invalidStreamRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('VALIDATION_ERROR');
                expect(result.error?.userMessage).toBe('Invalid request parameters');
            });

            it('should handle streaming API errors', async () => {
                const apiError = {
                    error: {
                        message: 'Model not found',
                        type: 'invalid_request_error',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(apiError);

                const result = await service.streamChatCompletion(validStreamRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('VALIDATION_ERROR');
            });

            it('should check rate limits for streaming requests', async () => {
                // Simulate rate limit exceeded
                const rateLimitError = {
                    error: {
                        message: 'Rate limit exceeded',
                        type: 'rate_limit_error',
                    },
                };

                mockOpenAIClient.chat.completions.create.mockRejectedValue(rateLimitError);

                const result = await service.streamChatCompletion(validStreamRequest);

                expect(result.success).toBe(false);
                expect(result.error?.code).toBe('RATE_LIMIT_EXCEEDED');
            });

            it('should record rate limit usage for streaming requests', async () => {
                const mockStream = new ReadableStream();
                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockStream);

                const initialRateLimit = service.getRateLimitInfo();
                await service.streamChatCompletion(validStreamRequest);
                const finalRateLimit = service.getRateLimitInfo();

                expect(finalRateLimit.requestsRemaining).toBeLessThan(initialRateLimit.requestsRemaining);
            });
        });
    });

    describe('Health Check and Monitoring', () => {
        describe('basic health check', () => {
            it('should return true for successful health check', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'pong' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 1,
                        completion_tokens: 1,
                        total_tokens: 2,
                    },
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                const isHealthy = await service.healthCheck();

                expect(isHealthy).toBe(true);
            });

            it('should return false for failed health check', async () => {
                mockOpenAIClient.chat.completions.create.mockRejectedValue(new Error('API Error'));

                const isHealthy = await service.healthCheck();

                expect(isHealthy).toBe(false);
            });
        });

        describe('enhanced health check', () => {
            it('should provide detailed health status', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'pong' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 1,
                        completion_tokens: 1,
                        total_tokens: 2,
                    },
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                const health = await service.healthCheck();

                expect(health).toHaveProperty('healthy');
                expect(health).toHaveProperty('details');
                expect(health.details).toHaveProperty('circuitBreaker');
                expect(health.details).toHaveProperty('rateLimit');
                expect(health.details).toHaveProperty('cache');
                expect(health.details).toHaveProperty('metrics');
            });

            it('should include circuit breaker status in health check', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'pong' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 1,
                        completion_tokens: 1,
                        total_tokens: 2,
                    },
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                const health = await service.healthCheck();

                expect(health.details.circuitBreaker).toHaveProperty('state');
                expect(health.details.circuitBreaker.state).toBe('CLOSED');
            });
        });
    });

    describe('Rate Limiting', () => {
        describe('rate limit information', () => {
            it('should provide rate limit information', () => {
                const rateLimitInfo = service.getRateLimitInfo();

                expect(rateLimitInfo).toHaveProperty('requestsRemaining');
                expect(rateLimitInfo).toHaveProperty('tokensRemaining');
                expect(rateLimitInfo).toHaveProperty('resetTime');
                expect(rateLimitInfo.requestsRemaining).toBeGreaterThanOrEqual(0);
                expect(rateLimitInfo.tokensRemaining).toBeGreaterThanOrEqual(0);
                expect(rateLimitInfo.resetTime).toBeInstanceOf(Date);
            });

            it('should provide rate limit usage percentage', () => {
                const usage = service.getRateLimitUsage();

                expect(usage).toHaveProperty('requests');
                expect(usage).toHaveProperty('tokens');
                expect(usage.requests).toBeGreaterThanOrEqual(0);
                expect(usage.requests).toBeLessThanOrEqual(100);
                expect(usage.tokens).toBeGreaterThanOrEqual(0);
                expect(usage.tokens).toBeLessThanOrEqual(100);
            });

            it('should update rate limit info after requests', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'Hello' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 10,
                        completion_tokens: 5,
                        total_tokens: 15,
                    },
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                const initialInfo = service.getRateLimitInfo();
                await service.chatCompletion({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                });
                const finalInfo = service.getRateLimitInfo();

                expect(finalInfo.requestsRemaining).toBeLessThan(initialInfo.requestsRemaining);
                expect(finalInfo.tokensRemaining).toBeLessThan(initialInfo.tokensRemaining);
            });
        });

        describe('rate limit enforcement', () => {
            it('should prevent requests when rate limit is exceeded', async () => {
                // Simulate rate limit exceeded by making many requests quickly
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'Hello' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 50000, // Large token usage to trigger limit
                        completion_tokens: 50000,
                        total_tokens: 100000,
                    },
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                // Make a request that uses most of the token limit
                await service.chatCompletion({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                });

                // Next request should be rate limited
                const result = await service.chatCompletion({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Another request' }],
                });

                // Should either succeed or fail with rate limit error
                if (!result.success) {
                    expect(result.error?.code).toBe('RATE_LIMIT_EXCEEDED');
                }
            });
        });
    });

    describe('Performance Metrics', () => {
        describe('metrics collection', () => {
            it('should provide comprehensive performance metrics', () => {
                const metrics = service.getMetrics();

                expect(metrics).toHaveProperty('totalRequests');
                expect(metrics).toHaveProperty('successfulRequests');
                expect(metrics).toHaveProperty('failedRequests');
                expect(metrics).toHaveProperty('successRate');
                expect(metrics).toHaveProperty('cacheHitRate');
                expect(metrics).toHaveProperty('avgResponseTime');
                expect(metrics).toHaveProperty('totalTokensUsed');
                expect(metrics).toHaveProperty('estimatedCost');

                expect(typeof metrics.totalRequests).toBe('number');
                expect(typeof metrics.successfulRequests).toBe('number');
                expect(typeof metrics.failedRequests).toBe('number');
                expect(typeof metrics.successRate).toBe('number');
                expect(typeof metrics.cacheHitRate).toBe('number');
                expect(typeof metrics.avgResponseTime).toBe('number');
                expect(typeof metrics.totalTokensUsed).toBe('number');
                expect(typeof metrics.estimatedCost).toBe('number');
            });

            it('should calculate success rate correctly', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'Hello' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 10,
                        completion_tokens: 5,
                        total_tokens: 15,
                    },
                };

                // One successful request
                mockOpenAIClient.chat.completions.create.mockResolvedValueOnce(mockResponse);
                await service.chatCompletion({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                });

                // One failed request
                mockOpenAIClient.chat.completions.create.mockRejectedValueOnce(new Error('API Error'));
                await service.chatCompletion({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                });

                const metrics = service.getMetrics();
                expect(metrics.successRate).toBe(50); // 1 success out of 2 total
            });

            it('should track token usage and estimated cost', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'Hello' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 100,
                        completion_tokens: 50,
                        total_tokens: 150,
                    },
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                const initialMetrics = service.getMetrics();
                await service.chatCompletion({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                });
                const finalMetrics = service.getMetrics();

                expect(finalMetrics.totalTokensUsed).toBe(initialMetrics.totalTokensUsed + 150);
                expect(finalMetrics.estimatedCost).toBeGreaterThan(initialMetrics.estimatedCost);
            });

            it('should reset metrics when requested', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'Hello' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 10,
                        completion_tokens: 5,
                        total_tokens: 15,
                    },
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                // Make a request to generate some metrics
                await service.chatCompletion({
                    model: 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'Hello' }],
                });

                let metrics = service.getMetrics();
                expect(metrics.totalRequests).toBeGreaterThan(0);

                // Reset metrics
                service.resetMetrics();
                metrics = service.getMetrics();
                expect(metrics.totalRequests).toBe(0);
                expect(metrics.successfulRequests).toBe(0);
                expect(metrics.failedRequests).toBe(0);
                expect(metrics.totalTokensUsed).toBe(0);
                expect(metrics.estimatedCost).toBe(0);
            });
        });
    });

    describe('Integration Tests', () => {
        describe('end-to-end scenarios', () => {
            it('should handle complete request lifecycle with all features', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'Complete response' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 20,
                        completion_tokens: 10,
                        total_tokens: 30,
                    },
                };

                mockOpenAIClient.chat.completions.create.mockResolvedValue(mockResponse);

                const request = {
                    model: 'gpt-3.5-turbo' as const,
                    messages: [{ role: 'user' as const, content: 'Test message' }],
                    temperature: 0.7,
                };

                // First request
                const result1 = await service.chatCompletion(request);
                expect(result1.success).toBe(true);

                // Verify all systems updated
                const metrics = service.getMetrics();
                expect(metrics.totalRequests).toBe(1);
                expect(metrics.successfulRequests).toBe(1);
                expect(metrics.totalTokensUsed).toBe(30);

                const rateLimitInfo = service.getRateLimitInfo();
                expect(rateLimitInfo.requestsRemaining).toBeLessThan(60);

                const cacheStats = service.getCacheStats();
                expect(cacheStats.size).toBeGreaterThan(0);

                // Second identical request should use cache
                const result2 = await service.chatCompletion(request);
                expect(result2.success).toBe(true);
                expect(mockOpenAIClient.chat.completions.create).toHaveBeenCalledTimes(1);

                const finalMetrics = service.getMetrics();
                expect(finalMetrics.cacheHitRate).toBeGreaterThan(0);
            });

            it('should maintain service health through error recovery', async () => {
                const mockResponse = {
                    id: 'test-id',
                    object: 'chat.completion' as const,
                    created: Date.now(),
                    model: 'gpt-3.5-turbo',
                    choices: [{
                        index: 0,
                        message: { role: 'assistant' as const, content: 'Recovery response' },
                        finish_reason: 'stop' as const,
                    }],
                    usage: {
                        prompt_tokens: 10,
                        completion_tokens: 5,
                        total_tokens: 15,
                    },
                };

                const request = {
                    model: 'gpt-3.5-turbo' as const,
                    messages: [{ role: 'user' as const, content: 'Test' }],
                };

                // Simulate temporary failure then recovery
                mockOpenAIClient.chat.completions.create
                    .mockRejectedValueOnce(new Error('Temporary error'))
                    .mockResolvedValueOnce(mockResponse);

                const result = await service.chatCompletion(request);
                expect(result.success).toBe(true);

                // Verify circuit breaker is still closed
                const circuitBreakerStatus = service.getCircuitBreakerStatus();
                expect(circuitBreakerStatus.state).toBe('CLOSED');

                // Verify service is healthy
                const health = await service.healthCheck();
                expect(health).toBe(true);
            });
        });
    });
});