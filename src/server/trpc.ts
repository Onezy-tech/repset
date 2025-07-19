import { initTRPC, TRPCError } from "@trpc/server";
import { getAuth } from "@clerk/nextjs/server";
import { ZodError } from "zod";
import superjson from "superjson";
import { prisma } from "@/db";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";

/**
 * Context type for tRPC requests
 */
export interface Context {
  auth: {
    userId: string | null;
    sessionId: string | null;
  };
  prisma: typeof prisma;
  user: {
    id: string;
    clerkId: string;
  } | null;
}

/**
 * Creates context for incoming requests
 */
export const createContext = async (opts: FetchCreateContextFnOptions) => {
  // Extract auth information from request headers
  // This is a workaround for Clerk's getAuth not working directly with fetch Request
  const authHeader = opts.req.headers.get("authorization");
  const sessionId = opts.req.headers.get("x-clerk-session-id") || null;
  
  // Simplified auth object to match our Context type
  const auth = {
    userId: null as string | null,
    sessionId: sessionId,
  };
  
  // Extract userId from Authorization header if present
  if (authHeader?.startsWith("Bearer ")) {
    // Note: In a real app, you would verify this token with Clerk
    // This is a simplified example
    const token = authHeader.split(" ")[1];
    if (token) {
      // Here you might decode the JWT and extract the userId
      // For now, we'll just use a placeholder approach
      try {
        // In production, you would use Clerk's verifyToken or similar
        auth.userId = "clerk-user-id"; // Placeholder
      } catch (error) {
        console.error("Error verifying auth token:", error);
      }
    }
  }
  
  let user = null;

  // If authenticated, fetch user from the database
  if (auth.userId) {
    const dbUser = await prisma.user.findUnique({
      where: { clerkId: auth.userId },
      select: { id: true, clerkId: true },
    });
    
    if (dbUser) {
      user = dbUser;
    }
  }

  return {
    auth,
    prisma,
    user,
  };
};

/**
 * Initialize tRPC with superjson transformer
 */
const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

/**
 * Create a router
 */
export const router = t.router;

/**
 * Public procedure - can be called by anyone
 */
export const publicProcedure = t.procedure;

/**
 * Middleware to check if user is authenticated
 */
const isAuthed = t.middleware(({ next, ctx }) => {
  if (!ctx.auth.userId) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  
  return next({
    ctx: {
      auth: ctx.auth,
      user: ctx.user,
    },
  });
});

/**
 * Protected procedure - only authenticated users can call this
 */
export const protectedProcedure = t.procedure.use(isAuthed);
