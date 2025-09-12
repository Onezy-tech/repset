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
  } catch (error) {
    // Handle SecurityError instances by converting them to TRPCError
    if (isSecurityError(error)) {
      throw error.toTRPCError();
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