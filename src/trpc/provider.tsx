"use client";
import { ErrorBoundary, errorLogger } from "@/lib/errors";
import { DEFAULT_TIMEOUT_CONFIG, getOperationTimeout } from "@/lib/trpc/timeout-config";
import type { AppRouter } from "@/server/api/root";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, loggerLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { useState } from "react";
import superjson from "superjson";

/**
 * Extract operation name from tRPC URL for timeout configuration
 */
function extractOperationName(url: string): string {
  try {
    const urlObj = new URL(url, window.location.origin);
    const searchParams = urlObj.searchParams;

    // Handle batched requests
    const batch = searchParams.get('batch');
    if (batch) {
      const batchData = JSON.parse(batch);
      if (Array.isArray(batchData) && batchData.length > 0) {
        // Use the first operation in the batch for timeout
        return batchData[0]?.path || 'unknown';
      }
    }

    // Handle single requests
    const input = searchParams.get('input');
    if (input) {
      const inputData = JSON.parse(input);
      return inputData?.path || 'unknown';
    }

    return 'unknown';
  } catch (error) {
    console.warn('Failed to extract operation name from URL:', error);
    return 'unknown';
  }
}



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

            // Enhanced retry configuration with timeout-specific handling
            retry: (failureCount: number, error: any) => {
              // Don't retry on client configuration errors
              if (error?.message?.includes('procedureType') || error?.message?.includes('client[')) {
                console.error('tRPC client configuration error:', error);
                return false;
              }

              // Don't retry on 4xx errors (client errors)
              const httpStatus = error?.data?.httpStatus;
              if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
                return false;
              }

              // Handle timeout errors with exponential backoff retry
              if (error?.message?.includes('timeout') || error?.name === 'TimeoutError') {
                const maxRetries = DEFAULT_TIMEOUT_CONFIG.retryStrategy.maxRetries;
                if (failureCount < maxRetries) {
                  console.warn(`Timeout error, retrying (${failureCount + 1}/${maxRetries}):`, error.message);
                  return true;
                }
                console.error(`Max timeout retries (${maxRetries}) exceeded for operation`);
                return false;
              }

              // Retry up to 2 times for other errors (reduced from 3)
              return failureCount < 2;
            },
            retryDelay: (attemptIndex: number, error: any) => {
              // Use exponential backoff for timeout errors
              if (error?.message?.includes('timeout') || error?.name === 'TimeoutError') {
                const { backoffMultiplier, maxBackoffDelay } = DEFAULT_TIMEOUT_CONFIG.retryStrategy;
                const delay = Math.min(1000 * Math.pow(backoffMultiplier, attemptIndex), maxBackoffDelay);
                console.log(`Timeout retry delay: ${delay}ms (attempt ${attemptIndex + 1})`);
                return delay;
              }

              // Standard retry delay for other errors
              return Math.min(1000 * 2 ** attemptIndex, 30000);
            },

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
            // Add error handling for fetch with operation-specific timeout
            fetch(url, options) {
              const startTime = Date.now();

              // Extract operation name from URL for timeout configuration
              const operationName = extractOperationName(url.toString());
              const timeout = getOperationTimeout(operationName, DEFAULT_TIMEOUT_CONFIG);

              return fetch(url, {
                ...options,
                // Use operation-specific timeout
                signal: AbortSignal.timeout(timeout),
              }).catch((error) => {
                const duration = Date.now() - startTime;
                console.error('tRPC fetch error:', error);

                // Report timeout events with enhanced logging
                if (error.name === 'TimeoutError') {
                  try {
                    errorLogger.logTimeoutError(
                      operationName,
                      duration,
                      url.toString(),
                      0, // First attempt
                      {
                        timeout,
                        source: 'trpc-fetch'
                      }
                    );
                  } catch (loggingError) {
                    console.error('Error logging timeout:', loggingError);
                  }

                  // Also report to timeout monitor in development
                  if (process.env.NODE_ENV === 'development') {
                    import('@/lib/errors/timeout-monitor').then(({ reportTimeoutEvent }) => {
                      reportTimeoutEvent(url.toString(), duration, error.message, operationName, 0, timeout);
                    }).catch(() => {
                      // Ignore import errors
                    });
                  }
                }

                // Provide more user-friendly error messages for timeout errors
                if (error.name === 'TimeoutError') {
                  const isSlowOp = timeout > DEFAULT_TIMEOUT_CONFIG.defaultTimeout;
                  const userMessage = isSlowOp
                    ? `This operation is taking longer than expected (${timeout / 1000}s timeout). Please check your connection and try again.`
                    : `Request timed out after ${timeout / 1000} seconds. Please check your connection and try again.`;

                  // Create enhanced timeout error with additional context
                  const timeoutError = new Error(userMessage);
                  timeoutError.name = 'TimeoutError';
                  (timeoutError as any).operation = operationName;
                  (timeoutError as any).timeout = timeout;
                  (timeoutError as any).duration = duration;
                  throw timeoutError;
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
    <ErrorBoundary
      onError={(error, errorInfo) => {
        errorLogger.logError(error, {
          source: 'trpc-provider',
          component: 'TRPCProvider',
          errorInfo: errorInfo.componentStack
        });
      }}
    >
      <QueryClientProvider client={queryClient}>
        <api.Provider client={trpcClient} queryClient={queryClient}>
          {children}
        </api.Provider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
