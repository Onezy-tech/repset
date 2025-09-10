import type { PrismaClient } from "@prisma/client";

/**
 * Standard service context interface
 * Used across all service functions for consistency
 */
export interface ServiceContext {
  [x: string]: string | undefined;
  prisma: PrismaClient;
  user: {
    id: string;
    clerkId: string;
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