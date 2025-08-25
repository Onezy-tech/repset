import {
  generateUploadButton,
  generateUploadDropzone,
} from "@uploadthing/react";
import { generateReactHelpers } from "@uploadthing/react";

import type { OurFileRouter } from "@/app/api/uploadthing/core";

export const UploadButton = generateUploadButton<OurFileRouter>();
export const UploadDropzone = generateUploadDropzone<OurFileRouter>();

export const { useUploadThing, uploadFiles } = generateReactHelpers<OurFileRouter>();

// Enhanced upload hook with optimizations
export function useOptimizedUploadThing(
  endpoint: keyof OurFileRouter,
  opts?: {
    onClientUploadComplete?: (files: any[]) => void;
    onUploadError?: (error: Error) => void;
    onUploadBegin?: (name: string) => void;
    onUploadProgress?: (progress: number) => void;
  }
) {
  return useUploadThing(endpoint, {
    ...opts,
    // Add headers for better performance
    headers: {
      'X-Upload-Source': 'repset-app',
      'X-Upload-Timestamp': Date.now().toString(),
    },
  });
}
