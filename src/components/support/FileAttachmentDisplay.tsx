"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  Eye, 
  FileText, 
  Image as ImageIcon, 
  Paperclip, 
  File,
  FileVideo,
  FileAudio,
  Archive,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import { type MessageAttachment } from "@/types/support";

export { type MessageAttachment };

interface FileAttachmentDisplayProps {
  attachments: MessageAttachment[];
  canDownload?: boolean;
  className?: string;
}

// File validation constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
  // Images
  'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  // Documents
  'application/pdf', 'text/plain', 'text/csv',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // Archives
  'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed',
  // Audio
  'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4',
  // Video
  'video/mp4', 'video/avi', 'video/quicktime', 'video/x-msvideo'
];

// Security validation for file types
const DANGEROUS_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js', '.jar', '.app', '.deb', '.pkg', '.dmg'
];

/**
 * Validates file security based on extension and mime type
 */
export const validateFileSecurity = (fileName: string, mimeType: string): { isValid: boolean; error?: string } => {
  // Check file extension
  const extension = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
  if (DANGEROUS_EXTENSIONS.includes(extension)) {
    return { isValid: false, error: `File type ${extension} is not allowed for security reasons` };
  }

  // Check mime type
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    return { isValid: false, error: `File type ${mimeType} is not supported` };
  }

  return { isValid: true };
};

/**
 * Validates file size
 */
export const validateFileSize = (fileSize: number): { isValid: boolean; error?: string } => {
  if (fileSize > MAX_FILE_SIZE) {
    return { 
      isValid: false, 
      error: `File size ${formatFileSize(fileSize)} exceeds maximum allowed size of ${formatFileSize(MAX_FILE_SIZE)}` 
    };
  }
  return { isValid: true };
};

/**
 * Formats file size in human readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Gets appropriate icon for file type
 */
const getFileIcon = (mimeType: string, fileName: string) => {
  const iconClass = "w-5 h-5";
  
  // Images
  if (mimeType.startsWith('image/')) {
    return <ImageIcon className={`${iconClass} text-blue-500`} />;
  }
  
  // Documents
  if (mimeType.includes('pdf')) {
    return <FileText className={`${iconClass} text-red-500`} />;
  }
  
  if (mimeType.includes('word') || mimeType.includes('document')) {
    return <FileText className={`${iconClass} text-blue-600`} />;
  }
  
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) {
    return <FileText className={`${iconClass} text-green-600`} />;
  }
  
  if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) {
    return <FileText className={`${iconClass} text-orange-600`} />;
  }
  
  // Archives
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('7z')) {
    return <Archive className={`${iconClass} text-purple-500`} />;
  }
  
  // Audio
  if (mimeType.startsWith('audio/')) {
    return <FileAudio className={`${iconClass} text-pink-500`} />;
  }
  
  // Video
  if (mimeType.startsWith('video/')) {
    return <FileVideo className={`${iconClass} text-indigo-500`} />;
  }
  
  // Text files
  if (mimeType.startsWith('text/')) {
    return <FileText className={`${iconClass} text-gray-600`} />;
  }
  
  // Default
  return <Paperclip className={`${iconClass} text-gray-500`} />;
};

/**
 * Gets file type badge color and text
 */
const getFileTypeBadge = (mimeType: string) => {
  if (mimeType.startsWith('image/')) return { color: 'bg-blue-100 text-blue-800', text: 'Image' };
  if (mimeType.includes('pdf')) return { color: 'bg-red-100 text-red-800', text: 'PDF' };
  if (mimeType.includes('word')) return { color: 'bg-blue-100 text-blue-800', text: 'Word' };
  if (mimeType.includes('excel')) return { color: 'bg-green-100 text-green-800', text: 'Excel' };
  if (mimeType.includes('powerpoint')) return { color: 'bg-orange-100 text-orange-800', text: 'PowerPoint' };
  if (mimeType.includes('zip') || mimeType.includes('rar')) return { color: 'bg-purple-100 text-purple-800', text: 'Archive' };
  if (mimeType.startsWith('audio/')) return { color: 'bg-pink-100 text-pink-800', text: 'Audio' };
  if (mimeType.startsWith('video/')) return { color: 'bg-indigo-100 text-indigo-800', text: 'Video' };
  if (mimeType.startsWith('text/')) return { color: 'bg-gray-100 text-gray-800', text: 'Text' };
  return { color: 'bg-gray-100 text-gray-800', text: 'File' };
};

/**
 * Enhanced FileAttachmentDisplay component with download, preview, and security validation
 */
export const FileAttachmentDisplay: React.FC<FileAttachmentDisplayProps> = ({ 
  attachments, 
  canDownload = true,
  className = ""
}) => {
  const [downloadingFiles, setDownloadingFiles] = useState<Set<string>>(new Set());
  const [previewingFiles, setPreviewingFiles] = useState<Set<string>>(new Set());

  /**
   * Handles secure file download with validation
   */
  const downloadFile = async (attachment: MessageAttachment) => {
    // Validate file security
    const securityValidation = validateFileSecurity(attachment.fileName, attachment.mimeType);
    if (!securityValidation.isValid) {
      toast.error(securityValidation.error);
      return;
    }

    // Validate file size
    const sizeValidation = validateFileSize(attachment.fileSize);
    if (!sizeValidation.isValid) {
      toast.error(sizeValidation.error);
      return;
    }

    setDownloadingFiles(prev => new Set(prev).add(attachment.id));
    
    try {
      const response = await fetch(attachment.fileUrl, {
        method: 'GET',
        headers: {
          'Accept': attachment.mimeType,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to download file: ${response.statusText}`);
      }

      const blob = await response.blob();
      
      // Verify the downloaded file matches expected type
      if (blob.type && blob.type !== attachment.mimeType) {
        console.warn(`File type mismatch: expected ${attachment.mimeType}, got ${blob.type}`);
      }

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = attachment.fileName;
      link.style.display = 'none';
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up the object URL
      setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 100);
      
      toast.success(`Downloaded ${attachment.fileName}`);
    } catch (error) {
      console.error('Download error:', error);
      toast.error(`Failed to download ${attachment.fileName}`);
    } finally {
      setDownloadingFiles(prev => {
        const newSet = new Set(prev);
        newSet.delete(attachment.id);
        return newSet;
      });
    }
  };

  /**
   * Opens image preview in new window with security checks
   */
  const openImagePreview = (attachment: MessageAttachment) => {
    if (!attachment.mimeType.startsWith('image/')) {
      toast.error('Preview is only available for image files');
      return;
    }

    setPreviewingFiles(prev => new Set(prev).add(attachment.id));

    try {
      const newWindow = window.open('', '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes');
      
      if (!newWindow) {
        toast.error('Please allow popups to preview images');
        return;
      }

      newWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${attachment.fileName}</title>
            <meta charset="utf-8">
            <style>
              body {
                margin: 0;
                padding: 20px;
                background: #000;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              }
              .header {
                color: white;
                text-align: center;
                margin-bottom: 20px;
              }
              .filename {
                font-size: 18px;
                margin-bottom: 5px;
              }
              .fileinfo {
                font-size: 14px;
                opacity: 0.7;
              }
              img {
                max-width: 90vw;
                max-height: 80vh;
                object-fit: contain;
                border-radius: 8px;
                box-shadow: 0 4px 20px rgba(255, 255, 255, 0.1);
              }
              .error {
                color: #ff6b6b;
                text-align: center;
                padding: 20px;
              }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="filename">${attachment.fileName}</div>
              <div class="fileinfo">${formatFileSize(attachment.fileSize)} • ${attachment.mimeType}</div>
            </div>
            <img 
              src="${attachment.fileUrl}" 
              alt="${attachment.fileName}"
              onload="document.title = '${attachment.fileName} - Image Preview'"
              onerror="document.body.innerHTML = '<div class=\\"error\\"><h2>Failed to load image</h2><p>The image could not be displayed.</p></div>'"
            />
          </body>
        </html>
      `);
      
      newWindow.document.close();
      toast.success('Image preview opened');
    } catch (error) {
      console.error('Preview error:', error);
      toast.error('Failed to open image preview');
    } finally {
      setPreviewingFiles(prev => {
        const newSet = new Set(prev);
        newSet.delete(attachment.id);
        return newSet;
      });
    }
  };

  /**
   * Opens file in new tab (for PDFs and other viewable files)
   */
  const openFileInNewTab = (attachment: MessageAttachment) => {
    try {
      window.open(attachment.fileUrl, '_blank', 'noopener,noreferrer');
      toast.success(`Opened ${attachment.fileName}`);
    } catch (error) {
      console.error('Open file error:', error);
      toast.error(`Failed to open ${attachment.fileName}`);
    }
  };

  if (!attachments || attachments.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {attachments.map((attachment) => {
        const fileTypeBadge = getFileTypeBadge(attachment.mimeType);
        const isImage = attachment.mimeType.startsWith('image/');
        const isPdf = attachment.mimeType.includes('pdf');
        const isDownloading = downloadingFiles.has(attachment.id);
        const isPreviewing = previewingFiles.has(attachment.id);
        
        return (
          <div 
            key={attachment.id} 
            className="border rounded-lg p-3 bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-colors"
          >
            <div className="flex items-center space-x-3">
              {/* File Icon */}
              <div className="flex-shrink-0">
                {getFileIcon(attachment.mimeType, attachment.fileName)}
              </div>
              
              {/* File Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <p className="text-sm font-medium truncate" title={attachment.fileName}>
                    {attachment.fileName}
                  </p>
                  <Badge 
                    variant="secondary" 
                    className={`text-xs ${fileTypeBadge.color}`}
                  >
                    {fileTypeBadge.text}
                  </Badge>
                </div>
                <p className="text-xs opacity-75">
                  {formatFileSize(attachment.fileSize)} • {attachment.mimeType}
                </p>
              </div>
              
              {/* Action Buttons */}
              {canDownload && (
                <div className="flex space-x-1">
                  {/* Preview Button for Images */}
                  {isImage && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openImagePreview(attachment)}
                      disabled={isPreviewing}
                      className="h-8 w-8 p-0 hover:bg-blue-100"
                      title="Preview image"
                    >
                      {isPreviewing ? (
                        <div className="w-4 h-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                  )}
                  
                  {/* Open in New Tab for PDFs */}
                  {isPdf && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openFileInNewTab(attachment)}
                      className="h-8 w-8 p-0 hover:bg-red-100"
                      title="Open PDF in new tab"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}
                  
                  {/* Download Button */}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => downloadFile(attachment)}
                    disabled={isDownloading}
                    className="h-8 w-8 p-0 hover:bg-green-100"
                    title="Download file"
                  >
                    {isDownloading ? (
                      <div className="w-4 h-4 animate-spin rounded-full border-2 border-green-500 border-t-transparent" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FileAttachmentDisplay;