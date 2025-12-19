"use client";
import { ErrorBoundary } from "@/lib/errors/error-boundary";
import { DEFAULT_TIMEOUT_CONFIG, getOperationTimeout } from "@/lib/trpc/timeout-config";
import type { AppRouter } from "@/server/api/root";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, loggerLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { useState } from "react";
import superjson from "superjson";

/**
 * Client-safe version of shouldRetryAuthError to avoid importing server dependencies
 */
function shouldRetryAuthError(failureCount: number, error: any, maxRetries: number = 2): boolean {
  // Never retry authentication or authorization errors
  if (error?.data?.code === 'UNAUTHORIZED' || error?.data?.code === 'FORBIDDEN') {
    return false;
  }

  // Don't retry client errors (4xx)
  const httpStatus = error?.data?.httpStatus;
  if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
    return false;
  }

  // Retry other errors up to maxRetries
  return failureCount < maxRetries;
}

/**
 * Client-safe error logging that doesn't import server dependencies
 */
const clientErrorLogger = {
  logTimeoutError: (operation: string, duration: number, url: string, attempt: number, context?: any) => {
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[TIMEOUT] ${operation} took ${duration}ms (attempt ${attempt + 1})`, { url, context });
    }
  },
  logError: (error: any, context?: any) => {
    if (process.env.NODE_ENV === 'development') {
      console.error('[tRPC Error]', error, context);
    }
  }
};

/**
 * Extract operation name from tRPC URL for timeout configuration
 */
function extractOperationName(url: string): string {
  try {
    const urlObj = new URL(url, window.location.origin);

    // Extract operation name from URL path
    // URL format: /api/trpc/gym.create.createMinimal?batch=1
    const pathParts = urlObj.pathname.split('/');
    const operationPath = pathParts[pathParts.length - 1]; // Get the last part

    if (operationPath && operationPath !== 'trpc') {
      return operationPath;
    }

    // Fallback: try to extract from search params for batched requests
    const searchParams = urlObj.searchParams;
    const batch = searchParams.get('batch');
    if (batch) {
      try {
        const batchData = JSON.parse(batch);
        if (Array.isArray(batchData) && batchData.length > 0) {
          const operationName = batchData[0]?.path || 'unknown';
          return operationName;
        }
      } catch (batchError) {
      }
    }

    return 'unknown';
  } catch (error) {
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

            // Enhanced retry configuration with authentication-aware handling
            retry: (failureCount: number, error: any) => {
              // Don't retry on client configuration errors
              if (error?.message?.includes('procedureType') || error?.message?.includes('client[')) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('tRPC client configuration error:', error);
                return false;
              }

              // Use authentication-aware retry logic
              if (!shouldRetryAuthError(failureCount, error)) {
                return false;
              }

              // Handle timeout errors with exponential backoff retry
              if (error?.message?.includes('timeout') || error?.name === 'TimeoutError') {
                const maxRetries = DEFAULT_TIMEOUT_CONFIG.retryStrategy.maxRetries;
                if (failureCount < maxRetries) {
                  process.env.NODE_ENV === "development" && console.log(`Retrying timeout error: ${error.message}`);
                  return true;
                }
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Max timeout retries (${maxRetries}) exceeded for operation`);
                return false;
              }

              // Don't retry on server errors that are likely permanent
              if (error?.data?.code === 'INTERNAL_SERVER_ERROR' && error?.message?.includes('database')) {
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Database error, not retrying:', error.message);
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
                process.env.NODE_ENV === "development" && console.log(`Using exponential backoff delay: ${delay}ms`);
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
              const baseHeaders = {
                "x-trpc-source": "react",
              };

              // Add ngrok authentication headers if running through ngrok
              if (typeof window !== 'undefined' && window.location.hostname.includes('ngrok')) {
                return {
                  ...baseHeaders,
                  "ngrok-skip-browser-warning": "true",
                  // Add auth token from environment if available
                  ...(process.env.NEXT_PUBLIC_NGROK_AUTH_TOKEN && {
                    "Authorization": `Bearer ${process.env.NEXT_PUBLIC_NGROK_AUTH_TOKEN}`
                  }),
                };
              }

              return baseHeaders;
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
                process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('tRPC fetch error:', error);

                // Report timeout events with enhanced logging
                if (error.name === 'TimeoutError') {
                  try {
                    clientErrorLogger.logTimeoutError(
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
                    process.env.NODE_ENV === "development" && console.error('Error logging timeout:', loggingError);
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
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to create tRPC client:', error);
      throw error;
    }
  });

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        clientErrorLogger.logError(error, {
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
