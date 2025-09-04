/**
 * Upload utilities for optimizing image uploads with compression and validation
 */

export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxSizeMB?: number;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

/**
 * Compress an image file before upload to improve speed
 */
export async function compressImage(
  file: File,
  options: CompressOptions = {}
): Promise<File> {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 0.8,
    maxSizeMB = 2,
  } = options;

  // If file is already small enough, return as-is
  if (file.size <= maxSizeMB * 1024 * 1024) {
    return file;
  }

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      // Calculate new dimensions while maintaining aspect ratio
      let { width, height } = img;
      
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      
      if (height > maxHeight) {
        width = (width * maxHeight) / height;
        height = maxHeight;
      }

      canvas.width = width;
      canvas.height = height;

      // Draw and compress
      ctx?.drawImage(img, 0, 0, width, height);
      
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          } else {
            reject(new Error('Failed to compress image'));
          }
        },
        file.type,
        quality
      );
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Validate file before upload
 */
export function validateFile(
  file: File,
  options: {
    maxSize?: number;
    allowedTypes?: string[];
    maxFiles?: number;
    currentFileCount?: number;
  } = {}
): { valid: boolean; error?: string } {
  const {
    maxSize = 8 * 1024 * 1024, // 8MB default
    allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    maxFiles = 5,
    currentFileCount = 0,
  } = options;

  // Check file count
  if (currentFileCount >= maxFiles) {
    return { valid: false, error: `Maximum ${maxFiles} files allowed` };
  }

  // Check file size
  if (file.size > maxSize) {
    const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(1);
    return { valid: false, error: `File size must be less than ${maxSizeMB}MB` };
  }

  // Check file type
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type' };
  }

  return { valid: true };
}

/**
 * Batch process files with validation and compression
 */
export async function processFilesForUpload(
  files: File[],
  options: CompressOptions & {
    maxFiles?: number;
    currentFileCount?: number;
    allowedTypes?: string[];
    maxFileSize?: number;
  } = {}
): Promise<{
  processedFiles: File[];
  errors: string[];
}> {
  const {
    maxFiles = 5,
    currentFileCount = 0,
    allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    maxFileSize = 8 * 1024 * 1024,
    ...compressOptions
  } = options;

  const processedFiles: File[] = [];
  const errors: string[] = [];

  // Check total file count
  if (currentFileCount + files.length > maxFiles) {
    errors.push(`Maximum ${maxFiles} files allowed. You can upload ${maxFiles - currentFileCount} more files.`);
    return { processedFiles, errors };
  }

  for (const file of files) {
    try {
      // Validate file
      const validation = validateFile(file, {
        maxSize: maxFileSize,
        allowedTypes,
        maxFiles,
        currentFileCount: currentFileCount + processedFiles.length,
      });

      if (!validation.valid) {
        errors.push(`${file.name}: ${validation.error}`);
        continue;
      }

      // Compress if it's an image
      if (file.type.startsWith('image/')) {
        const compressedFile = await compressImage(file, compressOptions);
        processedFiles.push(compressedFile);
      } else {
        processedFiles.push(file);
      }
    } catch (error) {
      errors.push(`${file.name}: Failed to process - ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  return { processedFiles, errors };
}

/**
 * Create a retry mechanism for failed uploads
 */
export async function uploadWithRetry<T>(
  uploadFn: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await uploadFn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Upload failed');
      
      if (attempt === maxRetries) {
        break;
      }

      // Exponential backoff
      const delay = delayMs * Math.pow(2, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}

/**
 * Calculate upload speed and ETA
 */
export class UploadSpeedCalculator {
  private startTime: number = 0;
  private uploadedBytes: number = 0;
  private samples: Array<{ time: number; bytes: number }> = [];
  private readonly maxSamples = 10;

  start() {
    this.startTime = Date.now();
    this.uploadedBytes = 0;
    this.samples = [];
  }

  update(uploadedBytes: number) {
    const now = Date.now();
    this.uploadedBytes = uploadedBytes;
    
    this.samples.push({ time: now, bytes: uploadedBytes });
    
    // Keep only recent samples for accurate speed calculation
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }
  }

  getSpeed(): number {
    if (this.samples.length < 2) return 0;
    
    const latest = this.samples[this.samples.length - 1];
    const earliest = this.samples[0];
    
    if (!latest || !earliest) return 0;
    
    const timeDiff = (latest.time - earliest.time) / 1000; // seconds
    const bytesDiff = latest.bytes - earliest.bytes;
    
    return timeDiff > 0 ? bytesDiff / timeDiff : 0; // bytes per second
  }

  getETA(totalBytes: number): number {
    const speed = this.getSpeed();
    if (speed === 0) return 0;
    
    const remainingBytes = totalBytes - this.uploadedBytes;
    return remainingBytes / speed; // seconds
  }

  formatSpeed(bytesPerSecond: number): string {
    if (bytesPerSecond < 1024) return `${bytesPerSecond.toFixed(0)} B/s`;
    if (bytesPerSecond < 1024 * 1024) return `${(bytesPerSecond / 1024).toFixed(1)} KB/s`;
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
  }

  formatETA(seconds: number): string {
    if (seconds < 60) return `${seconds.toFixed(0)}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${(seconds % 60).toFixed(0)}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  }
}
