// Migration router - simplified version after schema cleanup
// Complex migration features have been removed as they were not actively used
// This provides basic migration request functionality

import { z } from "zod";
import { router, secureAdminProcedure } from "../trpc";
import { db } from "@/server/db";
import { MigrationStatus } from "@prisma/client";

// Simplified input schema
const createMigrationRequestSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().optional(),
  gymId: z.string().optional(),
});

export const migrationRouter = router({
  // Create a basic migration request (Admin only)
  create: secureAdminProcedure
    .input(createMigrationRequestSchema)
    .mutation(async ({ ctx, input }) => {
      const migrationRequest = await db.migrationRequest.create({
        data: {
          requesterId: ctx.adminProfile.id,
          gymId: input.gymId,
          title: input.title,
          description: input.description,
          status: MigrationStatus.PENDING,
        }
      });

      return migrationRequest;
    }),

  // Get migration requests (simplified)
  getMyRequests: secureAdminProcedure
    .query(async ({ ctx }) => {
      return db.migrationRequest.findMany({
        where: { requesterId: ctx.adminProfile.id },
        orderBy: { createdAt: "desc" },
        take: 50
      });
    }),
});
