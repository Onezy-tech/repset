import { logError, normalizeError } from "@/lib/errors";
import { appRouter } from "@/server/api/root";
import { createContext } from "@/server/trpc";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { NextRequest } from "next/server";

/**
 * tRPC API handler using App Router's API route
 */
const handler = async (req: NextRequest) => {
  /**
   * Enable CORS
   * @see https://nextjs.org/docs/app/building-your-application/routing/route-handlers#cors
   */
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };

  // Handle OPTIONS request for CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  // Handle the actual tRPC request
  const response = await fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: async (opts) => createContext(opts),
    onError: ({ path, error, ctx }) => {
      // Enhanced error logging with context
      const normalizedError = normalizeError(error, {
        requestId: (ctx as any)?.requestId,
        userId: ctx?.auth.userId || undefined,
        path: path,
        method: req.method,
      });

      // Don't log NOT_FOUND errors for user queries (expected for non-existent users)
      const isUserQuery = path?.startsWith('user.getById') || path?.startsWith('memberProfile.getByBiometricId');
      const isNotFound = error.code === 'NOT_FOUND';

      if (!(isUserQuery && isNotFound)) {
        logError(normalizedError);
      }

      // In development, also log the original error for debugging (except expected NOT_FOUND)
      if (process.env.NODE_ENV === "development" && !(isUserQuery && isNotFound)) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`❌ tRPC error on '${path}':`, {
          originalError: error.message,
          stack: error.stack,
          code: error.code,
          requestId: (ctx as any)?.requestId,
        });
      }
    },
  });

  // Ensure authentication errors return JSON responses with proper headers
  if (response.status === 401 || response.status === 403) {
    // Clone the response to modify headers
    const enhancedResponse = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: {
        ...Object.fromEntries(response.headers.entries()),
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });

    return enhancedResponse;
  }

  // Add CORS headers to successful responses
  const enhancedResponse = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: {
      ...Object.fromEntries(response.headers.entries()),
      ...corsHeaders,
    },
  });

  return enhancedResponse;
};

export { handler as GET, handler as POST };
