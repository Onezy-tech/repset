import { z } from "zod";
import { router, secureAdminProcedure, publicProcedure, protectedProcedure, secureSuperAdminProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";
import { db } from "@/server/db";
import { MigrationStatus, MigrationPriority, MigrationFileType } from "@prisma/client";
import { MigrationAIService } from "@/lib/services/migration-ai";
import { MigrationSeederService } from "@/lib/services/migration-seeder";
import { MigrationNotificationService } from "@/lib/services/migration-notifications";

// Input validation schemas
const createMigrationRequestSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().optional(),
  previousSoftwareName: z.string().optional(),
  expectedMemberCount: z.number().int().positive().optional(),
  expectedPlanCount: z.number().int().positive().optional(),
  additionalNotes: z.string().optional(),
  priority: z.nativeEnum(MigrationPriority).default(MigrationPriority.NORMAL),
  gymId: z.string().optional(), // Optional - can be created during migration
});

const addMigrationFileSchema = z.object({
  migrationRequestId: z.string(),
  originalFileName: z.string(),
  uploadedFileName: z.string(),
  fileUrl: z.string(),
  fileType: z.nativeEnum(MigrationFileType),
  fileSizeBytes: z.bigint(),
  mimeType: z.string(),
  description: z.string().optional(),
  containsMembers: z.boolean().default(false),
  containsPlans: z.boolean().default(false),
  containsPayments: z.boolean().default(false),
  containsClasses: z.boolean().default(false),
});

const updateMigrationStatusSchema = z.object({
  migrationRequestId: z.string(),
  status: z.nativeEnum(MigrationStatus),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

export const migrationRouter = router({
  // Create a new migration request (Admin only)
  create: secureAdminProcedure
    .input(createMigrationRequestSchema)
    .mutation(async ({ ctx, input }) => {
      // Verify admin has access to the gym (if specified)
      if (input.gymId) {
        const gym = await db.gym.findFirst({
          where: {
            id: input.gymId,
            OR: [
              { creatorId: ctx.adminProfile.id },
              { admins: { some: { id: ctx.adminProfile.id } } }
            ]
          }
        });

        if (!gym) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "You don't have access to this gym"
          });
        }
      }

      const migrationRequest = await db.migrationRequest.create({
        data: {
          requesterId: ctx.adminProfile.id,
          gymId: input.gymId,
          title: input.title,
          description: input.description,
          previousSoftwareName: input.previousSoftwareName,
          expectedMemberCount: input.expectedMemberCount,
          expectedPlanCount: input.expectedPlanCount,
          additionalNotes: input.additionalNotes,
          priority: input.priority,
          status: MigrationStatus.PENDING,
        },
        include: {
          requester: {
            include: {
              user: true
            }
          },
          gym: true,
        }
      });

      // Create initial status update
      await db.migrationStatusUpdate.create({
        data: {
          migrationRequestId: migrationRequest.id,
          fromStatus: null,
          toStatus: MigrationStatus.PENDING,
          reason: "Migration request created",
          changedBy: ctx.user!.id,
        }
      });

      // Send notifications
      const notificationService = new MigrationNotificationService();
      
      // Notify superadmins of new request
      await notificationService.notifySuperAdminsNewRequest(migrationRequest.id);
      
      // Send status change notification to admin
      await notificationService.sendStatusChangeNotification(
        migrationRequest.id,
        null,
        MigrationStatus.PENDING
      );

      return migrationRequest;
    }),

  // Add files to a migration request
  addFiles: secureAdminProcedure
    .input(z.object({
      migrationRequestId: z.string(),
      files: z.array(addMigrationFileSchema.omit({ migrationRequestId: true }))
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify admin owns this migration request
      const migrationRequest = await db.migrationRequest.findFirst({
        where: {
          id: input.migrationRequestId,
          requesterId: ctx.adminProfile.id
        }
      });

      if (!migrationRequest) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You don't have access to this migration request"
        });
      }

      const migrationFiles = await db.migrationFile.createMany({
        data: input.files.map(file => ({
          migrationRequestId: input.migrationRequestId,
          uploadedBy: ctx.user!.id,
          ...file
        }))
      });

      // Update migration request with file count info
      await db.migrationRequest.update({
        where: { id: input.migrationRequestId },
        data: {
          updatedAt: new Date()
        }
      });

      return migrationFiles;
    }),

  // Get all migration requests for an admin
  getMyRequests: secureAdminProcedure
    .input(z.object({
      status: z.nativeEnum(MigrationStatus).optional(),
      page: z.number().int().positive().default(1),
      limit: z.number().int().positive().max(100).default(10),
    }))
    .query(async ({ ctx, input }) => {
      const { page, limit, status } = input;
      const offset = (page - 1) * limit;

      const where = {
        requesterId: ctx.adminProfile.id,
        ...(status && { status }),
      };

      const [requests, total] = await Promise.all([
        db.migrationRequest.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: offset,
          take: limit,
          include: {
            gym: {
              select: { id: true, name: true, slug: true }
            },
            uploadedFiles: {
              select: {
                id: true,
                originalFileName: true,
                fileType: true,
                fileSizeBytes: true,
                containsMembers: true,
                containsPlans: true,
                containsPayments: true,
                containsClasses: true,
              }
            },
            _count: {
              select: {
                uploadedFiles: true,
                statusUpdates: true,
              }
            }
          }
        }),
        db.migrationRequest.count({ where })
      ]);

      return {
        requests,
        total,
        pages: Math.ceil(total / limit),
        currentPage: page,
      };
    }),

  // Get a single migration request with full details
  getById: secureAdminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const migrationRequest = await db.migrationRequest.findFirst({
        where: {
          id: input.id,
          requesterId: ctx.adminProfile.id
        },
        include: {
          requester: {
            include: {
              user: {
                select: { id: true, name: true, email: true, imageUrl: true }
              }
            }
          },
          gym: {
            select: { id: true, name: true, slug: true, address: true }
          },
          uploadedFiles: {
            orderBy: { uploadedAt: "desc" }
          },
          statusUpdates: {
            orderBy: { changedAt: "desc" },
            take: 10
          },
          notifications: {
            where: { recipientId: ctx.user!.id },
            orderBy: { createdAt: "desc" },
            take: 5
          }
        }
      });

      if (!migrationRequest) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Migration request not found"
        });
      }

      return migrationRequest;
    }),

  // Update migration request status (SuperAdmin only)
  updateStatus: secureSuperAdminProcedure
    .input(updateMigrationStatusSchema)
    .mutation(async ({ ctx, input }) => {

      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: input.migrationRequestId },
        select: { id: true, status: true, requesterId: true }
      });

      if (!migrationRequest) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Migration request not found"
        });
      }

      // Update the migration request
      const updatedRequest = await db.migrationRequest.update({
        where: { id: input.migrationRequestId },
        data: {
          status: input.status,
          processedBy: ctx.user!.id,
          processedAt: input.status === MigrationStatus.PROCESSING ? new Date() : undefined,
          completedAt: input.status === MigrationStatus.COMPLETED ? new Date() : undefined,
          updatedAt: new Date(),
        },
        include: {
          requester: {
            include: {
              user: {
                select: { id: true, name: true, email: true }
              }
            }
          }
        }
      });

      // Create status update record
      await db.migrationStatusUpdate.create({
        data: {
          migrationRequestId: input.migrationRequestId,
          fromStatus: migrationRequest.status,
          toStatus: input.status,
          reason: input.reason,
          notes: input.notes,
          changedBy: ctx.user!.id,
        }
      });

      // Send notification
      const notificationService = new MigrationNotificationService();
      await notificationService.sendStatusChangeNotification(
        input.migrationRequestId,
        migrationRequest.status,
        input.status,
        input.reason
      );

      return updatedRequest;
    }),

  // Get all migration requests for superadmin
  getAllRequests: secureSuperAdminProcedure
    .input(z.object({
      status: z.nativeEnum(MigrationStatus).optional(),
      priority: z.nativeEnum(MigrationPriority).optional(),
      page: z.number().int().positive().default(1),
      limit: z.number().int().positive().max(100).default(20),
    }))
    .query(async ({ ctx, input }) => {

      const { page, limit, status, priority } = input;
      const offset = (page - 1) * limit;

      const where: any = {};
      if (status) where.status = status;
      if (priority) where.priority = priority;

      const [requests, total] = await Promise.all([
        db.migrationRequest.findMany({
          where,
          orderBy: [
            { priority: "desc" },
            { createdAt: "desc" }
          ],
          skip: offset,
          take: limit,
          include: {
            requester: {
              include: {
                user: {
                  select: { id: true, name: true, email: true, imageUrl: true }
                }
              }
            },
            gym: {
              select: { id: true, name: true, slug: true }
            },
            _count: {
              select: {
                uploadedFiles: true,
                statusUpdates: true,
              }
            }
          }
        }),
        db.migrationRequest.count({ where })
      ]);

      return {
        requests,
        total,
        pages: Math.ceil(total / limit),
        currentPage: page,
      };
    }),

  // Get migration statistics for superadmin dashboard
  getStats: secureSuperAdminProcedure
    .query(async ({ ctx }) => {

      const [
        totalRequests,
        pendingRequests,
        processingRequests,
        completedRequests,
        failedRequests,
        recentRequests,
        totalFiles
      ] = await Promise.all([
        db.migrationRequest.count(),
        db.migrationRequest.count({ where: { status: MigrationStatus.PENDING } }),
        db.migrationRequest.count({ where: { status: MigrationStatus.PROCESSING } }),
        db.migrationRequest.count({ where: { status: MigrationStatus.COMPLETED } }),
        db.migrationRequest.count({ where: { status: MigrationStatus.FAILED } }),
        db.migrationRequest.count({
          where: {
            createdAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
            }
          }
        }),
        db.migrationFile.count()
      ]);

      return {
        totalRequests,
        pendingRequests,
        processingRequests,
        completedRequests,
        failedRequests,
        recentRequests,
        totalFiles,
        completionRate: totalRequests > 0 ? (completedRequests / totalRequests) * 100 : 0,
      };
    }),

  // Process migration files with AI (SuperAdmin only)
  processWithAI: secureSuperAdminProcedure
    .input(z.object({ migrationRequestId: z.string() }))
    .mutation(async ({ ctx, input }) => {

      const migrationAI = new MigrationAIService();
      const result = await migrationAI.processMigrationFiles(input.migrationRequestId);

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "AI processing failed"
        });
      }

      return result.data;
    }),

  // Generate database seed from AI-processed data (SuperAdmin only)
  generateSeed: secureSuperAdminProcedure
    .input(z.object({ migrationRequestId: z.string() }))
    .mutation(async ({ ctx, input }) => {

      // Get migration request with AI-extracted data
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: input.migrationRequestId }
      });

      if (!migrationRequest) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Migration request not found"
        });
      }

      if (!migrationRequest.aiExtractedData) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Migration must be processed with AI first"
        });
      }

      const seeder = new MigrationSeederService();
      const result = await seeder.seedGymData(
        input.migrationRequestId,
        migrationRequest.aiExtractedData as any
      );

      if (!result.success) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: result.error || "Database seeding failed"
        });
      }

      return result;
    }),

  // Get detailed migration request (accessible by owner admin and superadmins)
  getDetailedById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Authentication required"
        });
      }

      const isSuperAdmin = ctx.user.platformRoles === "SUPERADMIN";
      const adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user.id }
      });

      // Build where condition based on user role
      const where: any = { id: input.id };
      if (!isSuperAdmin && adminProfile) {
        where.requesterId = adminProfile.id;
      } else if (!isSuperAdmin) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Access denied"
        });
      }

      const migrationRequest = await db.migrationRequest.findFirst({
        where,
        include: {
          requester: {
            include: {
              user: {
                select: { id: true, name: true, email: true, imageUrl: true }
              }
            }
          },
          gym: {
            select: { id: true, name: true, slug: true, address: true, status: true }
          },
          uploadedFiles: {
            orderBy: { uploadedAt: "desc" }
          },
          statusUpdates: {
            orderBy: { changedAt: "desc" },
            take: 20
          },
          notifications: {
            where: { recipientId: ctx.user.id },
            orderBy: { createdAt: "desc" },
            take: 10
          },
          _count: {
            select: {
              uploadedFiles: true,
              statusUpdates: true,
              notifications: true
            }
          }
        }
      });

      if (!migrationRequest) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Migration request not found"
        });
      }

      return migrationRequest;
    }),
});
