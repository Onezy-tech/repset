import { vi } from 'vitest';

// Mock Prisma client
vi.mock('@/db', () => ({
    prisma: {
        user: {
            findUnique: vi.fn(),
        },
        adminProfile: {
            findUnique: vi.fn(),
            create: vi.fn(),
        },
        featureDefinition: {
            findUnique: vi.fn(),
        },
        memberProfile: {
            count: vi.fn(),
        },
        userRole: {
            count: vi.fn(),
        },
        gym: {
            count: vi.fn(),
        },
    },
}));

// Mock console methods to reduce noise in tests
global.console = {
    ...console,
    error: vi.fn(),
    warn: vi.fn(),
    log: vi.fn(),
};
