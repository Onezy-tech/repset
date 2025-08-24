import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { generateRequestId, logError, normalizeError } from "@/lib/errors";

// Define routes that should be protected
const isProtectedRoute = createRouteMatcher([
  "/api/auth(.*)",
  "/api/webhooks/protected(.*)",
  // Note: tRPC routes handle their own authentication via procedures
]);

export default clerkMiddleware(async (auth, req: NextRequest) => {
  // Generate request ID for tracking
  const requestId = generateRequestId();
  
  // Add request ID to headers for downstream use
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-request-id', requestId);
  
  try {
    // Skip authentication for webhook routes and tRPC routes
    if (req.nextUrl.pathname.startsWith('/api/webhooks/clerk') ||
        req.nextUrl.pathname.startsWith('/api/trpc/')) {
      return;
    }

    // Protect other API routes
    if (isProtectedRoute(req)) {
      await auth.protect();
    }
  } catch (error) {
    // Log authentication/authorization errors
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
    
    // Re-throw to let Clerk handle the response
    throw error;
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals, static files, etc.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Run middleware on API routes (but let tRPC handle its own auth)
    "/(api)(.*)",
  ],
};
