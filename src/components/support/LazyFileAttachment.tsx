"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  Eye, 
  FileText, 
  Image, 
  Paperclip, 
  Loader2,
  AlertCircle 
} from "lucide-react";
import { toast } from "sonner";

interface MessageAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
}

interface LazyFileAttachmentProps {
  attachment: MessageAttachment;
  canDownload?: boolean;
  preloadOnHover?: boolean;
  showPreview?: boolean;
}

// Cache for loaded file URLs to avoid re-downloading
const fileUrlCache = new Map<string, string>();
const preloadCache = new Set<string>();

// Utility functions
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIcon = (mimeType: string) => {
  if (mimeType.startsWith('image/')) return <Image className="w-5 h-5 text-blue-500" />;
  if (mimeType.includes('pdf')) return <FileText className="w-5 h-5 text-red-500" />;
  if (mimeType.includes('word')) return <FileText className="w-5 h-5 text-blue-600" />;
  return <Paperclip className="w-5 h-5 text-gray-500" />;
};

const isImageType = (mimeType: string): boolean => {
  return mimeType.startsWith('image/');
};

export const LazyFileAttachment: React.FC<LazyFileAttachmentProps> = ({
  attachment,
  canDownload = true,
  preloadOnHover = true,
  showPreview = true
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isPreloading, setIsPreloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const preloadTimeoutRef = useRef<NodeJS.Timeout>();
  const abortControllerRef = useRef<AbortController>();

  // Check if file is already cached
  const isCached = fileUrlCache.has(attachment.id);
  const isPreloaded = preloadCache.has(attachment.id);

  // Preload file on hover (for better UX)
  const handleMouseEnter = useCallback(() => {
    if (!preloadOnHover || isPreloaded || isLoading) return;

    preloadTimeoutRef.current = setTimeout(async () => {
      setIsPreloading(true);
      try {
        // Create abort controller for this request
        abortControllerRef.current = new AbortController();
        
        const response = await fetch(attachment.fileUrl, {
          signal: abortControllerRef.current.signal,
          headers: {
            'Cache-Control': 'max-age=3600' // Cache for 1 hour
          }
        });

        if (!response.ok) {
          throw new Error(`Failed to preload file: ${response.statusText}`);
        }

        // For images, create object URL for preview
        if (isImageType(attachment.mimeType)) {
          const blob = await response.blob();
          const objectUrl = URL.createObjectURL(blob);
          fileUrlCache.set(attachment.id, objectUrl);
          setPreviewUrl(objectUrl);
        }

        preloadCache.add(attachment.id);
      } catch (error: any) {
        if (error.name !== 'AbortError') {
          console.warn('Failed to preload file:', error);
        }
      } finally {
        setIsPreloading(false);
      }
    }, 500); // 500ms delay before preloading
  }, [attachment, preloadOnHover, isPreloaded, isLoading]);

  const handleMouseLeave = useCallback(() => {
    if (preloadTimeoutRef.current) {
      clearTimeout(preloadTimeoutRef.current);
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsPreloading(false);
  }, []);

  // Download file with caching
  const downloadFile = useCallback(async () => {
    if (isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      let blob: Blob;
      
      // Check if file is already cached
      const cachedUrl = fileUrlCache.get(attachment.id);
      if (cachedUrl) {
        // Convert cached object URL back to blob
        const response = await fetch(cachedUrl);
        blob = await response.blob();
      } else {
        // Download file
        const response = await fetch(attachment.fileUrl, {
          headers: {
            'Cache-Control': 'max-age=3600'
          }
        });

        if (!response.ok) {
          throw new Error(`Download failed: ${response.statusText}`);
        }

        blob = await response.blob();
        
        // Cache the blob URL for future use
        const objectUrl = URL.createObjectURL(blob);
        fileUrlCache.set(attachment.id, objectUrl);
      }

      // Create download link
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = attachment.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up the download URL (but keep the cached one)
      URL.revokeObjectURL(downloadUrl);
      
      toast.success(`Downloaded ${attachment.fileName}`);
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to download file';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [attachment]);

  // Open image preview in new window
  const openImagePreview = useCallback(async () => {
    if (!isImageType(attachment.mimeType)) return;

    try {
      let imageUrl = previewUrl || fileUrlCache.get(attachment.id);
      
      if (!imageUrl) {
        setIsLoading(true);
        const response = await fetch(attachment.fileUrl);
        if (!response.ok) {
          throw new Error(`Failed to load image: ${response.statusText}`);
        }
        
        const blob = await response.blob();
        imageUrl = URL.createObjectURL(blob);
        fileUrlCache.set(attachment.id, imageUrl);
        setPreviewUrl(imageUrl);
      }

      const newWindow = window.open();
      if (newWindow) {
        newWindow.document.write(`
          <html>
            <head>
              <title>${attachment.fileName}</title>
              <style>
                body { 
                  margin: 0; 
                  display: flex; 
                  justify-content: center; 
                  align-items: center; 
                  min-height: 100vh; 
                  background: #000; 
                  font-family: system-ui, -apple-system, sans-serif;
                }
                img { 
                  max-width: 100%; 
                  max-height: 100vh; 
                  object-fit: contain; 
                  box-shadow: 0 4px 20px rgba(255,255,255,0.1);
                }
                .info {
                  position: fixed;
                  top: 20px;
                  left: 20px;
                  color: white;
                  background: rgba(0,0,0,0.7);
                  padding: 10px 15px;
                  border-radius: 8px;
                  font-size: 14px;
                }
              </style>
            </head>
            <body>
              <div class="info">
                ${attachment.fileName} (${formatFileSize(attachment.fileSize)})
              </div>
              <img src="${imageUrl}" alt="${attachment.fileName}" />
            </body>
          </html>
        `);
      }
    } catch (error: any) {
      toast.error(`Failed to preview image: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [attachment, previewUrl]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (preloadTimeoutRef.current) {
        clearTimeout(preloadTimeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return (
    <div 
      className="border rounded-lg p-3 bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-colors"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="flex items-center space-x-3">
        {/* File Icon */}
        <div className="flex-shrink-0 relative">
          {getFileIcon(attachment.mimeType)}
          {(isLoading || isPreloading) && (
            <div className="absolute -top-1 -right-1">
              <Loader2 className="w-3 h-3 animate-spin text-blue-500" />
            </div>
          )}
        </div>

        {/* File Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate" title={attachment.fileName}>
            {attachment.fileName}
          </p>
          <div className="flex items-center space-x-2 text-xs opacity-75">
            <span>{formatFileSize(attachment.fileSize)}</span>
            <span>•</span>
            <span>{attachment.mimeType}</span>
            {isCached && (
              <>
                <span>•</span>
                <Badge variant="secondary" className="text-xs px-1 py-0">
                  Cached
                </Badge>
              </>
            )}
          </div>
          {error && (
            <div className="flex items-center space-x-1 text-xs text-red-500 mt-1">
              <AlertCircle className="w-3 h-3" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        {canDownload && (
          <div className="flex space-x-2 flex-shrink-0">
            {/* Preview Button for Images */}
            {showPreview && isImageType(attachment.mimeType) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={openImagePreview}
                disabled={isLoading}
                className="h-8 w-8 p-0"
                title="Preview image"
              >
                <Eye className="w-4 h-4" />
              </Button>
            )}
            
            {/* Download Button */}
            <Button
              size="sm"
              variant="ghost"
              onClick={downloadFile}
              disabled={isLoading}
              className="h-8 w-8 p-0"
              title="Download file"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Image Preview Thumbnail (if cached and is image) */}
      {previewUrl && isImageType(attachment.mimeType) && showPreview && (
        <div className="mt-2">
          <img
            src={previewUrl}
            alt={attachment.fileName}
            className="max-w-full h-20 object-cover rounded border cursor-pointer hover:opacity-80 transition-opacity"
            onClick={openImagePreview}
            loading="lazy"
          />
        </div>
      )}
    </div>
  );
};

// Batch file attachment display with lazy loading
interface LazyFileAttachmentDisplayProps {
  attachments: MessageAttachment[];
  canDownload?: boolean;
  maxVisible?: number;
  showPreview?: boolean;
}

export const LazyFileAttachmentDisplay: React.FC<LazyFileAttachmentDisplayProps> = ({
  attachments,
  canDownload = true,
  maxVisible = 3,
  showPreview = true
}) => {
  const [showAll, setShowAll] = useState(false);
  
  const visibleAttachments = showAll ? attachments : attachments.slice(0, maxVisible);
  const hiddenCount = attachments.length - maxVisible;

  return (
    <div className="space-y-2">
      {visibleAttachments.map((attachment) => (
        <LazyFileAttachment
          key={attachment.id}
          attachment={attachment}
          canDownload={canDownload}
          showPreview={showPreview}
          preloadOnHover={true}
        />
      ))}
      
      {!showAll && hiddenCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAll(true)}
          className="w-full text-sm text-gray-600 hover:text-gray-800"
        >
          Show {hiddenCount} more file{hiddenCount > 1 ? 's' : ''}
        </Button>
      )}
      
      {showAll && attachments.length > maxVisible && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAll(false)}
          className="w-full text-sm text-gray-600 hover:text-gray-800"
        >
          Show less
        </Button>
      )}
    </div>
  );
};

// Cleanup utility for file URL cache
export const cleanupFileCache = () => {
  fileUrlCache.forEach((url) => {
    URL.revokeObjectURL(url);
  });
  fileUrlCache.clear();
  preloadCache.clear();
};

// Hook for managing file cache
export const useFileCache = () => {
  useEffect(() => {
    // Cleanup on unmount
    return () => {
      // Don't cleanup immediately, let the cache persist for the session
      // Only cleanup when the component is actually unmounting
    };
  }, []);

  return {
    cleanupCache: cleanupFileCache,
    getCacheSize: () => fileUrlCache.size,
    isCached: (fileId: string) => fileUrlCache.has(fileId)
  };
};