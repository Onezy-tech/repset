/**
 * Enhanced API route wrapper with centralized error handling
 */

import {
    generateRequestId,
    logError,
    normalizeError
} from "@/lib/errors/error-handler";
import { BaseAppError, ErrorContext } from "@/lib/errors/error-types";
import { NextRequest, NextResponse } from "next/server";

export interface ApiContext {
  req: NextRequest;
  requestId: string;
  userId?: string;
  gymId?: string;
}

type ApiHandler<T = any> = (context: ApiContext) => Promise<T>;

interface ApiOptions {
  requireAuth?: boolean;
  rateLimit?: {
    requests: number;
    windowMs: number;
  };
}

/**
 * Enhanced API route wrapper with automatic error handling
 */
export function withApiErrorHandling<T>(
  handler: ApiHandler<T>,
  options: ApiOptions = {}
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const requestId = generateRequestId();
    const startTime = Date.now();

    try {
      // Extract user context (you might want to add auth middleware here)
      const context: ApiContext = {
        req,
        requestId,
        // Add userId extraction logic here if needed
      };

      // Build error context
      const errorContext: ErrorContext = {
        requestId,
        path: req.nextUrl.pathname,
        method: req.method,
        userAgent: req.headers.get('user-agent') || undefined,
        ip: req.headers.get('x-forwarded-for') || 
            req.headers.get('x-real-ip') || 
            'unknown',
        userId: context.userId,
        gymId: context.gymId,
      };

      // Execute the handler
      const result = await handler(context);

      // Log successful requests in development
      if (process.env.NODE_ENV === 'development') {
        console.log(`API ${req.method} ${req.nextUrl.pathname} completed in ${Date.now() - startTime}ms`);
      }

      // Return success response
      if (result && typeof result === 'object' && 'success' in result) {
        return NextResponse.json(result);
      }

      return NextResponse.json({
        success: true,
        data: result,
        requestId,
      });

    } catch (error) {
      // Normalize and log the error
      const normalizedError = normalizeError(error, {
        requestId,
        path: req.nextUrl.pathname,
        method: req.method,
        userAgent: req.headers.get('user-agent') || undefined,
        ip: req.headers.get('x-forwarded-for') || 
            req.headers.get('x-real-ip') || 
            'unknown',
      });

      logError(normalizedError);

      // Create safe error response
      const errorResponse = {
        success: false as const,
        error: {
          code: normalizedError.code,
          message: normalizedError.userMessage || normalizedError.message,
          timestamp: normalizedError.timestamp.toISOString(),
          path: req.nextUrl.pathname,
        },
      };

      // Map error codes to HTTP status codes
      const statusCode = getHttpStatusFromError(normalizedError as BaseAppError);

      return NextResponse.json(errorResponse, { status: statusCode });
    }
  };
}

/**
 * Maps error codes to appropriate HTTP status codes
 */
function getHttpStatusFromError(error: BaseAppError): number {
  switch (error.code) {
    case 'UNAUTHORIZED':
      return 401;
    
    case 'FORBIDDEN':
      return 403;
    
    case 'NOT_FOUND':
      return 404;
    
    case 'CONFLICT':
      return 409;
    
    case 'VALIDATION_ERROR':
      return 400;
    
    case 'RATE_LIMIT_EXCEEDED':
      return 429;
    
    case 'EXTERNAL_SERVICE_ERROR':
      return 502;
    
    case 'TIMEOUT':
      return 504;
    
    case 'DATABASE_ERROR':
    default:
      return 500;
  }
}

/**
 * Simplified wrapper for webhook handlers
 */
export function withWebhookErrorHandling<T>(
  handler: (req: NextRequest) => Promise<T>
) {
  return withApiErrorHandling(async ({ req }) => {
    return await handler(req);
  });
}

/**
 * Rate limiting middleware (simple in-memory implementation)
 * In production, use Redis or similar
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export function withRateLimit(
  requests: number = 100, 
  windowMs: number = 15 * 60 * 1000 // 15 minutes
) {
  return <T>(handler: ApiHandler<T>): ApiHandler<T> => {
    return async (context: ApiContext) => {
      const ip = context.req.headers.get('x-forwarded-for') || 
                 context.req.headers.get('x-real-ip') || 
                 'unknown';
      
      const now = Date.now();
      const windowStart = now - windowMs;
      
      // Clean up old entries
      for (const [key, value] of rateLimitStore.entries()) {
        if (value.resetTime < now) {
          rateLimitStore.delete(key);
        }
      }
      
      // Check current requests
      const current = rateLimitStore.get(ip) || { count: 0, resetTime: now + windowMs };
      
      if (current.count >= requests) {
        const { RateLimitError } = await import("@/lib/errors/error-types");
        throw new RateLimitError(`Rate limit exceeded: ${requests} requests per ${windowMs}ms`);
      }
      
      // Update count
      rateLimitStore.set(ip, {
        count: current.count + 1,
        resetTime: current.resetTime,
      });
      
      return await handler(context);
    };
  };
}
