/**
 * Lightweight error utilities for middleware (Edge Runtime compatible)
 * This file contains only the minimal utilities needed for middleware
 * without importing heavy dependencies like Prisma or tRPC
 */

/**
 * Generate a unique request ID
 */
export function generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Simple error context interface for middleware
 */
export interface MiddlewareErrorContext {
    requestId?: string;
    path?: string;
    method?: string;
    userAgent?: string;
    ip?: string;
}

/**
 * Simple error normalization for middleware
 */
export function normalizeError(error: unknown, context?: MiddlewareErrorContext) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;

    return {
        message: errorMessage,
        stack: errorStack,
        context,
        timestamp: new Date().toISOString(),
    };
}

/**
 * Simple error logging for middleware
 */
export function logError(normalizedError: ReturnType<typeof normalizeError>): void {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Middleware Error:', {
        message: normalizedError.message,
        context: normalizedError.context,
        timestamp: normalizedError.timestamp,
        stack: normalizedError.stack,
    });
}
