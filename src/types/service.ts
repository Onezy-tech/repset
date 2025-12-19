import type {  PrismaClient  } from "@/lib/prisma/generated/client";

/**
 * Standard service context interface
 * Used across all service functions for consistency
 */
export interface ServiceContext {
  prisma: PrismaClient;
  user: {
    id: string;
    clerkId: string;
    platformRoles: "SUPERADMIN" | "ADMIN" | "USER";
  };
}

/**
 * Extended service context with user email
 * Used when email is required for operations
 */
export interface ServiceContextWithEmail extends ServiceContext {
  user: ServiceContext['user'] & {
    email: string;
  };
}

/**
 * Profile completion status
 */
export interface ProfileCompletionStatus {
  isComplete: boolean;
  missingFields: string[];
  completionPercentage: number;
}

/**
 * Route protection configuration
 */
export interface RouteProtectionConfig {
  requireProfileCompletion: boolean;
  allowedIncompleteRoutes: string[];
  redirectPath: string;
}
