import { validateSupportFiles } from "./utils";

export interface FileUploadResult {
  success: boolean;
  files?: {
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }[];
  errors?: string[];
}

export interface FileUploadOptions {
  maxFiles?: number;
  maxFileSize?: number;
  allowedTypes?: string[];
}

/**
 * Process uploaded files for support tickets
 */
export function processUploadedFiles(
  uploadResults: Array<{
    url: string;
    name: string;
    size: number;
    type: string;
  }>
): FileUploadResult {
  try {
    const files = uploadResults.map(result => ({
      fileName: result.name,
      fileUrl: result.url,
      fileSize: result.size,
      mimeType: result.type,
    }));

    return {
      success: true,
      files,
    };
  } catch (error) {
    console.error("Error processing uploaded files:", error);
    return {
      success: false,
      errors: ["Failed to process uploaded files"],
    };
  }
}

/**
 * Validate files before upload
 */
export function validateFilesForUpload(
  files: File[],
  options: FileUploadOptions = {}
): { isValid: boolean; errors: string[] } {
  const {
    maxFiles = 5,
    maxFileSize = 4 * 1024 * 1024, // 4MB
    allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "application/pdf",
      "text/plain",
    ],
  } = options;

  const errors: string[] = [];

  // Check file count
  if (files.length > maxFiles) {
    errors.push(`Maximum ${maxFiles} files allowed`);
  }

  // Validate each file
  files.forEach((file, index) => {
    // Check file size
    if (file.size > maxFileSize) {
      errors.push(
        `File ${index + 1} (${file.name}): Size exceeds ${Math.round(maxFileSize / 1024 / 1024)}MB limit`
      );
    }

    // Check file type
    if (!allowedTypes.includes(file.type)) {
      errors.push(
        `File ${index + 1} (${file.name}): File type not supported. Allowed: JPEG, PNG, GIF, PDF, TXT`
      );
    }

    // Check file name length
    if (file.name.length > 255) {
      errors.push(
        `File ${index + 1}: File name too long (max 255 characters)`
      );
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Get file type icon name for display
 */
export function getFileTypeIcon(mimeType: string): string {
  if (mimeType.startsWith("image/")) {
    return "image";
  } else if (mimeType === "application/pdf") {
    return "file-text";
  } else if (mimeType.startsWith("text/")) {
    return "file-text";
  } else {
    return "file";
  }
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

/**
 * Check if file is an image
 */
export function isImageFile(mimeType: string): boolean {
  return mimeType.startsWith("image/");
}

/**
 * Generate thumbnail URL for images (if supported by your storage service)
 */
export function getThumbnailUrl(fileUrl: string, mimeType: string): string {
  if (!isImageFile(mimeType)) {
    return fileUrl;
  }

  // For UploadThing, you can append transformation parameters
  // This is a basic example - adjust based on your storage service
  try {
    const url = new URL(fileUrl);
    url.searchParams.set("w", "200");
    url.searchParams.set("h", "200");
    url.searchParams.set("fit", "crop");
    return url.toString();
  } catch {
    return fileUrl;
  }
}

/**
 * Sanitize file name for safe storage
 */
export function sanitizeFileName(fileName: string): string {
  // Remove or replace unsafe characters
  return fileName
    .replace(/[^a-zA-Z0-9.-]/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_+|_+$/g, "")
    .substring(0, 255);
}

/**
 * Extract file extension from file name
 */
export function getFileExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf(".");
  return lastDot !== -1 ? fileName.substring(lastDot + 1).toLowerCase() : "";
}

/**
 * Check if file extension matches MIME type
 */
export function validateFileExtension(fileName: string, mimeType: string): boolean {
  const extension = getFileExtension(fileName);
  
  const mimeToExtension: Record<string, string[]> = {
    "image/jpeg": ["jpg", "jpeg"],
    "image/png": ["png"],
    "image/gif": ["gif"],
    "application/pdf": ["pdf"],
    "text/plain": ["txt"],
  };

  const validExtensions = mimeToExtension[mimeType];
  return validExtensions ? validExtensions.includes(extension) : false;
}

/**
 * Create a secure download URL with expiration (if supported)
 */
export function createSecureDownloadUrl(
  fileUrl: string,
  fileName: string,
  expirationMinutes: number = 60
): string {
  // This is a basic implementation
  // In production, you might want to create signed URLs or use your storage service's secure URL generation
  try {
    const url = new URL(fileUrl);
    url.searchParams.set("download", "true");
    url.searchParams.set("filename", fileName);
    // Add expiration timestamp if your service supports it
    const expiration = new Date(Date.now() + expirationMinutes * 60 * 1000);
    url.searchParams.set("expires", expiration.getTime().toString());
    return url.toString();
  } catch {
    return fileUrl;
  }
}