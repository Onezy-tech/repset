/**
 * Mock context utilities for testing tRPC procedures and services
 */

import { prisma } from "@/db";
import { PlatformRole } from "@/types/types";
import { vi } from 'vitest';
import type { Context } from "../../trpc";
import type { PublicServiceContext, ServiceContext } from "../../types/serviceContext";

/**
 * Creates a mock tRPC context for testing
 */
export function createMockContext(overrides: Partial<Context> = {}): Context {
    const defaultContext: Context = {
        auth: {
            userId: 'test-user-id',
            sessionId: 'test-session-id',
        },
        prisma: prisma,
        user: {
            id: 'test-user-id',
            clerkId: 'test-clerk-id',
            platformRoles: PlatformRole.USER,
        },
        requestId: 'test-request-id',
    };

    return {
        ...defaultContext,
        ...overrides,
    };
}

/**
 * Creates a mock service context for testing service functions
 */
export function createMockServiceContext(overrides: Partial<ServiceContext> = {}): ServiceContext {
    const defaultServiceContext: ServiceContext = {
        prisma: prisma,
        user: {
            id: 'test-user-id',
            clerkId: 'test-clerk-id',
        },
        requestId: 'test-request-id',
    };

    return {
        ...defaultServiceContext,
        ...overrides,
    };
}

/**
 * Creates a mock public service context for testing public operations
 */
export function createMockPublicServiceContext(overrides: Partial<PublicServiceContext> = {}): PublicServiceContext {
    const defaultPublicServiceContext: PublicServiceContext = {
        prisma: prisma,
        requestId: 'test-request-id',
    };

    return {
        ...defaultPublicServiceContext,
        ...overrides,
    };
}

/**
 * Creates a mock authenticated context for testing protected procedures
 */
export function createMockAuthenticatedContext(overrides: Partial<Context> = {}): Context {
    return createMockContext({
        auth: {
            userId: 'authenticated-user-id',
            sessionId: 'authenticated-session-id',
        },
        user: {
            id: 'authenticated-user-id',
            clerkId: 'authenticated-clerk-id',
            platformRoles: PlatformRole.USER,
        },
        ...overrides,
    });
}

/**
 * Creates a mock admin context for testing admin procedures
 */
export function createMockAdminContext(overrides: Partial<Context> = {}): Context {
    return createMockContext({
        auth: {
            userId: 'admin-user-id',
            sessionId: 'admin-session-id',
        },
        user: {
            id: 'admin-user-id',
            clerkId: 'admin-clerk-id',
            platformRoles: PlatformRole.ADMIN,
        },
        ...overrides,
    });
}

/**
 * Creates a mock super admin context for testing super admin procedures
 */
export function createMockSuperAdminContext(overrides: Partial<Context> = {}): Context {
    return createMockContext({
        auth: {
            userId: 'superadmin-user-id',
            sessionId: 'superadmin-session-id',
        },
        user: {
            id: 'superadmin-user-id',
            clerkId: 'superadmin-clerk-id',
            platformRoles: PlatformRole.SUPERADMIN,
        },
        ...overrides,
    });
}

/**
 * Creates a mock unauthenticated context for testing public procedures
 */
export function createMockUnauthenticatedContext(overrides: Partial<Context> = {}): Context {
    return createMockContext({
        auth: {
            userId: null,
            sessionId: null,
        },
        user: null,
        ...overrides,
    });
}

/**
 * Mock Prisma client factory for testing
 */
export function createMockPrisma() {
    return {
        user: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            count: vi.fn(),
        },
        gym: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            count: vi.fn(),
        },
        userRole: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            count: vi.fn(),
        },
        gymSubscription: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            count: vi.fn(),
        },
        payment: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            count: vi.fn(),
        },
        attendance: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            count: vi.fn(),
        },
        adminProfile: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            count: vi.fn(),
        },
        memberProfile: {
            findUnique: vi.fn(),
            findMany: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            count: vi.fn(),
        },
        // Add $transaction mock for transaction operations
        $transaction: vi.fn(),
        // Add other common Prisma methods
        $connect: vi.fn(),
        $disconnect: vi.fn(),
        $executeRaw: vi.fn(),
        $queryRaw: vi.fn(),
    };
}

/**
 * Creates a mock context with a mocked Prisma client
 */
export function createMockContextWithMockedPrisma(overrides: Partial<Context> = {}): Context & { mockPrisma: ReturnType<typeof createMockPrisma> } {
    const mockPrisma = createMockPrisma();

    const context = createMockContext({
        prisma: mockPrisma as any,
        ...overrides,
    });

    return {
        ...context,
        mockPrisma,
    };
}

/**
 * Creates a mock service context with a mocked Prisma client
 */
export function createMockServiceContextWithMockedPrisma(overrides: Partial<ServiceContext> = {}): ServiceContext & { mockPrisma: ReturnType<typeof createMockPrisma> } {
    const mockPrisma = createMockPrisma();

    const serviceContext = createMockServiceContext({
        prisma: mockPrisma as any,
        ...overrides,
    });

    return {
        ...serviceContext,
        mockPrisma,
    };
}