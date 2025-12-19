/**
 * Row-Level Security (RLS) utilities for database-level access control
 * 
 * This service provides utilities to work with PostgreSQL Row-Level Security policies
 * that enforce gym-specific data access at the database level.
 */

import type {  PrismaClient  } from "@/lib/prisma/generated/client";
import { db } from "../../db";

/**
 * Type for Prisma transaction client
 */
type PrismaTransaction = Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;

/**
 * Union type for both full PrismaClient and transaction client
 */
type PrismaClientOrTransaction = PrismaClient | PrismaTransaction;

/**
 * Sets the current user ID in the database session for RLS policies
 * This must be called before any database operations that rely on RLS
 */
export async function setCurrentUserForRLS(
    userId: string,
    prismaClient: PrismaClientOrTransaction = db
): Promise<void> {
    try {
        await prismaClient.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to set current user for RLS:', error);
        throw new Error('Failed to configure database security context');
    }
}

/**
 * Clears the current user ID from the database session
 * Should be called after operations are complete to clean up
 */
export async function clearCurrentUserForRLS(
    prismaClient: PrismaClientOrTransaction = db
): Promise<void> {
    try {
        await prismaClient.$executeRaw`SELECT set_config('app.current_user_id', '', true)`;
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to clear current user for RLS:', error);
        // Don't throw here as this is cleanup
    }
}

/**
 * Executes a function with RLS context set for a specific user
 * Automatically handles setting and clearing the user context
 */
export async function withRLSContext<T>(
    userId: string,
    operation: (prisma: PrismaClientOrTransaction) => Promise<T>,
    prismaClient: PrismaClientOrTransaction = db
): Promise<T> {
    await setCurrentUserForRLS(userId, prismaClient);

    try {
        return await operation(prismaClient);
    } finally {
        await clearCurrentUserForRLS(prismaClient);
    }
}

/**
 * Validates that RLS is properly configured for a table
 * Used for testing and verification
 */
export async function validateRLSEnabled(
    tableName: string,
    prismaClient: PrismaClientOrTransaction = db
): Promise<boolean> {
    try {
        const result = await prismaClient.$queryRaw<Array<{ rowsecurity: boolean }>>`
      SELECT rowsecurity 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename = ${tableName}
    `;

        return result[0]?.rowsecurity ?? false;
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Failed to check RLS status for table ${tableName}:`, error);
        return false;
    }
}

/**
 * Gets all tables with RLS enabled
 * Useful for auditing and verification
 */
export async function getRLSEnabledTables(
    prismaClient: PrismaClientOrTransaction = db
): Promise<string[]> {
    try {
        const result = await prismaClient.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      AND rowsecurity = true
      ORDER BY tablename
    `;

        return result.map(row => row.tablename);
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get RLS enabled tables:', error);
        return [];
    }
}

/**
 * Checks if a user has access to a specific gym at the database level
 * This directly queries the RLS functions for verification
 */
export async function checkUserGymAccess(
    userId: string,
    gymId: string,
    prismaClient: PrismaClientOrTransaction = db
): Promise<boolean> {
    try {
        const result = await prismaClient.$queryRaw<Array<{ has_access: boolean }>>`
      SELECT user_has_gym_access(${userId}, ${gymId}) as has_access
    `;

        return result[0]?.has_access ?? false;
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to check user gym access:', error);
        return false;
    }
}

/**
 * Checks if a user has a specific role in a gym at the database level
 */
export async function checkUserGymRole(
    userId: string,
    gymId: string,
    requiredRole: 'MEMBER' | 'STAFF' | 'ADMIN',
    prismaClient: PrismaClientOrTransaction = db
): Promise<boolean> {
    try {
        const result = await prismaClient.$queryRaw<Array<{ has_role: boolean }>>`
      SELECT user_has_gym_role(${userId}, ${gymId}, ${requiredRole}) as has_role
    `;

        return result[0]?.has_role ?? false;
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to check user gym role:', error);
        return false;
    }
}

/**
 * Checks if a user is a platform admin at the database level
 */
export async function checkUserPlatformAdmin(
    userId: string,
    prismaClient: PrismaClientOrTransaction = db
): Promise<boolean> {
    try {
        const result = await prismaClient.$queryRaw<Array<{ is_admin: boolean }>>`
      SELECT user_is_platform_admin(${userId}) as is_admin
    `;

        return result[0]?.is_admin ?? false;
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to check user platform admin status:', error);
        return false;
    }
}

/**
 * RLS Context Manager class for more complex operations
 * Provides a cleaner interface for managing RLS context across multiple operations
 */
export class RLSContextManager {
    private userId: string | null = null;
    private prismaClient: PrismaClientOrTransaction;

    constructor(prismaClient: PrismaClientOrTransaction = db) {
        this.prismaClient = prismaClient;
    }

    /**
     * Sets the user context for subsequent operations
     */
    async setUser(userId: string): Promise<void> {
        this.userId = userId;
        await setCurrentUserForRLS(userId, this.prismaClient);
    }

    /**
     * Clears the user context
     */
    async clearUser(): Promise<void> {
        this.userId = null;
        await clearCurrentUserForRLS(this.prismaClient);
    }

    /**
     * Gets the current user ID
     */
    getCurrentUserId(): string | null {
        return this.userId;
    }

    /**
     * Executes an operation with the current user context
     */
    async execute<T>(operation: (prisma: PrismaClientOrTransaction) => Promise<T>): Promise<T> {
        if (!this.userId) {
            throw new Error('No user context set for RLS operations');
        }

        return await operation(this.prismaClient);
    }

    /**
     * Executes an operation with a temporary user context
     */
    async executeAs<T>(
        userId: string,
        operation: (prisma: PrismaClientOrTransaction) => Promise<T>
    ): Promise<T> {
        const originalUserId = this.userId;

        try {
            await this.setUser(userId);
            return await operation(this.prismaClient);
        } finally {
            if (originalUserId) {
                await this.setUser(originalUserId);
            } else {
                await this.clearUser();
            }
        }
    }
}

/**
 * Creates a new RLS context manager instance
 */
export function createRLSContextManager(prismaClient?: PrismaClient): RLSContextManager {
    return new RLSContextManager(prismaClient);
}
