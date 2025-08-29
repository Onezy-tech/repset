"use client";

import { useState, useCallback } from "react";
import { useUploadThing } from "@/lib/uploadthing";
import { validateFilesForUpload, processUploadedFiles, type FileUploadResult } from "@/lib/support/fileUpload";

interface UseFileUploadOptions {
  maxFiles?: number;
  maxFileSize?: number;
  allowedTypes?: string[];
  onUploadComplete?: (result: FileUploadResult) => void;
  onUploadError?: (error: string) => void;
}

interface UseFileUploadReturn {
  uploadFiles: (files: File[]) => Promise<FileUploadResult>;
  isUploading: boolean;
  progress: number;
  error: string | null;
  reset: () => void;
}

export function useFileUpload(options: UseFileUploadOptions = {}): UseFileUploadReturn {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const { startUpload } = useUploadThing("supportAttachments", {
    onClientUploadComplete: (res) => {
      const result = processUploadedFiles(res);
      options.onUploadComplete?.(result);
      setIsUploading(false);
      setProgress(100);
    },
    onUploadError: (error) => {
      const errorMessage = error.message || "Upload failed";
      setError(errorMessage);
      options.onUploadError?.(errorMessage);
      setIsUploading(false);
      setProgress(0);
    },
    onUploadProgress: (progress) => {
      setProgress(progress);
    },
  });

  const uploadFiles = useCallback(async (files: File[]): Promise<FileUploadResult> => {
    setError(null);
    setProgress(0);

    // Validate files before upload
    const validation = validateFilesForUpload(files, {
      maxFiles: options.maxFiles,
      maxFileSize: options.maxFileSize,
      allowedTypes: options.allowedTypes,
    });

    if (!validation.isValid) {
      const errorMessage = validation.errors.join(", ");
      setError(errorMessage);
      return {
        success: false,
        errors: validation.errors,
      };
    }

    try {
      setIsUploading(true);
      
      // Start the upload
      const uploadResult = await startUpload(files);
      
      if (!uploadResult) {
        throw new Error("Upload failed - no result returned");
      }

      const result = processUploadedFiles(uploadResult);
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      setError(errorMessage);
      setIsUploading(false);
      setProgress(0);
      
      return {
        success: false,
        errors: [errorMessage],
      };
    }
  }, [startUpload, options.maxFiles, options.maxFileSize, options.allowedTypes]);

  const reset = useCallback(() => {
    setIsUploading(false);
    setProgress(0);
    setError(null);
  }, []);

  return {
    uploadFiles,
    isUploading,
    progress,
    error,
    reset,
  };
}

// Hook for handling multiple file uploads with queue management
export function useFileUploadQueue(options: UseFileUploadOptions = {}) {
  const [queue, setQueue] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<FileUploadResult["files"]>([]);
  const [failedFiles, setFailedFiles] = useState<{ file: File; error: string }[]>([]);

  const { uploadFiles, isUploading, progress, error, reset } = useFileUpload({
    ...options,
    onUploadComplete: (result) => {
      if (result.success && result.files) {
        setUploadedFiles(prev => [...prev, ...result.files!]);
      }
      options.onUploadComplete?.(result);
    },
    onUploadError: (error) => {
      // Move current files to failed queue
      setFailedFiles(prev => [
        ...prev,
        ...queue.map(file => ({ file, error }))
      ]);
      options.onUploadError?.(error);
    },
  });

  const addToQueue = useCallback((files: File[]) => {
    setQueue(prev => [...prev, ...files]);
  }, []);

  const removeFromQueue = useCallback((index: number) => {
    setQueue(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearQueue = useCallback(() => {
    setQueue([]);
  }, []);

  const processQueue = useCallback(async () => {
    if (queue.length === 0) return;

    const result = await uploadFiles(queue);
    
    if (result.success) {
      setQueue([]);
    }
    
    return result;
  }, [queue, uploadFiles]);

  const removeUploadedFile = useCallback((index: number) => {
    setUploadedFiles(prev => prev?.filter((_, i) => i !== index));
  }, []);

  const retryFailedFile = useCallback(async (index: number) => {
    const failedFile = failedFiles[index];
    if (!failedFile) return;

    setFailedFiles(prev => prev.filter((_, i) => i !== index));
    const result = await uploadFiles([failedFile.file]);
    
    if (!result.success) {
      setFailedFiles(prev => [...prev, failedFile]);
    }
    
    return result;
  }, [failedFiles, uploadFiles]);

  const clearAll = useCallback(() => {
    setQueue([]);
    setUploadedFiles([]);
    setFailedFiles([]);
    reset();
  }, [reset]);

  return {
    // Queue management
    queue,
    addToQueue,
    removeFromQueue,
    clearQueue,
    processQueue,
    
    // Upload results
    uploadedFiles,
    failedFiles,
    removeUploadedFile,
    retryFailedFile,
    
    // Upload state
    isUploading,
    progress,
    error,
    
    // Actions
    clearAll,
    reset,
  };
}