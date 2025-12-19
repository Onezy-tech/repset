import { BaseAppError } from "@/lib/errors/error-types";
import { ApiResponse } from "@/types/types";
import { TRPCError } from "@trpc/server";
import { isSecurityError } from "../services/security/securityError";

/**
 * Standard error handling wrapper for service operations
 */
export async function withServiceErrorHandling<T>(
  operation: () => Promise<T>,
  context: {
    operationName: string;
    userId?: string | undefined;
    requestId?: string | undefined;
  }
): Promise<T> {
  try {
    return await operation();
  } catch (error: unknown) {
    // Handle SecurityError instances by converting them to TRPCError
    if (isSecurityError(error)) {
      throw error.toTRPCError();
    }

    // Handle ValidationError and other BaseAppError instances
    if (error instanceof BaseAppError) {
      const trpcError = new TRPCError({
        code: error.statusCode === 400 ? "BAD_REQUEST" :
          error.statusCode === 401 ? "UNAUTHORIZED" :
            error.statusCode === 403 ? "FORBIDDEN" :
              error.statusCode === 404 ? "NOT_FOUND" :
                error.statusCode === 409 ? "CONFLICT" :
                  "INTERNAL_SERVER_ERROR",
        message: error.message,
        cause: error,
      });
      // Attach userMessage to the error for the formatter to pick up
      (trpcError as any).userMessage = error.userMessage;
      throw trpcError;
    }

    if (error instanceof TRPCError) {
      throw error;
    }

    if (error instanceof Error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error.message,
      });
    }

    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
    });
  }
}

/**
 * Create a standardized API response
 */
export function createApiResponse<T>(
  data: T,
  message: string,
  success: boolean = true
): ApiResponse<T> {
  return {
    success,
    data,
    message,
  };
}

/**
 * Create a standardized error response
 */
export function createErrorResponse(message: string): ApiResponse<null> {
  return {
    success: false,
    data: null,
    message,
  };
}
