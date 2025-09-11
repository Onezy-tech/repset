"use client";
import type { AppRouter } from "@/server/api/root";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, loggerLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { useState } from "react";
import superjson from "superjson";

/**
 * Create tRPC React hooks to use in client components
 */
export const api = createTRPCReact<AppRouter>();

/**
 * TRPC Provider for Next.js App Router
 */
export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Optimized cache configuration
            staleTime: 2 * 60 * 1000, // 2 minutes - data is fresh for 2 minutes
            cacheTime: 10 * 60 * 1000, // 10 minutes - keep in cache for 10 minutes

            // Performance optimizations
            refetchOnWindowFocus: true, // Refetch when window regains focus
            refetchOnReconnect: true, // Refetch when network reconnects
            refetchOnMount: true, // Refetch when component mounts

            // Retry configuration
            retry: (failureCount: number, error: any) => {
              // Don't retry on client configuration errors
              if (error?.message?.includes('procedureType') || error?.message?.includes('client[')) {
                console.error('tRPC client configuration error:', error);
                return false;
              }
              // Don't retry on timeout errors - they're likely to timeout again
              if (error?.message?.includes('timeout') || error?.name === 'TimeoutError') {
                return false;
              }
              // Don't retry on 4xx errors (client errors)
              const httpStatus = error?.data?.httpStatus;
              if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
                return false;
              }
              // Retry up to 2 times for other errors (reduced from 3)
              return failureCount < 2;
            },
            retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),

            // Background refetching
            refetchInterval: false, // Disable automatic polling by default
            refetchIntervalInBackground: false
          },
          mutations: {
            // Mutation defaults
            retry: 1,
            retryDelay: 1000,
          },
        },
      })
  );

  const [trpcClient] = useState(() => {
    try {
      return api.createClient({
        transformer: superjson,
        links: [
          loggerLink({
            enabled: (opts) =>
              process.env.NODE_ENV === "development" ||
              (opts.direction === "down" && opts.result instanceof Error),
          }),
          httpBatchLink({
            url: "/api/trpc",
            // Optional: Headers to send with every request
            headers() {
              return {
                "x-trpc-source": "react",
              };
            },
            // Add error handling for fetch with shorter timeout
            fetch(url, options) {
              const startTime = Date.now();

              return fetch(url, {
                ...options,
                // Shorter timeout for better UX
                signal: AbortSignal.timeout(10000), // 10 second timeout
              }).catch((error) => {
                const duration = Date.now() - startTime;
                console.error('tRPC fetch error:', error);

                // Report timeout events in development
                if (process.env.NODE_ENV === 'development' && error.name === 'TimeoutError') {
                  // Dynamically import to avoid SSR issues
                  import('@/components/debug/TimeoutMonitor').then(({ reportTimeoutEvent }) => {
                    reportTimeoutEvent(url.toString(), duration, error.message);
                  }).catch(() => {
                    // Ignore import errors
                  });
                }

                // Provide more user-friendly error messages
                if (error.name === 'TimeoutError') {
                  throw new Error('Request timed out. Please check your connection and try again.');
                }
                throw error;
              });
            },
          }),
        ],
      });
    } catch (error) {
      console.error('Failed to create tRPC client:', error);
      throw error;
    }
  });

  return (
    <QueryClientProvider client={queryClient}>
      <api.Provider client={trpcClient} queryClient={queryClient}>
        {children}
      </api.Provider>
    </QueryClientProvider>
  );
}
