import { UTApi } from "uploadthing/server";

// Initialize UploadThing API
const utapi = new UTApi();

/**
 * Extract file key from UploadThing URL
 * UploadThing URLs typically follow the pattern: https://utfs.io/f/{fileKey}
 */
function extractFileKeyFromUrl(url: string): string | null {
  try {
    const urlObj = new URL(url);
    // Check if it's an UploadThing URL
    if (urlObj.hostname === 'utfs.io' && urlObj.pathname.startsWith('/f/')) {
      return urlObj.pathname.substring(3); // Remove '/f/' prefix
    }
    return null;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error parsing URL:', error);
    return null;
  }
}

/**
 * Delete a file from UploadThing by URL
 */
export async function deleteFileByUrl(url: string): Promise<boolean> {
  try {
    const fileKey = extractFileKeyFromUrl(url);
    if (!fileKey) {
      return false;
    }

    await utapi.deleteFiles([fileKey]);
    return true;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error deleting file:', error);
    return false;
  }
}

/**
 * Delete multiple files from UploadThing by URLs
 */
export async function deleteFilesByUrls(urls: string[]): Promise<{ success: number; failed: number }> {
  const fileKeys = urls
    .map(extractFileKeyFromUrl)
    .filter((key): key is string => key !== null);

  if (fileKeys.length === 0) {
    return { success: 0, failed: urls.length };
  }

  try {
    await utapi.deleteFiles(fileKeys);
    return { success: fileKeys.length, failed: urls.length - fileKeys.length };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error deleting files:', error);
    return { success: 0, failed: urls.length };
  }
}

/**
 * Clean up old gym images when new ones are uploaded
 */
export async function cleanupOldGymImages(oldUrls: string[]): Promise<void> {
  if (oldUrls.length === 0) return;

  try {
    const result = await deleteFilesByUrls(oldUrls);
    } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during cleanup:', error);
  }
}
