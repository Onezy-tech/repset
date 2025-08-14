import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/server/api/root";
import { createContext } from "@/server/trpc-enhanced";
import { NextRequest } from "next/server";
import { logError, normalizeError } from "@/lib/errors";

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
  return fetchRequestHandler({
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
      
      logError(normalizedError);
      
      // In development, also log the original error for debugging
      if (process.env.NODE_ENV === "development") {
        console.error(`❌ tRPC error on '${path}':`, {
          originalError: error.message,
          stack: error.stack,
          code: error.code,
          requestId: (ctx as any)?.requestId,
        });
      }
    },
  });
};

export { handler as GET, handler as POST };
