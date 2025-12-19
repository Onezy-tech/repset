import { prisma } from "@/db";

/**
 * Standard service context interface used across all services
 */
export interface ServiceContext {
  prisma: typeof prisma;
  user: {
    id: string;
    clerkId?: string;
  };
  requestId?: string;
}

/**
 * Public service context for operations that don't require authentication
 */
export interface PublicServiceContext {
  prisma: typeof prisma;
  requestId?: string;
}
