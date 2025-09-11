/**
 * Tests for environment configuration and validation
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('Environment Configuration', () => {
    let originalEnv: NodeJS.ProcessEnv;

    beforeEach(() => {
        // Save original environment
        originalEnv = { ...process.env };
    });

    afterEach(() => {
        // Restore original environment
        process.env = originalEnv;
        // Clear module cache to ensure fresh imports
        delete require.cache[require.resolve('../env')];
    });

    it('should validate required OpenAI environment variables', () => {
        // Set required environment variables
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
        process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_123';
        process.env.CLERK_SECRET_KEY = 'sk_test_123';
        process.env.OPENAI_API_KEY = 'sk-test-123';

        // Import after setting env vars
        const { env, openaiConfig } = require('../env');

        expect(env.OPENAI_API_KEY).toBe('sk-test-123');
        expect(env.OPENAI_BASE_URL).toBe('https://api.openai.com/v1');
        expect(env.OPENAI_TIMEOUT).toBe(30000);
        expect(env.OPENAI_MAX_RETRIES).toBe(3);
        expect(env.OPENAI_DEFAULT_MODEL).toBe('gpt-3.5-turbo');
        expect(env.OPENAI_REQUESTS_PER_MINUTE).toBe(60);
        expect(env.OPENAI_TOKENS_PER_MINUTE).toBe(90000);

        expect(openaiConfig.apiKey).toBe('sk-test-123');
        expect(openaiConfig.baseURL).toBe('https://api.openai.com/v1');
        expect(openaiConfig.timeout).toBe(30000);
        expect(openaiConfig.maxRetries).toBe(3);
        expect(openaiConfig.defaultModel).toBe('gpt-3.5-turbo');
        expect(openaiConfig.rateLimits.requestsPerMinute).toBe(60);
        expect(openaiConfig.rateLimits.tokensPerMinute).toBe(90000);
    });

    it('should throw error when OPENAI_API_KEY is missing', () => {
        // Set required environment variables except OpenAI API key
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
        process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_123';
        process.env.CLERK_SECRET_KEY = 'sk_test_123';
        delete process.env.OPENAI_API_KEY;

        expect(() => {
            require('../env');
        }).toThrow('Environment validation failed');
    });

    it('should use default values for optional OpenAI configuration', () => {
        // Set only required environment variables
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
        process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_123';
        process.env.CLERK_SECRET_KEY = 'sk_test_123';
        process.env.OPENAI_API_KEY = 'sk-test-123';

        // Remove optional OpenAI config
        delete process.env.OPENAI_BASE_URL;
        delete process.env.OPENAI_TIMEOUT;
        delete process.env.OPENAI_MAX_RETRIES;
        delete process.env.OPENAI_DEFAULT_MODEL;
        delete process.env.OPENAI_REQUESTS_PER_MINUTE;
        delete process.env.OPENAI_TOKENS_PER_MINUTE;

        const { env } = require('../env');

        expect(env.OPENAI_BASE_URL).toBe('https://api.openai.com/v1');
        expect(env.OPENAI_TIMEOUT).toBe(30000);
        expect(env.OPENAI_MAX_RETRIES).toBe(3);
        expect(env.OPENAI_DEFAULT_MODEL).toBe('gpt-3.5-turbo');
        expect(env.OPENAI_REQUESTS_PER_MINUTE).toBe(60);
        expect(env.OPENAI_TOKENS_PER_MINUTE).toBe(90000);
    });

    it('should validate custom OpenAI configuration values', () => {
        // Set custom OpenAI configuration
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
        process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_123';
        process.env.CLERK_SECRET_KEY = 'sk_test_123';
        process.env.OPENAI_API_KEY = 'sk-test-123';
        process.env.OPENAI_BASE_URL = 'https://custom.openai.com/v1';
        process.env.OPENAI_TIMEOUT = '45000';
        process.env.OPENAI_MAX_RETRIES = '5';
        process.env.OPENAI_DEFAULT_MODEL = 'gpt-4';
        process.env.OPENAI_REQUESTS_PER_MINUTE = '100';
        process.env.OPENAI_TOKENS_PER_MINUTE = '150000';

        const { env, openaiConfig } = require('../env');

        expect(env.OPENAI_BASE_URL).toBe('https://custom.openai.com/v1');
        expect(env.OPENAI_TIMEOUT).toBe(45000);
        expect(env.OPENAI_MAX_RETRIES).toBe(5);
        expect(env.OPENAI_DEFAULT_MODEL).toBe('gpt-4');
        expect(env.OPENAI_REQUESTS_PER_MINUTE).toBe(100);
        expect(env.OPENAI_TOKENS_PER_MINUTE).toBe(150000);

        expect(openaiConfig.baseURL).toBe('https://custom.openai.com/v1');
        expect(openaiConfig.timeout).toBe(45000);
        expect(openaiConfig.maxRetries).toBe(5);
        expect(openaiConfig.defaultModel).toBe('gpt-4');
        expect(openaiConfig.rateLimits.requestsPerMinute).toBe(100);
        expect(openaiConfig.rateLimits.tokensPerMinute).toBe(150000);
    });
});