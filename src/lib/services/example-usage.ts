/**
 * Example usage of the OpenAI service
 * This file demonstrates how to use the OpenAI service in the application
 */

import { ErrorHandler } from '../errors/error-handler';
import { logger } from '../logger';
import { openaiService } from './openai';

/**
 * Example: Simple chat completion
 */
export async function exampleChatCompletion() {
    try {
        const result = await openaiService.chatCompletion({
            model: 'gpt-3.5-turbo',
            messages: [
                { role: 'system', content: 'You are a helpful assistant.' },
                { role: 'user', content: 'Hello, how are you?' }
            ],
            temperature: 0.7,
            maxTokens: 150,
        });

        if (result.success) {
            logger.info('Chat completion successful', {
                model: result.data.model,
                tokensUsed: result.data.usage.totalTokens,
                response: result.data.choices[0]?.message.content,
            });
            return result.data.choices[0]?.message.content;
        } else {
            logger.error('Chat completion failed', result.error);
            throw new Error(result.error?.userMessage || 'Chat completion failed');
        }
    } catch (error) {
        ErrorHandler.logError(error, 'exampleChatCompletion');
        throw error;
    }
}

/**
 * Example: Streaming chat completion
 */
export async function exampleStreamingChat() {
    try {
        const result = await openaiService.streamChatCompletion({
            model: 'gpt-4o-mini',
            messages: [
                { role: 'user', content: 'Tell me a short story about AI.' }
            ],
            stream: true,
            temperature: 0.8,
        });

        if (result.success) {
            logger.info('Streaming chat started successfully');
            return result.data;
        } else {
            logger.error('Streaming chat failed', result.error);
            throw new Error(result.error?.userMessage || 'Streaming chat failed');
        }
    } catch (error) {
        ErrorHandler.logError(error, 'exampleStreamingChat');
        throw error;
    }
}

/**
 * Example: Get available models
 */
export async function exampleGetModels() {
    try {
        const models = await openaiService.getAvailableModels();
        logger.info('Available models retrieved', { count: models.length, models });
        return models;
    } catch (error) {
        ErrorHandler.logError(error, 'exampleGetModels');
        throw error;
    }
}

/**
 * Example: Health check
 */
export async function exampleHealthCheck() {
    try {
        const isHealthy = await openaiService.healthCheck();
        logger.info('OpenAI service health check', { isHealthy });
        return isHealthy;
    } catch (error) {
        ErrorHandler.logError(error, 'exampleHealthCheck');
        return false;
    }
}

/**
 * Example: Rate limit monitoring
 */
export function exampleRateLimitInfo() {
    try {
        const rateLimitInfo = openaiService.getRateLimitInfo();
        logger.info('Rate limit information', rateLimitInfo);
        return rateLimitInfo;
    } catch (error) {
        ErrorHandler.logError(error, 'exampleRateLimitInfo');
        throw error;
    }
}