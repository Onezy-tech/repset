/**
 * Enhanced tRPC setup with centralized error handling
 */

import { initTRPC, TRPCError } from "@trpc/server";
import { ZodError } from "zod";
import superjson from "superjson";
import { prisma } from "@/db";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { auth } from "@clerk/nextjs/server";
import { 
  normalizeError, 
  logError, 
  generateRequestId,
  type ErrorContext 
} from "@/lib/errors/error-handler";
import { BaseError } from "@/lib/errors/error-classes";
import { requireApprovedGym, checkUserGymPermission } from "@/lib/gym-security";

export interface Context {
  auth: {
    userId: string | null;
    sessionId: string | null;
  };
  prisma: typeof prisma;
  user: {
    id: string;
    clerkId: string;
    platformRoles: "SUPERADMIN" | "ADMIN" | "USER";
  } | null;
  requestId: string;
}

export const createContext = async (opts: FetchCreateContextFnOptions) => {
  const requestId = generateRequestId();
  
  try {
    const authData = await auth();

    let user = null;
    if (authData.userId) {
      // Try to find existing user or create one if it doesn't exist
      let dbUser = await prisma.user.findUnique({
        where: { clerkId: authData.userId },
        select: { id: true, clerkId: true, platformRoles: true },
      });

      if (!dbUser) {
        console.log(`Creating new user for clerkId: ${authData.userId}`);
        try {
          // Get additional user info from Clerk if needed
          const { clerkClient } = await import("@clerk/nextjs/server");
          const client = await clerkClient();
          const clerkUser = await client.users.getUser(
            authData.userId
          );

          const email = clerkUser.emailAddresses[0]?.emailAddress;
          
          // Check if user exists by email with temporary clerkId (from invitation)
          if (email) {
            const existingUserByEmail = await prisma.user.findUnique({
              where: { email },
              select: { id: true, clerkId: true, platformRoles: true },
            });

            if (existingUserByEmail && existingUserByEmail.clerkId?.startsWith('temp_')) {
              // Update the temporary clerkId with the real one
              console.log(`Found user with temporary clerkId, updating: ${existingUserByEmail.clerkId} -> ${authData.userId}`);
              dbUser = await prisma.user.update({
                where: { id: existingUserByEmail.id },
                data: {
                  clerkId: authData.userId,
                  name: clerkUser.firstName && clerkUser.lastName
                    ? `${clerkUser.firstName} ${clerkUser.lastName}`
                    : clerkUser.username,
                  phone: clerkUser.phoneNumbers[0]?.phoneNumber || null,
                  imageUrl: clerkUser.imageUrl || null,
                },
                select: { id: true, clerkId: true, platformRoles: true },
              });
              console.log(`Successfully updated user with temporary clerkId: ${dbUser.id}`);
            } else if (existingUserByEmail && existingUserByEmail.clerkId && !existingUserByEmail.clerkId.startsWith('temp_')) {
              // User exists with different real clerkId - this is a conflict
              console.warn(`Email conflict in tRPC context: User with email ${email} already exists with different clerkId: ${existingUserByEmail.clerkId}`);
              // Don't create a new user, just continue without user context
            } else {
              // No existing user by email, create new one
              dbUser = await prisma.user.create({
                data: {
                  clerkId: authData.userId,
                  email: email || `user-${authData.userId}@placeholder.com`,
                  name:
                    clerkUser.firstName && clerkUser.lastName
                      ? `${clerkUser.firstName} ${clerkUser.lastName}`
                      : clerkUser.username || null,
                  phone: clerkUser.phoneNumbers[0]?.phoneNumber || null,
                  imageUrl: clerkUser.imageUrl || null,
                },
                select: { id: true, clerkId: true, platformRoles: true },
              });
              console.log(`Successfully created new user with id: ${dbUser.id}`);
            }
          } else {
            // No email available, create user with placeholder email
            dbUser = await prisma.user.create({
              data: {
                clerkId: authData.userId,
              email:
                clerkUser.emailAddresses[0]?.emailAddress ||
                `user-${authData.userId}@placeholder.com`,
                name:
                  clerkUser.firstName && clerkUser.lastName
                    ? `${clerkUser.firstName} ${clerkUser.lastName}`
                    : clerkUser.username || null,
                phone: clerkUser.phoneNumbers[0]?.phoneNumber || null,
                imageUrl: clerkUser.imageUrl || null,
              },
              select: { id: true, clerkId: true, platformRoles: true },
            });
            console.log(`Successfully created new user with placeholder email: ${dbUser.id}`);
          }
        } catch (error) {
          // Log the error with context but don't fail the request
          const normalizedError = normalizeError(error, {
            requestId,
            userId: authData.userId,
            path: 'context.createUser'
          });
          logError(normalizedError);
          // Continue without user - some endpoints might still work
        }
      }

      user = dbUser;
    }

    return {
      auth: {
        userId: authData.userId,
        sessionId: authData.sessionId,
      },
      prisma,
      user,
      requestId,
    };
  } catch (error) {
    // Log context creation errors but still return a minimal context
    const normalizedError = normalizeError(error, {
      requestId,
      path: 'context.creation'
    });
    logError(normalizedError);

    return {
      auth: {
        userId: null,
        sessionId: null,
      },
      prisma,
      user: null,
      requestId,
    };
  }
};

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error, ctx }) {
    const context: ErrorContext = {
      requestId: ctx?.requestId,
      userId: ctx?.auth.userId || undefined,
      path: shape.data.path || 'unknown',
    };

    // Normalize the error using our centralized error handling
    const normalizedError = normalizeError(error, context);
    
    // Log the error
    logError(normalizedError);

    return {
      ...shape,
      data: {
        ...shape.data,
        code: normalizedError.code,
        userMessage: normalizedError.userMessage,
        requestId: normalizedError.requestId,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
        // Only include sensitive details in development
        ...(process.env.NODE_ENV === 'development' && {
          originalMessage: error.message,
          context: normalizedError.context,
        }),
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

// Enhanced middleware with better error handling
const isAuthed = t.middleware(({ next, ctx }) => {
  if (!ctx.auth.userId) {
    throw new TRPCError({ 
      code: "UNAUTHORIZED",
      message: "Authentication required",
    });
  }
  return next();
});

// Middleware to ensure user exists in database
const requireUser = t.middleware(({ next, ctx }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED", 
      message: "User profile not found",
    });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user, // TypeScript now knows user is not null
    },
  });
});

// Procedure with error boundary
const withErrorHandling = t.procedure.use(async ({ next, ctx }) => {
  try {
    return await next();
  } catch (error) {
    // Error will be handled by errorFormatter
    throw error;
  }
});

export const protectedProcedure = withErrorHandling.use(isAuthed).use(requireUser);

// Middleware to check gym approval status
const requireApprovedGymAccess = t.middleware(async ({ next, ctx, rawInput }) => {
  // Extract gymId from input - it could be nested in different ways
  let gymId: string | undefined;
  
  if (typeof rawInput === 'object' && rawInput !== null) {
    const input = rawInput as Record<string, any>;
    gymId = input.gymId || input.id || input.gym?.id;
  }

  if (!gymId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Gym ID is required for this operation",
    });
  }

  // Check if gym is approved and accessible
  const gym = await requireApprovedGym(gymId);

  return next({
    ctx: {
      ...ctx,
      gym, // Add gym info to context
    },
  });
});

// Middleware to check user gym membership and permissions
const requireGymMembership = t.middleware(async ({ next, ctx, rawInput }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required",
    });
  }

  // Extract gymId from input
  let gymId: string | undefined;
  
  if (typeof rawInput === 'object' && rawInput !== null) {
    const input = rawInput as Record<string, any>;
    gymId = input.gymId || input.id || input.gym?.id;
  }

  if (!gymId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Gym ID is required for this operation",
    });
  }

  // Check user's permission to access this gym
  const permission = await checkUserGymPermission(ctx.user.id, gymId);
  
  if (!permission.hasPermission) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: permission.reason || "You don't have permission to access this gym",
    });
  }

  return next({
    ctx: {
      ...ctx,
      gymRole: permission.role, // Add user's gym role to context
    },
  });
});

// Dashboard context validation middleware
const requireDashboardContext = t.middleware(async ({ next, ctx, rawInput }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required",
    });
  }

  // Extract dashboard context from input
  let dashboardContext: string | undefined;
  let originatingRole: string | undefined;
  
  if (typeof rawInput === 'object' && rawInput !== null) {
    const input = rawInput as Record<string, any>;
    dashboardContext = input.dashboardContext;
    originatingRole = input.originatingRole;
  }

  return next({
    ctx: {
      ...ctx,
      dashboardContext,
      originatingRole,
    },
  });
});

// Role-specific middleware
const requireMemberRole = t.middleware(async ({ next, ctx, rawInput }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required",
    });
  }

  // Extract gymId from input to check member role
  let gymId: string | undefined;
  
  if (typeof rawInput === 'object' && rawInput !== null) {
    const input = rawInput as Record<string, any>;
    gymId = input.gymId;
  }

  if (gymId) {
    // Check if user has member role in this gym
    const userRole = await ctx.prisma.userRole.findUnique({
      where: {
        userId_gymId: {
          userId: ctx.user.id,
          gymId: gymId,
        }
      }
    });

    if (!userRole || userRole.role !== "MEMBER") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Member role required for this operation",
      });
    }
  }

  return next({
    ctx: {
      ...ctx,
      gymRole: "MEMBER",
    },
  });
});

const requireStaffRole = t.middleware(async ({ next, ctx, rawInput }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required",
    });
  }

  // Extract gymId from input to check staff role
  let gymId: string | undefined;
  
  if (typeof rawInput === 'object' && rawInput !== null) {
    const input = rawInput as Record<string, any>;
    gymId = input.gymId;
  }

  if (gymId) {
    // Check if user has staff role in this gym
    const userRole = await ctx.prisma.userRole.findUnique({
      where: {
        userId_gymId: {
          userId: ctx.user.id,
          gymId: gymId,
        }
      }
    });

    if (!userRole || userRole.role !== "STAFF") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Staff role required for this operation",
      });
    }
  }

  return next({
    ctx: {
      ...ctx,
      gymRole: "STAFF",
    },
  });
});

const requireAdminRole = t.middleware(async ({ next, ctx, rawInput }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required",
    });
  }

  // Check if user has admin profile or gym admin role
  const adminProfile = await ctx.prisma.adminProfile.findUnique({
    where: { userId: ctx.user.id }
  });

  if (!adminProfile) {
    // Check if user has admin role in any gym
    let gymId: string | undefined;
    
    if (typeof rawInput === 'object' && rawInput !== null) {
      const input = rawInput as Record<string, any>;
      gymId = input.gymId;
    }

    if (gymId) {
      const userRole = await ctx.prisma.userRole.findUnique({
        where: {
          userId_gymId: {
            userId: ctx.user.id,
            gymId: gymId,
          }
        }
      });

      if (!userRole || userRole.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Admin role required for this operation",
        });
      }
    } else {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Admin profile required for this operation",
      });
    }
  }

  return next({
    ctx: {
      ...ctx,
      gymRole: "ADMIN",
      adminProfile,
    },
  });
});

const requireSuperAdminRole = t.middleware(async ({ next, ctx }) => {
  if (!ctx.user || ctx.user.platformRoles !== "SUPERADMIN") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Super admin role required for this operation",
    });
  }

  return next({
    ctx: {
      ...ctx,
      gymRole: "SUPERADMIN",
    },
  });
});

// Export enhanced procedures
export const safeProcedure = withErrorHandling;
export const authProcedure = withErrorHandling.use(isAuthed);

// New procedures with gym security
export const gymProcedure = protectedProcedure.use(requireApprovedGymAccess);
export const gymMemberProcedure = protectedProcedure
  .use(requireApprovedGymAccess)
  .use(requireGymMembership);

// Dashboard-aware role-based procedures
export const memberProcedure = protectedProcedure
  .use(requireDashboardContext)
  .use(requireMemberRole);

export const staffProcedure = protectedProcedure
  .use(requireDashboardContext)
  .use(requireStaffRole);

export const adminProcedure = protectedProcedure
  .use(requireDashboardContext)
  .use(requireAdminRole);

export const superAdminProcedure = protectedProcedure
  .use(requireDashboardContext)
  .use(requireSuperAdminRole);
