import { auth } from "@clerk/nextjs/server";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
 
const f = createUploadthing();
 
export const ourFileRouter = {
  gymLogo: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async ({ req }) => {
      // Get the authenticated user from Clerk
      const { userId } = await auth();
      
      // If no user is authenticated, allow upload for gym registration
      // In production, you might want to add additional validation
      if (!userId) {
        // For gym registration, we allow uploads without authentication
        // but you could add additional validation here
        return { userId: "anonymous", isRegistration: true };
      }
      
      return { userId, isRegistration: false };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Gym logo upload complete for userId:", metadata.userId);
      console.log("File URL:", file.ufsUrl);
      console.log("File name:", file.name);
      console.log("File size:", file.size);
 
      return { 
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        name: file.name,
        size: file.size
      };
    }),
    
  gymCoverImage: f({ image: { maxFileSize: "8MB", maxFileCount: 1 } })
    .middleware(async ({ req }) => {
      const { userId } = await auth();
      
      if (!userId) {
        return { userId: "anonymous", isRegistration: true };
      }
      
      return { userId, isRegistration: false };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Cover image upload complete for userId:", metadata.userId);
      console.log("File URL:", file.ufsUrl);
      
      return { 
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        name: file.name,
        size: file.size
      };
    }),
    
  gymGallery: f({ image: { maxFileSize: "8MB", maxFileCount: 10 } })
    .middleware(async ({ req }) => {
      const { userId } = await auth();
      
      if (!userId) {
        return { userId: "anonymous", isRegistration: true };
      }
      
      return { userId, isRegistration: false };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Gallery upload complete for userId:", metadata.userId);
      console.log("File URL:", file.ufsUrl);
      
      return { 
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        name: file.name,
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
      console.log("Profile image upload complete for userId:", metadata.userId);
      console.log("File URL:", file.ufsUrl);
      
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
      console.log("Support attachment upload complete for userId:", metadata.userId);
      console.log("File URL:", file.ufsUrl);
      console.log("File name:", file.name);
      console.log("File size:", file.size);
      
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
    "application/vnd.ms-excel": { maxFileSize: "32MB", maxFileCount: 5 }, // Excel files
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { maxFileSize: "32MB", maxFileCount: 5 }, // .xlsx files
    "application/json": { maxFileSize: "16MB", maxFileCount: 5 }, // JSON data exports
    "text/plain": { maxFileSize: "8MB", maxFileCount: 10 }, // Text files
    "application/zip": { maxFileSize: "128MB", maxFileCount: 2 } // Compressed archives
  })
    .middleware(async ({ req }) => {
      const { userId } = await auth();
      
      if (!userId) {
        throw new UploadThingError("Unauthorized - Please sign in to upload migration files");
      }
      
      return { userId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Migration file upload complete for userId:", metadata.userId);
      console.log("File URL:", file.ufsUrl);
      console.log("File name:", file.name);
      console.log("File size:", file.size);
      console.log("File type:", file.type);
      
      return { 
        uploadedBy: metadata.userId,
        url: file.ufsUrl,
        name: file.name,
        size: file.size,
        type: file.type
      };
    }),
} satisfies FileRouter;
 
export type OurFileRouter = typeof ourFileRouter;