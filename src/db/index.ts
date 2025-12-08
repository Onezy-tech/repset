import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Initialize Prisma Client with enhanced query logging for performance monitoring
 */
const createPrismaClient = () => {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === "development"
      ? ["query", "error", "warn"]
      : ["error"],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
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
