import {
  generateRequestId,
  logError,
  normalizeError,
} from "@/lib/errors/middleware-utils";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

// Routes that should be protected at the middleware layer.
// (tRPC still handles auth inside procedures.)
const isProtectedRoute = createRouteMatcher([
  "/api/auth(.*)",
  "/api/webhooks/protected(.*)",
]);

// Routes we explicitly do NOT want middleware auth to interfere with.
function isBypassRoute(pathname: string) {
  return (
    pathname.startsWith("/api/trpc/") ||
    pathname.startsWith("/api/webhooks/clerk")
  );
}

/**
 * Adds request-id + (optional) CORS headers in a consistent way.
 * This is important because preview environments sometimes behave differently
 * around OPTIONS / edge middleware handling.
 */
function nextWithRequestId(req: NextRequest, requestId: string) {
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-request-id", requestId);

  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });

  // Always expose request-id for debugging
  res.headers.set("x-request-id", requestId);

  // If the browser sent an Origin header, mirror it and allow credentials.
  // This ensures normal responses include the CORS headers browsers expect.
  const origin = req.headers.get("origin");
  if (origin) {
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    // Vary by Origin so caches don't serve responses across origins.
    res.headers.set("Vary", "Origin");
  }

  return res;
}

export default clerkMiddleware(async (auth, req: NextRequest) => {
  const requestId = generateRequestId();

  try {
    // ✅ 1) Let preflight requests pass through unconditionally
    // Preflight must never be blocked by auth logic.
    if (req.method === "OPTIONS") {
      // Preflight requests must return the CORS headers and must not be
      // blocked by auth middleware. Mirror request headers where sensible.
      const res = nextWithRequestId(req, requestId);

      const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "*";
      res.headers.set("Access-Control-Allow-Origin", origin);
      res.headers.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD");

      // If the client asked for specific headers, echo them back. Otherwise
      // provide a sensible default list.
      const requestedHeaders = req.headers.get("access-control-request-headers");
      res.headers.set(
        "Access-Control-Allow-Headers",
        requestedHeaders || "Content-Type, Authorization, X-Requested-With, X-API-Key, X-Request-Id"
      );

      res.headers.set("Access-Control-Allow-Credentials", "true");
      res.headers.set("Access-Control-Max-Age", "86400");

      // Return early with 200 so preflight is satisfied in browsers.
      res.status = 200;
      return res;
    }

    const pathname = req.nextUrl.pathname;

    // ✅ 2) Bypass middleware auth for routes that handle their own auth
    // IMPORTANT: return NextResponse.next(), not `return;`
    if (isBypassRoute(pathname)) {
      return nextWithRequestId(req, requestId);
    }

    // ✅ 3) Protect specific API routes
    if (isProtectedRoute(req)) {
      const authResult = await auth();
      if (!authResult.userId) {
        return NextResponse.redirect(new URL('/sign-in', req.url));
      }
    }

    // ✅ 4) Continue request
    return nextWithRequestId(req, requestId);
  } catch (error) {
    const normalizedError = normalizeError(error, {
      requestId,
      path: req.nextUrl.pathname,
      method: req.method,
      userAgent: req.headers.get("user-agent") || undefined,
      ip:
        req.headers.get("x-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "unknown",
    });

    logError(normalizedError);

    // Let Clerk generate the proper response
    throw error;
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals + static assets
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Run middleware on API routes too
    "/api/(.*)",
  ],
};
