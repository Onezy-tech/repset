// Migration router - updated to support UI requirements
// Extended to handle migration requests with additional fields and file attachments

import { db } from "@/server/db";
import { z } from "zod";
import { router, secureAdminProcedure, secureSuperAdminProcedure } from "../trpc";

// Define MigrationStatus enum since it's not in Prisma schema yet
enum MigrationStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  REVIEWING = "REVIEWING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED"
}

// Enhanced input schema to match UI expectations
const createMigrationRequestSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().optional(),
  previousSoftwareName: z.string().optional(),
  expectedMemberCount: z.number().optional(),
  expectedPlanCount: z.number().optional(),
  additionalNotes: z.string().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  gymId: z.string().optional(),
});

// Schema for adding files to migration request
const addFilesSchema = z.object({
  migrationRequestId: z.string(),
  files: z.array(z.object({
    originalFileName: z.string(),
    uploadedFileName: z.string(),
    fileUrl: z.string(),
    fileType: z.string(),
    fileSizeBytes: z.number(), // Changed from z.bigint() to z.number()
    mimeType: z.string(),
    description: z.string().optional(),
    containsMembers: z.boolean().optional().default(false),
    containsPlans: z.boolean().optional().default(false),
    containsPayments: z.boolean().optional().default(false),
    containsClasses: z.boolean().optional().default(false),
  }))
});

export const migrationRouter = router({
  // Create a migration request with extended fields (Admin only)
  create: secureAdminProcedure
    .input(createMigrationRequestSchema)
    .mutation(async ({ ctx, input }) => {
      // Store additional fields as JSON in description if they exist
      const extendedData = {
        description: input.description,
        previousSoftwareName: input.previousSoftwareName,
        expectedMemberCount: input.expectedMemberCount,
        expectedPlanCount: input.expectedPlanCount,
        additionalNotes: input.additionalNotes,
        priority: input.priority,
      };

      const migrationRequest = await db.migrationRequest.create({
        data: {
          requesterId: ctx.adminProfile.id,
          gymId: input.gymId,
          title: input.title,
          description: JSON.stringify(extendedData),
          status: MigrationStatus.PENDING,
        }
      });

      return migrationRequest;
    }),

  // Add files to migration request
  addFiles: secureAdminProcedure
    .input(addFilesSchema)
    .mutation(async ({ ctx, input }) => {
      // Verify the migration request belongs to the current admin
      const migrationRequest = await db.migrationRequest.findFirst({
        where: {
          id: input.migrationRequestId,
          requesterId: ctx.adminProfile.id,
        },
      });

      if (!migrationRequest) {
        throw new Error("Migration request not found or access denied");
      }

      // Since we don't have a MigrationFile model, we'll store file info as JSON
      // in the migration request description along with other data
      let existingData = {};
      try {
        existingData = JSON.parse(migrationRequest.description || '{}');
      } catch {
        // If parsing fails, start with empty object
        existingData = {};
      }

      // Add files to the existing data
      const updatedData = {
        ...existingData,
        files: input.files,
      };

      // Update the migration request with file information
      const updatedRequest = await db.migrationRequest.update({
        where: { id: input.migrationRequestId },
        data: {
          description: JSON.stringify(updatedData),
        },
      });

      return {
        success: true,
        migrationRequestId: input.migrationRequestId,
        filesCount: input.files.length,
      };
    }),

  // Get single migration request by ID
  getById: secureAdminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const migrationRequest = await db.migrationRequest.findFirst({
        where: {
          id: input.id,
          requesterId: ctx.adminProfile.id,
        },
        include: {
          requester: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                }
              }
            }
          },
          gym: {
            select: {
              id: true,
              name: true,
            }
          }
        },
      });

      if (!migrationRequest) {
        throw new Error("Migration request not found or access denied");
      }

      // Parse the JSON description to extract structured data
      let parsedData = {};
      try {
        parsedData = JSON.parse(migrationRequest.description || '{}');
      } catch {
        // If parsing fails, use the raw description
        parsedData = { description: migrationRequest.description };
      }

      return {
        ...migrationRequest,
        parsedData,
      };
    }),

  // Get migration requests with filtering
  getMyRequests: secureAdminProcedure
    .input(z.object({
      status: z.string().optional(),
      page: z.number().optional().default(1),
      limit: z.number().optional().default(50),
    }).optional())
    .query(async ({ ctx, input }) => {
      const { status, page = 1, limit = 50 } = input || {};

      // Build where clause
      const where: any = {
        requesterId: ctx.adminProfile.id,
      };

      if (status && status !== 'all') {
        where.status = status;
      }

      const requests = await db.migrationRequest.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: (page - 1) * limit,
        include: {
          requester: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                }
              }
            }
          },
          gym: {
            select: {
              id: true,
              name: true,
            }
          }
        },
      });

      // Parse JSON data and add to each request
      const processedRequests = requests.map(request => {
        let parsedData = {};
        try {
          parsedData = JSON.parse(request.description || '{}');
        } catch {
          parsedData = { description: request.description };
        }

        return {
          ...request,
          parsedData,
          // Extract commonly used fields for easier access
          previousSoftwareName: (parsedData as any).previousSoftwareName,
          expectedMemberCount: (parsedData as any).expectedMemberCount,
          expectedPlanCount: (parsedData as any).expectedPlanCount,
          additionalNotes: (parsedData as any).additionalNotes,
          priority: (parsedData as any).priority || 'MEDIUM',
          uploadedFiles: (parsedData as any).files || [],
          dataDescription: (parsedData as any).description
        };
      });

      // Get total count for pagination
      const totalCount = await db.migrationRequest.count({ where });

      return {
        requests: processedRequests,
        totalCount,
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
      };
    }),

  // Get detailed migration request by ID (superadmin only)
  getDetailedById: secureSuperAdminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: input.id },
        include: {
          requester: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                }
              }
            }
          },
          gym: {
            select: {
              id: true,
              name: true,
            }
          }
        },
      });

      if (!migrationRequest) {
        throw new Error("Migration request not found");
      }

      // Parse the JSON description to extract structured data
      let parsedData = {};
      try {
        parsedData = JSON.parse(migrationRequest.description || '{}');
      } catch {
        parsedData = { description: migrationRequest.description };
      }

      return {
        ...migrationRequest,
        parsedData,
      };
    }),

  // Update migration status (superadmin only)
  updateStatus: secureSuperAdminProcedure
    .input(z.object({
      id: z.string(),
      status: z.enum(["PENDING", "PROCESSING", "REVIEWING", "COMPLETED", "FAILED", "CANCELLED"]),
    }))
    .mutation(async ({ ctx, input }) => {
      const updatedRequest = await db.migrationRequest.update({
        where: { id: input.id },
        data: { status: input.status },
      });

      return updatedRequest;
    }),

  // Process migration with AI
  processWithAI: secureSuperAdminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Get the migration request first
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: input.id },
      });

      if (!migrationRequest) {
        throw new Error("Migration request not found");
      }

      // Update status to processing
      await db.migrationRequest.update({
        where: { id: input.id },
        data: { status: MigrationStatus.PROCESSING },
      });

      // Parse existing data
      let existingData = {};
      try {
        existingData = JSON.parse(migrationRequest.description || '{}');
      } catch {
        existingData = {};
      }

      // Get files from existing data
      const files = (existingData as any).files || [];
      if (files.length === 0) {
        throw new Error("No files found to process");
      }

      try {
        // Import and use the real AI service
        const { processMigrationFiles } = await import('@/lib/services/migration-ai');

        // Process files with AI
        const processingResult = await processMigrationFiles(files);

        if (!processingResult.success) {
          // Update status to failed
          await db.migrationRequest.update({
            where: { id: input.id },
            data: { status: MigrationStatus.FAILED },
          });
          throw new Error(processingResult.message);
        }

        // Update the migration request with extracted data
        const updatedData = {
          ...existingData,
          aiExtractedData: processingResult.extractedData,
          aiProcessingStartedAt: new Date().toISOString(),
          aiProcessingCompletedAt: new Date().toISOString(),
          aiConfidence: processingResult.confidence,
          aiProcessingTime: processingResult.processingTime
        };

        await db.migrationRequest.update({
          where: { id: input.id },
          data: {
            description: JSON.stringify(updatedData),
            status: MigrationStatus.REVIEWING
          },
        });

        // Generate dynamic success message based on extracted categories
        const categories = processingResult.extractedData?.categories || [];
        const totalItems = processingResult.extractedData?.summary?.totalItems || 0;
        const categoryDescriptions = categories.map(cat => `${cat.totalCount} ${cat.category.toLowerCase()}`).join(', ');

        return {
          success: true,
          message: totalItems > 0
            ? `AI processing completed successfully! Extracted ${totalItems} items: ${categoryDescriptions}.`
            : 'AI processing completed but no data was extracted from the uploaded files.',
          extractedData: {
            categories: categories.map(cat => ({
              category: cat.category,
              count: cat.totalCount,
              description: cat.description
            })),
            totalItems,
            categoriesFound: processingResult.extractedData?.summary?.categoriesFound || []
          },
          confidence: processingResult.confidence,
          processingTime: processingResult.processingTime
        };

      } catch (error) {
        // Update status to failed
        await db.migrationRequest.update({
          where: { id: input.id },
          data: { status: MigrationStatus.FAILED },
        });

        throw new Error(`AI processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }),

  // Generate seed data
  generateSeed: secureSuperAdminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Here you would implement seed generation logic
      // For now, just return success
      return { success: true, message: "Seed generation started" };
    }),

  // Get migration statistics (superadmin only)
  getStats: secureSuperAdminProcedure
    .query(async ({ ctx }) => {
      const stats = await db.migrationRequest.groupBy({
        by: ['status'],
        _count: {
          status: true,
        },
      });

      const totalRequests = await db.migrationRequest.count();

      return {
        totalRequests,
        byStatus: stats.reduce((acc, stat) => {
          acc[stat.status] = stat._count.status;
          return acc;
        }, {} as Record<string, number>),
      };
    }),

  // Get all migration requests (superadmin only)
  getAllRequests: secureSuperAdminProcedure
    .input(z.object({
      status: z.string().optional(),
      page: z.number().optional().default(1),
      limit: z.number().optional().default(50),
    }).optional())
    .query(async ({ ctx, input }) => {
      const { status, page = 1, limit = 50 } = input || {};

      // Build where clause
      const where: any = {};

      if (status && status !== 'all') {
        where.status = status;
      }

      const requests = await db.migrationRequest.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: (page - 1) * limit,
        include: {
          requester: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                }
              }
            }
          },
          gym: {
            select: {
              id: true,
              name: true,
            }
          }
        },
      });

      // Parse JSON data and add to each request
      const processedRequests = requests.map(request => {
        let parsedData = {};
        try {
          parsedData = JSON.parse(request.description || '{}');
        } catch {
          parsedData = { description: request.description };
        }

        return {
          ...request,
          parsedData,
          previousSoftwareName: (parsedData as any).previousSoftwareName,
          expectedMemberCount: (parsedData as any).expectedMemberCount,
          expectedPlanCount: (parsedData as any).expectedPlanCount,
          additionalNotes: (parsedData as any).additionalNotes,
          priority: (parsedData as any).priority || 'MEDIUM',
          uploadedFiles: (parsedData as any).files || [],
          dataDescription: (parsedData as any).description
        };
      });

      // Get total count for pagination
      const totalCount = await db.migrationRequest.count({ where });

      return {
        requests: processedRequests,
        totalCount,
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
      };
    }),
});
