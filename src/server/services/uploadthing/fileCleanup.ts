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
    console.error('Error parsing URL:', error);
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
      console.warn('Could not extract file key from URL:', url);
      return false;
    }

    await utapi.deleteFiles([fileKey]);
    console.log('Successfully deleted file:', fileKey);
    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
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
    console.log('Successfully deleted files:', fileKeys);
    return { success: fileKeys.length, failed: urls.length - fileKeys.length };
  } catch (error) {
    console.error('Error deleting files:', error);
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
    console.log(`Cleanup completed: ${result.success} deleted, ${result.failed} failed`);
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
}