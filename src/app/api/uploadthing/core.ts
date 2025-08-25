import { auth } from "@clerk/nextjs/server";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

const f = createUploadthing({
  /**
   * Enable upload optimizations:
   * - Better error handling
   * - Improved logging for performance monitoring
   */
  errorFormatter: (err) => {
    console.error("UploadThing error:", err);
    return {
      message: err.message,
      code: err.code,
      data: err.data,
    };
  },
});

// FileRouter for your app, can contain multiple FileRoutes
export const ourFileRouter = {
  // Image uploader for profile pictures - optimized for single image
  profileImage: f({ 
    image: { 
      maxFileSize: "4MB", 
      maxFileCount: 1,
    } 
  })
    .middleware(async () => {
      // This code runs on your server before upload
      try {
        const { userId } = await auth();

        // If you throw, the user will not be able to upload
        if (!userId) {
          console.error("Upload attempt without authentication");
          throw new UploadThingError("Unauthorized");
        }

        console.log("Profile image upload authorized for user:", userId);
        // Whatever is returned here is accessible in onUploadComplete as `metadata`
        return { userId, uploadTimestamp: Date.now() };
      } catch (error) {
        console.error("Error in profileImage middleware:", error);
        if (error instanceof UploadThingError) {
          throw error;
        }
        throw new UploadThingError("Authentication failed");
      }
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // This code RUNS ON YOUR SERVER after upload
      try {
        console.log("Upload complete for userId:", metadata.userId);
        console.log("file url", file.url);
        console.log("Upload time:", Date.now() - metadata.uploadTimestamp, "ms");

        // Validate required data
        if (!metadata.userId) {
          throw new Error("Missing userId in metadata");
        }
        if (!file.url) {
          throw new Error("Missing file URL");
        }

        // !!! Whatever is returned here is sent to the clientside `onClientUploadComplete` callback
        return { uploadedBy: metadata.userId, url: file.url };
      } catch (error) {
        console.error("Error in onUploadComplete callback:", error);
        throw new UploadThingError(`Upload callback failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }),

  // Gym image uploader - optimized for multiple images
  gymImage: f({ 
    image: { 
      maxFileSize: "8MB", 
      maxFileCount: 5,
    }
  })
    .middleware(async () => {
      try {
        const { userId } = await auth();
        if (!userId) {
          console.error("Gym image upload attempt without authentication");
          throw new UploadThingError("Unauthorized");
        }

        console.log("Gym image upload authorized for user:", userId);
        return { userId, uploadTimestamp: Date.now() };
      } catch (error) {
        console.error("Error in gymImage middleware:", error);
        if (error instanceof UploadThingError) {
          throw error;
        }
        throw new UploadThingError("Authentication failed");
      }
    })
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        console.log("Gym image upload complete for userId:", metadata.userId);
        console.log("file url", file.url);
        console.log("Upload time:", Date.now() - metadata.uploadTimestamp, "ms");

        // Validate required data
        if (!metadata.userId) {
          throw new Error("Missing userId in metadata");
        }
        if (!file.url) {
          throw new Error("Missing file URL");
        }

        return { uploadedBy: metadata.userId, url: file.url };
      } catch (error) {
        console.error("Error in gymImage onUploadComplete callback:", error);
        throw new UploadThingError(`Gym image upload callback failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }),

  // Document uploader for gym verification - optimized for mixed file types
  gymDocuments: f({ 
    "application/pdf": { 
      maxFileSize: "16MB", 
      maxFileCount: 3,
    },
    image: { 
      maxFileSize: "8MB", 
      maxFileCount: 3,
    }
  })
    .middleware(async () => {
      try {
        const { userId } = await auth();
        if (!userId) {
          console.error("Gym documents upload attempt without authentication");
          throw new UploadThingError("Unauthorized");
        }

        console.log("Gym documents upload authorized for user:", userId);
        return { userId, uploadTimestamp: Date.now() };
      } catch (error) {
        console.error("Error in gymDocuments middleware:", error);
        if (error instanceof UploadThingError) {
          throw error;
        }
        throw new UploadThingError("Authentication failed");
      }
    })
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        console.log("Document upload complete for userId:", metadata.userId);
        console.log("file url", file.url);
        console.log("Upload time:", Date.now() - metadata.uploadTimestamp, "ms");

        // Validate required data
        if (!metadata.userId) {
          throw new Error("Missing userId in metadata");
        }
        if (!file.url) {
          throw new Error("Missing file URL");
        }

        return { uploadedBy: metadata.userId, url: file.url };
      } catch (error) {
        console.error("Error in gymDocuments onUploadComplete callback:", error);
        throw new UploadThingError(`Document upload callback failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }),

  // General file uploader - optimized for mixed content
  fileUploader: f({ 
    image: { 
      maxFileSize: "4MB", 
      maxFileCount: 4,
    },
    "application/pdf": { 
      maxFileSize: "8MB", 
      maxFileCount: 2,
    }
  })
    .middleware(async () => {
      try {
        const { userId } = await auth();
        if (!userId) {
          console.error("File upload attempt without authentication");
          throw new UploadThingError("Unauthorized");
        }

        console.log("File upload authorized for user:", userId);
        return { userId, uploadTimestamp: Date.now() };
      } catch (error) {
        console.error("Error in fileUploader middleware:", error);
        if (error instanceof UploadThingError) {
          throw error;
        }
        throw new UploadThingError("Authentication failed");
      }
    })
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        console.log("File upload complete for userId:", metadata.userId);
        console.log("file url", file.url);
        console.log("Upload time:", Date.now() - metadata.uploadTimestamp, "ms");

        // Validate required data
        if (!metadata.userId) {
          throw new Error("Missing userId in metadata");
        }
        if (!file.url) {
          throw new Error("Missing file URL");
        }

        return { uploadedBy: metadata.userId, url: file.url };
      } catch (error) {
        console.error("Error in fileUploader onUploadComplete callback:", error);
        throw new UploadThingError(`File upload callback failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
