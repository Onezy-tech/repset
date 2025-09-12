/**
 * OpenAI Service Integration Test
 * This test verifies the service can be instantiated and basic functionality works
 */

import { describe, expect, it } from 'vitest';
import { OpenAIService } from '../openai';

describe('OpenAI Service Integration', () => {
    it('should create service instance with default config', () => {
        const service = new OpenAIService();
        expect(service).toBeInstanceOf(OpenAIService);
    });

    it('should throw error for missing API key', () => {
        expect(() => new OpenAIService({ apiKey: '' })).toThrow('OpenAI API key is required');
    });

    it('should provide rate limit info', () => {
        const service = new OpenAIService();
        const rateLimitInfo = service.getRateLimitInfo();

        expect(rateLimitInfo).toHaveProperty('requestsRemaining');
        expect(rateLimitInfo).toHaveProperty('tokensRemaining');
        expect(rateLimitInfo).toHaveProperty('resetTime');
        expect(typeof rateLimitInfo.requestsRemaining).toBe('number');
        expect(typeof rateLimitInfo.tokensRemaining).toBe('number');
        expect(rateLimitInfo.resetTime).toBeInstanceOf(Date);
    });

    it('should clear cache without errors', () => {
        const service = new OpenAIService();
        expect(() => service.clearCache()).not.toThrow();
    });

    it('should handle invalid chat completion request', async () => {
        const service = new OpenAIService();

        const result = await service.chatCompletion({
            model: '' as any,
            messages: [],
        });

        expect(result.success).toBe(false);
        expect(result.error?.code).toBe('VALIDATION_ERROR');
        expect(result.error?.userMessage).toBe('Invalid request parameters');
    });

    it('should handle invalid streaming request', async () => {
        const service = new OpenAIService();

        const result = await service.streamChatCompletion({
            model: '' as any,
            messages: [],
            stream: true,
        });

        expect(result.success).toBe(false);
        expect(result.error?.code).toBe('VALIDATION_ERROR');
        expect(result.error?.userMessage).toBe('Invalid request parameters');
    });

    it('should return available models', async () => {
        const service = new OpenAIService();
        const models = await service.getAvailableModels();

        expect(Array.isArray(models)).toBe(true);
        expect(models.length).toBeGreaterThan(0);
        // Should at least include default models
        expect(models).toContain('gpt-3.5-turbo');
    });
});