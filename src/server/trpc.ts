/**
 * Enhanced tRPC setup with centralized error handling
 */

import { prisma } from "@/db";
// Initialize server background services (cron jobs, etc.)
import {
  generateRequestId,
  logError,
  normalizeError
} from "@/lib/errors/error-handler";
import { BaseAppError, ErrorContext } from "@/lib/errors/error-types";
import { checkUserGymPermission, requireApprovedGym } from "@/lib/gym-security";
import { logger } from "@/lib/logger";
import { GymRole, PlatformRole, toPlatformRole } from "@/types/types";
import { auth } from "@clerk/nextjs/server";
import { TRPCError, initTRPC } from "@trpc/server";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import superjson from "superjson";
import { ZodError } from "zod";
import "./init";
import { AuthenticationLogger, authenticationLogger } from "./middleware/authenticationLogger";
import { createSecurityAwareErrorFormatter, createSecurityMiddlewareFactory } from "./middleware/securityErrorMiddleware";
import { tracerMiddleware } from "./middleware/tracer";
import { PermissionService } from "./services/permission/permissionService";
import { securityAuditor } from "./services/security";

// Simple in-memory cache for user lookups to reduce DB queries
interface CachedUser {
  id: string;
  clerkId: string;
  platformRoles: string;
  name: string | null;
  email: string;
}

const userCache = new Map<string, { user: CachedUser; cachedAt: number }>();
const CACHE_TTL = 300000; // 5 minutes (increased from 60s for better performance)
const MAX_CACHE_SIZE = 5000; // Increased from 1000 to handle more concurrent users

function getCachedUser(clerkId: string): CachedUser | null {
  const cached = userCache.get(clerkId);
  if (!cached) return null;

  // Check if cache is still valid
  if (Date.now() - cached.cachedAt > CACHE_TTL) {
    userCache.delete(clerkId);
    return null;
  }

  return cached.user;
}

function setCachedUser(clerkId: string, user: CachedUser): void {
  userCache.set(clerkId, { user, cachedAt: Date.now() });

  // Simple cache size management - keep only last MAX_CACHE_SIZE users
  if (userCache.size > MAX_CACHE_SIZE) {
    const firstKey = userCache.keys().next().value;
    if (firstKey) userCache.delete(firstKey);
  }
}

function invalidateUserCache(clerkId: string): void {
  userCache.delete(clerkId);
}

// Export cache invalidation for use in other modules
export { invalidateUserCache };


export interface Context {
  auth: {
    userId: string | null;
    sessionId: string | null;
  };
  prisma: typeof prisma;
  user: {
    id: string;
    clerkId: string;
    platformRoles: PlatformRole;
  } | null;
  requestId: string;
}

// Auto-seed platform plans on first context creation
let plansSeeded = false;
async function ensurePlatformPlansExist() {
  if (plansSeeded) return;

  try {
    const { autoSeedPlatformPlans } = await import('@/lib/seed/platformPlans');
    await autoSeedPlatformPlans();
    plansSeeded = true;
  } catch (error) {
    console.error('Failed to auto-seed platform plans:', error);
  }
}

export const createContext = async (opts: FetchCreateContextFnOptions) => {
  const requestId = generateRequestId();

  // Ensure platform plans exist (runs once on first API call)
  await ensurePlatformPlansExist();

  try {
    const authData = await auth();

    let user = null;
    if (authData.userId) {
      // Check cache first
      const cachedUser = getCachedUser(authData.userId);
      let dbUser: { id: string; clerkId: string; platformRoles: string; name: string | null; email: string } | null = cachedUser;

      if (!cachedUser) {
        // Cache miss - query database with performance monitoring
        const queryStart = performance.now();
        const dbResult = await prisma.user.findUnique({
          where: { clerkId: authData.userId },
          select: {
            id: true,
            clerkId: true,
            platformRoles: true,
            name: true,
            email: true
          },
        });
        const queryDuration = performance.now() - queryStart;

        // Log slow queries
        if (queryDuration > 100) {
          logger.warn('Slow User.findUnique query', {
            duration: `${queryDuration.toFixed(2)}ms`,
            clerkId: authData.userId,
          });
        }

        // Cache the result if found (convert enum to string for cache)
        if (dbResult) {
          dbUser = {
            ...dbResult,
            platformRoles: dbResult.platformRoles as string
          };
          setCachedUser(authData.userId, dbUser);
        }
      }

      if (!dbUser) {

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
              logger.info(`Found user with temporary clerkId, updating: ${existingUserByEmail.clerkId} -> ${authData.userId}`);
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
                select: { id: true, clerkId: true, platformRoles: true, name: true, email: true },
              });
              // Cache the updated user (convert enum to string)
              if (dbUser) {
                setCachedUser(authData.userId, {
                  ...dbUser,
                  platformRoles: dbUser.platformRoles as string
                });
              }
              logger.info(`Successfully updated user with temporary clerkId: ${dbUser?.id}`);
              console.log('✅ Updated User with Temp ClerkId:', {
                userId: dbUser.id,
                clerkId: dbUser.clerkId,
                name: dbUser.name,
                email: dbUser.email
              });
            } else if (existingUserByEmail && existingUserByEmail.clerkId && !existingUserByEmail.clerkId.startsWith('temp_')) {
              // User exists with different real clerkId - this is a conflict
              logger.warn(`Email conflict in tRPC context: User with email ${email} already exists with different clerkId: ${existingUserByEmail.clerkId}`);
              // Don't create a new user, just continue without user context
            } else {
              // No existing user by email, create new one
              const newUser = await prisma.user.create({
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
                select: { id: true, clerkId: true, platformRoles: true, name: true, email: true },
              });
              // Cache the new user (convert enum to string)
              dbUser = {
                ...newUser,
                platformRoles: newUser.platformRoles as string
              };
              setCachedUser(authData.userId, dbUser);
              logger.info(`Successfully created new user with id: ${newUser.id}`);
              console.log('✅ Created New User:', {
                userId: dbUser.id,
                clerkId: dbUser.clerkId,
                name: dbUser.name,
                email: dbUser.email
              });
            }
          } else {
            // No email available, create user with placeholder email
            const newUser = await prisma.user.create({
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
              select: { id: true, clerkId: true, platformRoles: true, name: true, email: true },
            });
            // Cache the new user (convert enum to string)
            dbUser = {
              ...newUser,
              platformRoles: newUser.platformRoles as string
            };
            setCachedUser(authData.userId, dbUser);
            logger.info(`Successfully created new user with placeholder email: ${newUser.id}`);
            console.log('✅ Created New User (Placeholder Email):', {
              userId: dbUser.id,
              clerkId: dbUser.clerkId,
              name: dbUser.name,
              email: dbUser.email
            });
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

      user = dbUser ? {
        ...dbUser,
        platformRoles: toPlatformRole(dbUser.platformRoles as any)
      } : null;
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

// Use singleton security auditor instance for error handling

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error, ctx }) {
    const context: ErrorContext = {
      requestId: ctx?.requestId,
      userId: ctx?.auth.userId || undefined,
      path: shape.data.path || 'unknown',
    };

    // First, try security-aware error formatting
    const securityFormatter = createSecurityAwareErrorFormatter(securityAuditor);
    const securityFormattedError = securityFormatter({ shape, error, ctx });

    // If security formatter modified the shape, use it
    if (securityFormattedError !== shape) {
      return securityFormattedError;
    }

    // Handle authentication/authorization errors to ensure JSON responses
    if (error.code === 'UNAUTHORIZED' || error.code === 'FORBIDDEN') {
      return {
        ...shape,
        data: {
          ...shape.data,
          code: error.code,
          userMessage: error.code === 'UNAUTHORIZED'
            ? 'Authentication required to access this resource'
            : 'Insufficient permissions to perform this action',
          requestId: context.requestId,
          httpStatus: error.code === 'UNAUTHORIZED' ? 401 : 403,
          authError: {
            code: error.code,
            message: error.message,
            type: 'AUTHENTICATION_FAILURE',
            timestamp: new Date().toISOString(),
          },
          // Only include sensitive details in development
          ...(process.env.NODE_ENV === 'development' && {
            originalMessage: error.message,
            stack: error.stack,
          }),
        },
      };
    }

    // Otherwise, use the existing error handling
    // Check if the error has a BaseAppError as cause (from withServiceErrorHandling)
    const errorToNormalize = error.cause instanceof BaseAppError ? error.cause : error;
    const normalizedError = normalizeError(errorToNormalize, context);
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

// Apply tracer middleware to all procedures for automatic performance monitoring
export const publicProcedure = t.procedure.use(tracerMiddleware);

// Create security middleware factory
const securityMiddlewareFactory = createSecurityMiddlewareFactory(securityAuditor);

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

// Procedure with error boundary and security error handling
const withErrorHandling = t.procedure
  .use(tracerMiddleware) // Add tracer to all protected procedures
  .use(securityMiddlewareFactory.securityErrorHandler)
  .use(async ({ next, ctx }) => {
    try {
      return await next();
    } catch (error) {
      // Error will be handled by errorFormatter and security middleware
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

// Enhanced role-specific middleware with proper validation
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
    gymId = input.gymId || input.id || input.gym?.id;
  }

  if (gymId) {
    // Check if user has at least member role in this gym (includes MEMBER, STAFF, ADMIN)
    const userRole = await ctx.prisma.userRole.findUnique({
      where: {
        userId_gymId: {
          userId: ctx.user.id,
          gymId: gymId,
        }
      }
    });

    if (!userRole) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Gym membership required for this operation",
      });
    }

    // Validate role hierarchy - MEMBER, STAFF, and ADMIN all satisfy member requirement
    const validRoles = ["MEMBER", "STAFF", "ADMIN"];
    if (!validRoles.includes(userRole.role)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Member role or higher required for this operation",
      });
    }

    return next({
      ctx: {
        ...ctx,
        gymRole: userRole.role,
        validatedGymId: gymId,
      },
    });
  }

  // For platform-level operations, just ensure user exists
  return next({
    ctx: {
      ...ctx,
      gymRole: undefined,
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
    gymId = input.gymId || input.id || input.gym?.id;
  }

  if (gymId) {
    // Check if user has staff role or higher in this gym
    const userRole = await ctx.prisma.userRole.findUnique({
      where: {
        userId_gymId: {
          userId: ctx.user.id,
          gymId: gymId,
        }
      }
    });

    if (!userRole) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Gym membership required for this operation",
      });
    }

    // Validate role hierarchy - STAFF and ADMIN satisfy staff requirement
    const validRoles = ["STAFF", "ADMIN"];
    if (!validRoles.includes(userRole.role)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Staff role or higher required for this operation",
      });
    }

    return next({
      ctx: {
        ...ctx,
        gymRole: userRole.role,
        validatedGymId: gymId,
      },
    });
  }

  // For platform-level operations, check if user has platform admin role
  if (ctx.user.platformRoles === PlatformRole.ADMIN || ctx.user.platformRoles === PlatformRole.SUPERADMIN) {
    return next({
      ctx: {
        ...ctx,
        gymRole: undefined,
      },
    });
  }

  throw new TRPCError({
    code: "FORBIDDEN",
    message: "Staff role or platform admin required for this operation",
  });
});

const requireAdminRole = t.middleware(async ({ next, ctx, rawInput, path }) => {
  const startTime = Date.now();

  // Extract gymId from input for gym-specific admin checks
  let gymId: string | undefined;
  if (typeof rawInput === 'object' && rawInput !== null) {
    const input = rawInput as Record<string, any>;
    gymId = input.gymId || input.id || input.gym?.id;
  }

  // Log admin authentication attempt
  // Use database user ID if available, otherwise use Clerk ID (validation will handle it)
  const userId = ctx.user?.id || ctx.auth.userId || 'anonymous';

  await globalSecurityAuditor.logAccess({
    id: `admin_auth_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    userId,
    action: 'ADMIN_AUTH_ATTEMPT',
    resource: 'admin_endpoint',
    resourceId: path,
    gymId,
    result: 'ALLOWED', // Attempt is allowed to proceed
    reason: `Admin authentication attempt for endpoint: ${path}${gymId ? ` (gym: ${gymId})` : ''}`,
    ipAddress: 'unknown',
    userAgent: 'unknown',
    requestId: ctx.requestId,
    timestamp: new Date(),
    severity: 'MEDIUM'
  });

  if (!ctx.user) {
    await globalSecurityAuditor.logSecurityViolation({
      id: `admin_auth_fail_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      userId,
      action: 'ADMIN_AUTH_FAILED',
      resource: 'admin_endpoint',
      resourceId: path,
      gymId,
      result: 'DENIED',
      reason: 'User authentication required for admin access',
      ipAddress: 'unknown',
      userAgent: 'unknown',
      requestId: ctx.requestId,
      timestamp: new Date(),
      severity: 'HIGH'
    });

    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required",
    });
  }

  // Check platform-level admin permissions first
  if (ctx.user.platformRoles === PlatformRole.ADMIN || ctx.user.platformRoles === PlatformRole.SUPERADMIN) {
    // Platform admins have access to all operations
    const adminProfile = await ctx.prisma.adminProfile.findUnique({
      where: { userId: ctx.user.id }
    });

    const authDuration = Date.now() - startTime;
    await globalSecurityAuditor.logAccess({
      id: `admin_platform_success_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      userId: ctx.user.id,
      action: 'ADMIN_PLATFORM_AUTH_SUCCESS',
      resource: 'admin_endpoint',
      resourceId: path,
      gymId,
      result: 'ALLOWED',
      reason: `Platform admin authentication successful for endpoint: ${path} (${authDuration}ms) - Role: ${ctx.user.platformRoles}`,
      ipAddress: 'unknown',
      userAgent: 'unknown',
      requestId: ctx.requestId,
      timestamp: new Date(),
      severity: 'LOW'
    });

    return next({
      ctx: {
        ...ctx,
        gymRole: GymRole.ADMIN,
        validatedGymId: gymId,
        adminProfile,
        isPlatformAdmin: true,
      },
    });
  }

  // For gym-specific operations, check gym admin role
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
      await globalSecurityAuditor.logSecurityViolation({
        id: `admin_gym_fail_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        userId: ctx.user.id,
        action: 'ADMIN_GYM_AUTH_FAILED',
        resource: 'gym_admin_endpoint',
        resourceId: path,
        gymId,
        result: 'DENIED',
        reason: `Insufficient gym admin role. Required: ADMIN, Current: ${userRole?.role || 'None'}`,
        ipAddress: 'unknown',
        userAgent: 'unknown',
        requestId: ctx.requestId,
        timestamp: new Date(),
        severity: 'HIGH'
      });

      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Admin role required for this gym operation",
      });
    }

    const authDuration = Date.now() - startTime;
    await globalSecurityAuditor.logAccess({
      id: `admin_gym_success_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      userId: ctx.user.id,
      action: 'ADMIN_GYM_AUTH_SUCCESS',
      resource: 'gym_admin_endpoint',
      resourceId: path,
      gymId,
      result: 'ALLOWED',
      reason: `Gym admin authentication successful for endpoint: ${path} (${authDuration}ms) - Gym: ${gymId}`,
      ipAddress: 'unknown',
      userAgent: 'unknown',
      requestId: ctx.requestId,
      timestamp: new Date(),
      severity: 'LOW'
    });

    return next({
      ctx: {
        ...ctx,
        gymRole: GymRole.ADMIN,
        validatedGymId: gymId,
        isPlatformAdmin: false,
      },
    });
  }

  // For platform operations without gym context, require admin profile
  const adminProfile = await ctx.prisma.adminProfile.findUnique({
    where: { userId: ctx.user.id }
  });

  if (!adminProfile) {
    await globalSecurityAuditor.logSecurityViolation({
      id: `admin_profile_fail_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      userId: ctx.user.id,
      action: 'ADMIN_PROFILE_AUTH_FAILED',
      resource: 'admin_endpoint',
      resourceId: path,
      result: 'DENIED',
      reason: 'Admin profile required for platform admin operations',
      ipAddress: 'unknown',
      userAgent: 'unknown',
      requestId: ctx.requestId,
      timestamp: new Date(),
      severity: 'HIGH'
    });

    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin profile or platform admin role required for this operation",
    });
  }

  const authDuration = Date.now() - startTime;
  await globalSecurityAuditor.logAccess({
    id: `admin_profile_success_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    userId: ctx.user.id,
    action: 'ADMIN_PROFILE_AUTH_SUCCESS',
    resource: 'admin_endpoint',
    resourceId: path,
    result: 'ALLOWED',
    reason: `Admin profile authentication successful for endpoint: ${path} (${authDuration}ms)`,
    ipAddress: 'unknown',
    userAgent: 'unknown',
    requestId: ctx.requestId,
    timestamp: new Date(),
    severity: 'LOW'
  });

  return next({
    ctx: {
      ...ctx,
      gymRole: GymRole.ADMIN,
      adminProfile,
      isPlatformAdmin: false,
    },
  });
});

const requireSuperAdminRole = t.middleware(async ({ next, ctx, rawInput, path }) => {
  const startTime = Date.now();
  const authContext = AuthenticationLogger.extractContext(ctx, rawInput, path, startTime);

  // Log authentication attempt
  await authenticationLogger.logAuthenticationAttempt(authContext, 'SUPERADMIN');

  if (!ctx.user) {
    // Log authentication failure - no user context
    await authenticationLogger.logAuthenticationFailure(
      authContext,
      'SUPERADMIN',
      'User authentication required for super admin access',
      'NO_USER'
    );

    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required",
    });
  }

  if (ctx.user.platformRoles !== PlatformRole.SUPERADMIN) {
    // Log role validation failure
    await authenticationLogger.logRoleValidation(
      { ...authContext, userId: ctx.user.id },
      'SUPERADMIN',
      ctx.user.platformRoles,
      'FAILURE'
    );

    // Log authorization failure - insufficient role
    await authenticationLogger.logAuthenticationFailure(
      { ...authContext, userId: ctx.user.id, userRole: ctx.user.platformRoles },
      'SUPERADMIN',
      `Insufficient role for super admin access. Required: SUPERADMIN, Current: ${ctx.user.platformRoles}`,
      'INSUFFICIENT_ROLE'
    );

    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Super admin role required for this operation",
    });
  }

  // Log successful role validation
  await authenticationLogger.logRoleValidation(
    { ...authContext, userId: ctx.user.id },
    'SUPERADMIN',
    ctx.user.platformRoles,
    'SUCCESS'
  );

  // Log successful authentication
  await authenticationLogger.logAuthenticationSuccess(
    { ...authContext, userId: ctx.user.id, userRole: ctx.user.platformRoles },
    'SUPERADMIN'
  );

  return next({
    ctx: {
      ...ctx,
      gymRole: PlatformRole.SUPERADMIN,
      isPlatformAdmin: true,
      isSuperAdmin: true,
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

// Initialize permission service and use singleton security auditor for enhanced procedures
const globalPermissionService = new PermissionService();
const globalSecurityAuditor = securityAuditor;

// Enhanced middleware for secure permission validation
const securePermissionMiddleware = t.middleware(async ({ next, ctx, rawInput, path }) => {
  const startTime = Date.now();

  // Extract additional context from input for logging
  let gymId: string | undefined;
  let resourceId: string | undefined;

  if (typeof rawInput === 'object' && rawInput !== null) {
    const input = rawInput as Record<string, any>;
    gymId = input.gymId || input.id || input.gym?.id;
    resourceId = input.resourceId || input.id;
  }

  // Log authentication attempt with detailed context
  // Use database user ID if available, otherwise use Clerk ID (validation will handle it)
  const userId = ctx.user?.id || ctx.auth.userId || 'anonymous';

  await globalSecurityAuditor.logAccess({
    id: `auth_attempt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    userId,
    action: 'AUTHENTICATION_ATTEMPT',
    resource: 'api_endpoint',
    resourceId: path,
    gymId,
    result: 'ALLOWED', // Attempt is allowed to proceed
    reason: `Authentication attempt for procedure: ${path}${gymId ? ` (gym: ${gymId})` : ''}`,
    ipAddress: 'unknown', // Would be extracted from request in real implementation
    userAgent: 'unknown', // Would be extracted from request in real implementation
    requestId: ctx.requestId,
    timestamp: new Date(),
    severity: 'LOW'
  });

  if (!ctx.user) {
    // Log authentication failure with detailed context
    await globalSecurityAuditor.logSecurityViolation({
      id: `auth_fail_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      userId,
      action: 'AUTHENTICATION_FAILED',
      resource: 'api_endpoint',
      resourceId: path,
      gymId,
      result: 'DENIED',
      reason: `Authentication failed for procedure: ${path} - User profile not found in database`,
      ipAddress: 'unknown',
      userAgent: 'unknown',
      requestId: ctx.requestId,
      timestamp: new Date(),
      severity: 'HIGH'
    });

    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "User authentication required",
    });
  }

  // Log successful authentication with performance metrics
  const authDuration = Date.now() - startTime;
  await globalSecurityAuditor.logAccess({
    id: `auth_success_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    userId: ctx.user.id,
    action: 'AUTHENTICATION_SUCCESS',
    resource: 'api_endpoint',
    resourceId: path,
    gymId,
    result: 'ALLOWED',
    reason: `Authentication successful for procedure: ${path} (${authDuration}ms)${gymId ? ` (gym: ${gymId})` : ''} - Role: ${ctx.user.platformRoles}`,
    ipAddress: 'unknown',
    userAgent: 'unknown',
    requestId: ctx.requestId,
    timestamp: new Date(),
    severity: 'LOW'
  });

  return next({
    ctx: {
      ...ctx,
      permissionService: globalPermissionService,
      securityAuditor: globalSecurityAuditor,
    }
  });
});

// Dashboard-aware role-based procedures with enhanced security
export const memberProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireDashboardContext)
  .use(requireMemberRole);

export const staffProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireDashboardContext)
  .use(requireStaffRole);

export const adminProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireDashboardContext)
  .use(requireAdminRole);

export const superAdminProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireDashboardContext)
  .use(requireSuperAdminRole);


// Enhanced secure procedure variants with comprehensive validation
export const secureMemberProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(async ({ next, ctx, rawInput }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User authentication required",
      });
    }

    // Extract gymId if present for gym-specific validation
    let gymId: string | undefined;
    if (typeof rawInput === 'object' && rawInput !== null) {
      const input = rawInput as Record<string, any>;
      gymId = input.gymId || input.id || input.gym?.id;
    }

    // Use permission service for validation
    if (gymId) {
      const hasPermission = await globalPermissionService.hasGymPermission(
        ctx.user.id,
        gymId,
        'member_access'
      );

      if (!hasPermission) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Member access required for this gym operation",
        });
      }
    }

    return next({
      ctx: {
        ...ctx,
        validatedGymId: gymId,
      }
    });
  });

export const secureAdminProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(async ({ next, ctx, rawInput }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User authentication required",
      });
    }

    // Extract gymId if present for gym-specific validation
    let gymId: string | undefined;
    if (typeof rawInput === 'object' && rawInput !== null) {
      const input = rawInput as Record<string, any>;
      gymId = input.gymId || input.id || input.gym?.id;
    }

    // Validate admin permissions using permission service
    let hasAdminPermission = false;

    // Check platform admin role first
    if (ctx.user.platformRoles === PlatformRole.ADMIN || ctx.user.platformRoles === PlatformRole.SUPERADMIN) {
      hasAdminPermission = true;
    } else if (gymId) {
      // Check gym-specific admin permission
      hasAdminPermission = await globalPermissionService.validateGymRole(
        ctx.user.id,
        gymId,
        GymRole.ADMIN
      );
    } else {
      // Check if user has admin profile for platform operations
      hasAdminPermission = await globalPermissionService.hasPlatformPermission(
        ctx.user.id,
        'admin_access'
      );
    }

    if (!hasAdminPermission) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Admin access required for this operation",
      });
    }

    // All admin operations require an adminProfile record
    const adminProfile = await ctx.prisma.adminProfile.findUnique({
      where: { userId: ctx.user.id }
    });

    if (!adminProfile) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Admin profile required for this operation",
      });
    }

    return next({
      ctx: {
        ...ctx,
        validatedGymId: gymId,
        isAdminValidated: true,
        adminProfile,
      }
    });
  });

export const secureSuperAdminProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(async ({ next, ctx, path }) => {
    const startTime = Date.now();

    // Log secure super admin authentication attempt
    // Use database user ID if available, otherwise use Clerk ID (validation will handle it)
    const userId = ctx.user?.id || ctx.auth.userId || 'anonymous';

    await globalSecurityAuditor.logAccess({
      id: `secure_superadmin_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      userId,
      action: 'SECURE_SUPERADMIN_AUTH_ATTEMPT',
      resource: 'secure_superadmin_endpoint',
      resourceId: path,
      result: 'ALLOWED', // Attempt is allowed to proceed
      reason: `Secure super admin authentication attempt for endpoint: ${path}`,
      ipAddress: 'unknown',
      userAgent: 'unknown',
      requestId: ctx.requestId,
      timestamp: new Date(),
      severity: 'HIGH'
    });

    if (!ctx.user) {
      await globalSecurityAuditor.logSecurityViolation({
        id: `secure_superadmin_fail_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        userId,
        action: 'SECURE_SUPERADMIN_AUTH_FAILED',
        resource: 'secure_superadmin_endpoint',
        resourceId: path,
        result: 'DENIED',
        reason: 'User authentication required for secure super admin access',
        ipAddress: 'unknown',
        userAgent: 'unknown',
        requestId: ctx.requestId,
        timestamp: new Date(),
        severity: 'CRITICAL'
      });

      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User authentication required",
      });
    }

    // Validate super admin role using permission service
    const hasSuperAdminRole = await globalPermissionService.validatePlatformRole(
      ctx.user.id,
      PlatformRole.SUPERADMIN
    );

    if (!hasSuperAdminRole) {
      await globalSecurityAuditor.logSecurityViolation({
        id: `secure_superadmin_role_fail_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        userId: ctx.user.id,
        action: 'SECURE_SUPERADMIN_ROLE_DENIED',
        resource: 'secure_superadmin_endpoint',
        resourceId: path,
        result: 'DENIED',
        reason: `Insufficient role for secure super admin access. Required: SUPERADMIN, Current: ${ctx.user.platformRoles}`,
        ipAddress: 'unknown',
        userAgent: 'unknown',
        requestId: ctx.requestId,
        timestamp: new Date(),
        severity: 'CRITICAL'
      });

      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Super admin role required for this operation",
      });
    }

    // Log successful secure super admin authentication
    const authDuration = Date.now() - startTime;
    await globalSecurityAuditor.logAccess({
      id: `secure_superadmin_success_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      userId: ctx.user.id,
      action: 'SECURE_SUPERADMIN_AUTH_SUCCESS',
      resource: 'secure_superadmin_endpoint',
      resourceId: path,
      result: 'ALLOWED',
      reason: `Secure super admin authentication successful for endpoint: ${path} (${authDuration}ms)`,
      ipAddress: 'unknown',
      userAgent: 'unknown',
      requestId: ctx.requestId,
      timestamp: new Date(),
      severity: 'LOW'
    });

    return next({
      ctx: {
        ...ctx,
        isSuperAdminValidated: true,
      }
    });
  });

// Gym-specific procedure variants with comprehensive validation
export const gymMemberProcedureSecure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(async ({ next, ctx, rawInput }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User authentication required",
      });
    }

    // Extract gymId - required for gym-specific operations
    let gymId: string | undefined;
    if (typeof rawInput === 'object' && rawInput !== null) {
      const input = rawInput as Record<string, any>;
      gymId = input.gymId || input.id || input.gym?.id;
    }

    if (!gymId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Gym ID is required for gym member operations",
      });
    }

    // Validate gym membership using permission service
    const hasGymMembership = await globalPermissionService.validateGymRole(
      ctx.user.id,
      gymId,
      GymRole.MEMBER
    );

    if (!hasGymMembership) {
      // Log security violation
      await globalSecurityAuditor.logSecurityViolation({
        id: crypto.randomUUID(),
        userId: ctx.user.id,
        action: 'gym_member_access_denied',
        resource: 'gym',
        gymId,
        result: 'DENIED',
        reason: 'User does not have member access to this gym',
        ipAddress: 'unknown',
        userAgent: 'unknown',
        timestamp: new Date(),
        severity: 'MEDIUM'
      });

      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Gym membership required for this operation",
      });
    }

    // Get user's actual role in the gym for context
    const userPermissions = await globalPermissionService.getUserPermissions(ctx.user.id, gymId);

    return next({
      ctx: {
        ...ctx,
        validatedGymId: gymId,
        gymMembershipValidated: true,
        userGymPermissions: userPermissions,
      }
    });
  });

export const gymAdminProcedureSecure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(async ({ next, ctx, rawInput }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User authentication required",
      });
    }

    // Extract gymId - required for gym admin operations
    let gymId: string | undefined;
    if (typeof rawInput === 'object' && rawInput !== null) {
      const input = rawInput as Record<string, any>;
      gymId = input.gymId || input.id || input.gym?.id;
    }

    if (!gymId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Gym ID is required for gym admin operations",
      });
    }

    // Check if user is platform admin first (they have access to all gyms)
    const isPlatformAdmin = ctx.user.platformRoles === PlatformRole.ADMIN || ctx.user.platformRoles === PlatformRole.SUPERADMIN;

    let hasGymAdminAccess = false;

    if (isPlatformAdmin) {
      hasGymAdminAccess = true;
    } else {
      // Validate gym admin role using permission service
      hasGymAdminAccess = await globalPermissionService.validateGymRole(
        ctx.user.id,
        gymId,
        GymRole.ADMIN
      );
    }

    if (!hasGymAdminAccess) {
      // Log security violation
      await globalSecurityAuditor.logSecurityViolation({
        id: crypto.randomUUID(),
        userId: ctx.user.id,
        action: 'gym_admin_access_denied',
        resource: 'gym',
        gymId,
        result: 'DENIED',
        reason: 'User does not have admin access to this gym',
        ipAddress: 'unknown',
        userAgent: 'unknown',
        timestamp: new Date(),
        severity: 'HIGH'
      });

      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Gym admin role required for this operation",
      });
    }

    return next({
      ctx: {
        ...ctx,
        validatedGymId: gymId,
        gymAdminValidated: true,
        isPlatformAdmin,
      }
    });
  });

export const gymStaffProcedureSecure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(async ({ next, ctx, rawInput }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User authentication required",
      });
    }

    // Extract gymId - required for gym staff operations
    let gymId: string | undefined;
    if (typeof rawInput === 'object' && rawInput !== null) {
      const input = rawInput as Record<string, any>;
      gymId = input.gymId || input.id || input.gym?.id;
    }

    if (!gymId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Gym ID is required for gym staff operations",
      });
    }

    // Check if user is platform admin first (they have access to all gyms)
    const isPlatformAdmin = ctx.user.platformRoles === PlatformRole.ADMIN || ctx.user.platformRoles === PlatformRole.SUPERADMIN;

    let hasGymStaffAccess = false;

    if (isPlatformAdmin) {
      hasGymStaffAccess = true;
    } else {
      // Validate gym staff role or higher using permission service
      hasGymStaffAccess = await globalPermissionService.validateGymRole(
        ctx.user.id,
        gymId,
        GymRole.STAFF
      );
    }

    if (!hasGymStaffAccess) {
      // Log security violation
      await globalSecurityAuditor.logSecurityViolation({
        id: crypto.randomUUID(),
        userId: ctx.user.id,
        action: 'gym_staff_access_denied',
        resource: 'gym',
        gymId,
        result: 'DENIED',
        reason: 'User does not have staff access to this gym',
        ipAddress: 'unknown',
        userAgent: 'unknown',
        timestamp: new Date(),
        severity: 'MEDIUM'
      });

      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Gym staff role or higher required for this operation",
      });
    }

    // Get user's actual role in the gym for context
    const userPermissions = await globalPermissionService.getUserPermissions(ctx.user.id, gymId);

    return next({
      ctx: {
        ...ctx,
        validatedGymId: gymId,
        gymStaffValidated: true,
        isPlatformAdmin,
        userGymPermissions: userPermissions,
      }
    });
  });
// Export feature guard functions - types and functions already exported above

