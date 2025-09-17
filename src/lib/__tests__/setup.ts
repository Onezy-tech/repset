import '@testing-library/jest-dom';
import React from 'react';
import { vi } from 'vitest';

import { mockCrypto } from './mocks/crypto';
import { createMockPrisma, mockExerciseApiResponse, mockFilterOptions } from './mocks/database';

// Make React available globally for tests
global.React = React;

// Set up test environment variables before any imports
Object.defineProperty(process.env, 'NODE_ENV', {
  value: 'test',
  writable: true,
  configurable: true,
});
process.env.SUBSCRIPTION_ENCRYPTION_KEY = 'test-encryption-key-for-testing-32-chars';
process.env.NEXTAUTH_SECRET = 'test-secret';
process.env.DATABASE_URL = 'file:./test.db'; // Use SQLite for tests
process.env.RAZORPAY_WEBHOOK_SECRET = 'test-webhook-secret';
process.env.RAZORPAY_KEY_ID = 'test-key-id';
process.env.RAZORPAY_KEY_SECRET = 'test-key-secret';

// Initialize test infrastructure
// setupTestInfrastructure(); // TODO: Implement if needed

// Mock Prisma Client
vi.mock('@/server/db', () => ({
  prisma: createMockPrisma(),
}));

// Mock external fetch calls with realistic responses
global.fetch = vi.fn().mockImplementation((url: string) => {
  if (url.includes('exercises')) {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve(mockExerciseApiResponse),
    });
  }
  if (url.includes('filter-options')) {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve(mockFilterOptions),
    });
  }
  return Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ success: true, data: [] }),
  });
});

// Mock crypto module for consistent test results
vi.mock('crypto', async (importOriginal) => {
  const actual = await importOriginal<typeof import('crypto')>();
  return {
    ...actual,
    default: {
      ...actual,
      ...mockCrypto,
    },
    ...mockCrypto,
  };
});

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  error: vi.fn(),
  warn: vi.fn(),
  log: vi.fn(),
};