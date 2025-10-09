import { publicProcedure, router } from "../../trpc";

/**
 * Simple health check router to test tRPC functionality
 */
export const healthRouter = router({
    /**
     * Basic health check - no authentication required
     */
    ping: publicProcedure
        .query(() => {
            return {
                success: true,
                message: "tRPC is working",
                timestamp: new Date().toISOString(),
            };
        }),

    /**
     * Database health check
     */
    database: publicProcedure
        .query(async ({ ctx }) => {
            try {
                // Simple database query to test connection
                const result = await ctx.prisma.$queryRaw`SELECT 1 as test`;
                return {
                    success: true,
                    message: "Database connection is working",
                    result,
                };
            } catch (error) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Database health check failed:", error);
                return {
                    success: false,
                    message: "Database connection failed",
                    error: error instanceof Error ? error.message : "Unknown error",
                };
            }
        }),
});