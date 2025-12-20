import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../lib/prisma/generated/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Initialize Prisma Client with enhanced query logging for performance monitoring
 */
const createPrismaClient = () => {
  // Create PostgreSQL connection pool
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  // Create Prisma adapter
  const adapter = new PrismaPg(pool);

  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development"
      ? ["error", "warn"]  // Removed "query" to reduce log noise
      : ["error"],
  });

  // Enhanced SQL query performance monitoring using Prisma extensions (only in development)
  if (process.env.NODE_ENV === "development") {
    return client.$extends({
      query: {
        $allModels: {
          async $allOperations({ operation, model, args, query }) {
            const start = Date.now();
            const result = await query(args);
            const duration = Date.now() - start;

            // Color-coded SQL performance logging
            const perfIndicator = duration > 500 ? '🔴' : duration > 100 ? '🟡' : '🟢';

            console.log(
              `${perfIndicator} [SQL ${duration}ms] ${model}.${operation}`
            );

            return result;
          },
        },
      },
    }) as unknown as PrismaClient;
  }

  return client;
};

export const prisma =
  globalForPrisma.prisma ?? createPrismaClient();

// Prevent multiple instances of Prisma Client in development
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
