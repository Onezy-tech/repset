import { vi } from 'vitest';
import type { Context } from '../../trpc';

/**
 * Creates a mock context for tRPC testing
 */
export function createMockContext(): Context {
    return {
        auth: {
            userId: 'test-user-id',
            sessionId: 'test-session-id',
        },
        prisma: {
            // Mock Prisma client methods as needed
            user: {
                findUnique: vi.fn(),
                findMany: vi.fn(),
                create: vi.fn(),
                update: vi.fn(),
                delete: vi.fn(),
            },
            gym: {
                findUnique: vi.fn(),
                findMany: vi.fn(),
                create: vi.fn(),
                update: vi.fn(),
                delete: vi.fn(),
            },
            gymSubscription: {
                findMany: vi.fn(),
                count: vi.fn(),
                aggregate: vi.fn(),
                groupBy: vi.fn(),
            },
            payment: {
                findMany: vi.fn(),
                aggregate: vi.fn(),
            },
            attendance: {
                findMany: vi.fn(),
                groupBy: vi.fn(),
            },
            userRole: {
                findUnique: vi.fn(),
                findFirst: vi.fn(),
                findMany: vi.fn(),
            },
            adminProfile: {
                findUnique: vi.fn(),
            },
            $queryRawUnsafe: vi.fn(),
        } as any,
        user: {
            id: 'test-user-id',
            clerkId: 'test-clerk-id',
            platformRoles: 'USER' as const,
        },
        requestId: 'test-request-id',
    };
}
