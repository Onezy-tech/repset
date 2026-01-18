import { auth } from "@clerk/nextjs/server";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { z } from "zod";

const f = createUploadthing();

export const ourFileRouter = {
  gymLogo: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .input(z.object({
      gymName: z.string().optional(),
      gymId: z.string().optional()
    }))
    .middleware(async ({ req, input }) => {
      // Get the authenticated user from Clerk
      const { userId } = await auth();

      // If no user is authenticated, allow upload for gym registration
      // In production, you might want to add additional validation
      if (!userId) {
        // For gym registration, we allow uploads without authentication
        // but you could add additional validation here
        return {
          userId: "anonymous",
          isRegistration: true,
          gymName: input?.gymName,
          gymId: input?.gymId
        };
      }

      return {
        userId,
        isRegistration: false,
        gymName: input?.gymName,
        gymId: input?.gymId
      };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Generate custom filename if gym info is available
      let customName = file.name;
      if (metadata.gymName && metadata.gymId) {
        const fileExtension = file.name.split('.').pop();
        const sanitizedGymName = metadata.gymName.replace(/[^a-zA-Z0-9]/g, '_');
        customName = `${sanitizedGymName}_${metadata.gymId}_logo.${fileExtension}`;
      }

      return {
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        name: customName,
        originalName: file.name,
        size: file.size
      };
    }),

  gymCoverImage: f({ image: { maxFileSize: "8MB", maxFileCount: 1 } })
    .input(z.object({
      gymName: z.string().optional(),
      gymId: z.string().optional()
    }))
    .middleware(async ({ req, input }) => {
      const { userId } = await auth();

      if (!userId) {
        return {
          userId: "anonymous",
          isRegistration: true,
          gymName: input?.gymName,
          gymId: input?.gymId
        };
      }

      return {
        userId,
        isRegistration: false,
        gymName: input?.gymName,
        gymId: input?.gymId
      };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Generate custom filename if gym info is available
      let customName = file.name;
      if (metadata.gymName && metadata.gymId) {
        const fileExtension = file.name.split('.').pop();
        const sanitizedGymName = metadata.gymName.replace(/[^a-zA-Z0-9]/g, '_');
        customName = `${sanitizedGymName}_${metadata.gymId}_cover.${fileExtension}`;
      }

      return {
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        name: customName,
        originalName: file.name,
        size: file.size
      };
    }),

  gymGallery: f({ image: { maxFileSize: "8MB", maxFileCount: 10 } })
    .input(z.object({
      gymName: z.string().optional(),
      gymId: z.string().optional()
    }))
    .middleware(async ({ req, input }) => {
      const { userId } = await auth();

      if (!userId) {
        return {
          userId: "anonymous",
          isRegistration: true,
          gymName: input?.gymName,
          gymId: input?.gymId
        };
      }

      return {
        userId,
        isRegistration: false,
        gymName: input?.gymName,
        gymId: input?.gymId
      };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Debug logging
      console.log('UploadThing gymGallery metadata:', metadata);
      console.log('UploadThing gymGallery file:', { name: file.name, size: file.size });

      // Generate custom filename if gym info is available
      let customName = file.name;
      if (metadata.gymName && metadata.gymId) {
        const fileExtension = file.name.split('.').pop();
        const sanitizedGymName = metadata.gymName.replace(/[^a-zA-Z0-9]/g, '_');
        // For gallery images, add a timestamp to make them unique
        const timestamp = Date.now();
        customName = `${sanitizedGymName}_${metadata.gymId}_gallery_${timestamp}.${fileExtension}`;
        console.log('Generated custom name:', customName);
      } else {
        console.log('Missing gymName or gymId:', { gymName: metadata.gymName, gymId: metadata.gymId });
      }

      return {
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        name: customName,
        originalName: file.name,
        size: file.size
      };
    }),

  // Additional endpoint for profile images (if needed)
  profileImage: f({ image: { maxFileSize: "2MB", maxFileCount: 1 } })
    .middleware(async ({ req }) => {
      const { userId } = await auth();

      if (!userId) {
        throw new UploadThingError("Unauthorized - Please sign in to upload profile images");
      }

      return { userId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return {
        uploadedBy: metadata.userId,
        url: file.ufsUrl
      };
    }),

  // Support ticket attachments endpoint
  supportAttachments: f({
    image: { maxFileSize: "4MB", maxFileCount: 5 },
    pdf: { maxFileSize: "4MB", maxFileCount: 3 },
    text: { maxFileSize: "1MB", maxFileCount: 2 }
  })
    .middleware(async ({ req }) => {
      const { userId } = await auth();

      if (!userId) {
        throw new UploadThingError("Unauthorized - Please sign in to upload support attachments");
      }

      return { userId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return {
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        name: file.name,
        size: file.size,
        type: file.type
      };
    }),

  // Migration files endpoint - supports various file types for data migration
  migrationFiles: f({
    image: { maxFileSize: "16MB", maxFileCount: 20 }, // Screenshots, photos of documents
    pdf: { maxFileSize: "32MB", maxFileCount: 10 }, // PDF documents and reports
    "text/csv": { maxFileSize: "32MB", maxFileCount: 5 }, // CSV data exports
    "application/vnd.ms-excel": { maxFileSize: "32MB", maxFileCount: 5 }, // Excel files (.xls)
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { maxFileSize: "32MB", maxFileCount: 5 }, // .xlsx files
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { maxFileSize: "16MB", maxFileCount: 5 }, // .docx files
    "application/msword": { maxFileSize: "16MB", maxFileCount: 5 }, // .doc files
    "application/json": { maxFileSize: "16MB", maxFileCount: 5 }, // JSON data exports
    "text/plain": { maxFileSize: "8MB", maxFileCount: 10 }, // Text files
    "application/zip": { maxFileSize: "128MB", maxFileCount: 2 }, // Compressed archives
    "application/x-zip-compressed": { maxFileSize: "128MB", maxFileCount: 2 } // Alternative zip MIME type
  })
    .input(z.object({
      migrationRequestId: z.string().optional(),
      gymId: z.string().optional()
    }).optional())
    .middleware(async ({ req, input }) => {
      const { userId } = await auth();

      if (!userId) {
        throw new UploadThingError("Unauthorized - Please sign in to upload migration files");
      }

      return {
        userId,
        migrationRequestId: input?.migrationRequestId,
        gymId: input?.gymId
      };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log('Migration file uploaded:', {
        userId: metadata.userId,
        migrationRequestId: metadata.migrationRequestId,
        gymId: metadata.gymId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type
      });

      return {
        uploadedBy: metadata.userId,
        url: file.url,
        name: file.name,
        size: file.size,
        type: file.type,
        migrationRequestId: metadata.migrationRequestId,
        gymId: metadata.gymId
      };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
