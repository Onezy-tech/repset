/**
 * Global tRPC tracer middleware for performance monitoring
 * Logs timing and errors for all tRPC procedures automatically
 */

import { TRPCError } from "@trpc/server";

// Only enable verbose logging in development when explicitly requested
const ENABLE_VERBOSE_LOGGING = process.env.ENABLE_TRPC_LOGGING === 'true';

export const tracerMiddleware = async ({
    path,
    type,
    next,
    ctx,
}: {
    path: string;
    type: string;
    next: () => Promise<any>;
    ctx: any;
}) => {
    const start = Date.now();
    const requestId = ctx?.requestId || 'unknown';
    const userId = ctx?.user?.id || ctx?.auth?.userId || 'anonymous';

    try {
        const result = await next();

        // Only log if verbose logging is enabled or if request is slow
        if (ENABLE_VERBOSE_LOGGING) {
            const ms = Date.now() - start;

            // Color-coded performance logging
            const perfIndicator = ms > 1000 ? '🔴' : ms > 500 ? '🟡' : '🟢';

            console.log(
                `${perfIndicator} [tRPC] ${type.toUpperCase().padEnd(8)} ${path.padEnd(40)} => ${ms}ms | User: ${userId.substring(0, 8)} | Req: ${requestId.substring(0, 8)}`
            );
        } else {
            // Only log slow requests (>1s) when verbose logging is disabled
            const ms = Date.now() - start;
            if (ms > 1000) {
                console.warn(
                    `⚠️  [tRPC] SLOW ${type.toUpperCase()} ${path} => ${ms}ms`
                );
            }
        }

        return result;
    } catch (err) {
        const ms = Date.now() - start;

        // Always log errors
        const errorCode = err instanceof TRPCError ? err.code : 'UNKNOWN';
        const errorMessage = err instanceof Error ? err.message : String(err);

        console.error(
            `❌ [tRPC] ERROR in ${path} after ${ms}ms | Code: ${errorCode} | User: ${userId.substring(0, 8)} | Req: ${requestId.substring(0, 8)}`
        );
        console.error(`   └─ Message: ${errorMessage}`);

        // Re-throw as TRPCError for proper handling
        throw err instanceof TRPCError
            ? err
            : new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Unhandled API error",
                cause: err,
            });
    }
};
