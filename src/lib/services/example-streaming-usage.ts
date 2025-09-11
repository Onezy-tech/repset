/**
 * Example usage of OpenAI streaming functionality
 * Demonstrates how to use the streaming chat completion and fallback mechanisms
 */

import type { ChatCompletionRequest, StreamCompletionRequest } from '../../types/openai';
import { OpenAIService } from './openai';

/**
 * Example: Basic streaming chat completion
 */
export async function exampleStreamingChat() {
    const openaiService = new OpenAIService();

    const request: StreamCompletionRequest = {
        model: 'gpt-3.5-turbo',
        messages: [
            { role: 'system', content: 'You are a helpful assistant.' },
            { role: 'user', content: 'Tell me a short story about a robot.' }
        ],
        stream: true,
        temperature: 0.7,
        maxTokens: 200,
    };

    try {
        const response = await openaiService.streamChatCompletion(request, 'user123');

        if (response.success && response.data) {
            console.log('Streaming response:');

            let fullContent = '';
            for await (const chunk of response.data) {
                if (chunk.choices?.[0]?.delta?.content) {
                    const content = chunk.choices[0].delta.content;
                    fullContent += content;
                    process.stdout.write(content); // Stream to console
                }

                if (chunk.choices?.[0]?.finishReason === 'stop') {
                    console.log('\n\nStreaming completed!');
                    break;
                }
            }

            return fullContent;
        } else {
            console.error('Streaming failed:', response.error?.userMessage);
            return null;
        }
    } catch (error) {
        console.error('Error during streaming:', error);
        return null;
    }
}

/**
 * Example: Chat completion with automatic fallback
 */
export async function exampleChatWithFallback() {
    const openaiService = new OpenAIService();

    const request: ChatCompletionRequest = {
        model: 'gpt-4o-mini',
        messages: [
            { role: 'user', content: 'What is the capital of France?' }
        ],
        temperature: 0.3,
        maxTokens: 50,
    };

    try {
        // Try streaming first, fallback to non-streaming if needed
        const response = await openaiService.chatCompletionWithFallback(
            request,
            'user123',
            true // prefer streaming
        );

        if (response.success && response.data) {
            console.log('Response received:', {
                model: response.data.model,
                content: response.data.choices[0]?.message.content,
                tokensUsed: response.data.usage.totalTokens,
            });

            return response.data.choices[0]?.message.content;
        } else {
            console.error('Chat completion failed:', response.error?.userMessage);
            return null;
        }
    } catch (error) {
        console.error('Error during chat completion:', error);
        return null;
    }
}

/**
 * Example: Handling stream interruption and cleanup
 */
export async function exampleStreamWithCleanup() {
    const openaiService = new OpenAIService();

    const request: StreamCompletionRequest = {
        model: 'gpt-3.5-turbo',
        messages: [
            { role: 'user', content: 'Write a long essay about artificial intelligence.' }
        ],
        stream: true,
        temperature: 0.7,
        maxTokens: 1000,
    };

    try {
        const response = await openaiService.streamChatCompletion(request, 'user123');

        if (response.success && response.data) {
            const stream = response.data as any;
            let chunkCount = 0;

            // Set up cleanup after 5 seconds (simulating user cancellation)
            const timeoutId = setTimeout(() => {
                console.log('\nUser cancelled - cleaning up stream...');
                if (typeof stream.abort === 'function') {
                    stream.abort();
                }
            }, 5000);

            try {
                for await (const chunk of stream) {
                    chunkCount++;

                    if (chunk.choices?.[0]?.delta?.content) {
                        process.stdout.write(chunk.choices[0].delta.content);
                    }

                    if (chunk.choices?.[0]?.finishReason === 'stop') {
                        console.log('\n\nStream completed naturally');
                        clearTimeout(timeoutId);
                        break;
                    }
                }
            } catch (error) {
                console.log('\nStream was interrupted:', error instanceof Error ? error.message : error);
            } finally {
                clearTimeout(timeoutId);
                console.log(`\nProcessed ${chunkCount} chunks`);
            }
        }
    } catch (error) {
        console.error('Error setting up stream:', error);
    }
}

/**
 * Example: Error handling and retry scenarios
 */
export async function exampleErrorHandling() {
    const openaiService = new OpenAIService();

    // Test with invalid model to trigger error
    const invalidRequest: StreamCompletionRequest = {
        model: 'invalid-model' as any,
        messages: [
            { role: 'user', content: 'Hello' }
        ],
        stream: true,
    };

    try {
        const response = await openaiService.streamChatCompletion(invalidRequest, 'user123');

        if (!response.success) {
            console.log('Expected error occurred:', {
                code: response.error?.code,
                message: response.error?.userMessage,
                errorType: response.error?.context?.errorType,
            });

            // Try fallback with valid model
            console.log('Attempting fallback with valid model...');

            const fallbackRequest: ChatCompletionRequest = {
                model: 'gpt-3.5-turbo',
                messages: invalidRequest.messages,
                temperature: 0.7,
            };

            const fallbackResponse = await openaiService.chatCompletionWithFallback(
                fallbackRequest,
                'user123',
                false // don't prefer streaming for fallback
            );

            if (fallbackResponse.success && fallbackResponse.data) {
                console.log('Fallback successful:', fallbackResponse.data.choices[0]?.message.content);
            }
        }
    } catch (error) {
        console.error('Unexpected error:', error);
    }
}

/**
 * Example: Performance monitoring
 */
export async function examplePerformanceMonitoring() {
    const openaiService = new OpenAIService();

    console.log('Initial metrics:', openaiService.getMetrics());
    console.log('Rate limit usage:', openaiService.getRateLimitUsage());

    // Make a few requests
    const requests = [
        { role: 'user' as const, content: 'Hello' },
        { role: 'user' as const, content: 'How are you?' },
        { role: 'user' as const, content: 'Tell me a joke' },
    ];

    for (const message of requests) {
        const request: ChatCompletionRequest = {
            model: 'gpt-3.5-turbo',
            messages: [message],
            maxTokens: 50,
        };

        const response = await openaiService.chatCompletion(request, 'user123');

        if (response.success) {
            console.log(`Request completed: ${response.data?.usage.totalTokens} tokens`);
        }
    }

    console.log('Final metrics:', openaiService.getMetrics());
    console.log('Cache stats:', openaiService.getCacheStats());
    console.log('Circuit breaker status:', openaiService.getCircuitBreakerStatus());
}

// Export all examples for easy testing
export const streamingExamples = {
    basicStreaming: exampleStreamingChat,
    chatWithFallback: exampleChatWithFallback,
    streamWithCleanup: exampleStreamWithCleanup,
    errorHandling: exampleErrorHandling,
    performanceMonitoring: examplePerformanceMonitoring,
};