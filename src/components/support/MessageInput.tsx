"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { 
  Send, 
  Paperclip, 
  X, 
  Loader2, 
  Image as ImageIcon,
  FileText,
  File,
  Eye,
  Upload,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type MessageAttachment } from "@/types/support";
import { 
  validateFilesForUpload,
  formatFileSize,
  isImageFile,
  getFileTypeIcon
} from "@/lib/support/fileUpload";

interface FilePreview {
  file: File;
  id: string;
  preview?: string;
  status: 'pending' | 'uploading' | 'uploaded' | 'error';
  progress?: number;
  error?: string;
}

interface MessageInputProps {
  onSendMessage: (data: { content: string; attachments?: MessageAttachment[] }) => Promise<void>;
  onFileUpload?: (files: File[]) => Promise<MessageAttachment[]>;
  onTyping?: () => void;
  onStopTyping?: () => void;
  disabled?: boolean;
  placeholder?: string;
  selectedFiles?: File[];
  onFilesChange?: (files: File[]) => void;
  isUploading?: boolean;
  maxFiles?: number;
  maxFileSize?: number;
  allowedTypes?: string[];
  className?: string;
  showFilePreview?: boolean;
  allowDragDrop?: boolean;
}

// Generate unique ID for file preview
const generateFileId = () => `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const MessageInput: React.FC<MessageInputProps> = ({ 
  onSendMessage, 
  onFileUpload,
  onTyping,
  onStopTyping,
  disabled = false, 
  placeholder = "Type your message...",
  selectedFiles = [],
  onFilesChange,
  isUploading: externalIsUploading = false,
  maxFiles = 5,
  maxFileSize = 10 * 1024 * 1024, // 10MB
  allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf', 'text/plain', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ],
  className = "",
  showFilePreview = true,
  allowDragDrop = true
}) => {
  const [message, setMessage] = useState("");
  const [filePreviews, setFilePreviews] = useState<FilePreview[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const stopTypingTimeoutRef = useRef<NodeJS.Timeout>();

  // Sync external selected files with previews
  useEffect(() => {
    if (selectedFiles.length !== filePreviews.length) {
      const newPreviews = selectedFiles.map(file => ({
        file,
        id: generateFileId(),
        status: 'pending' as const
      }));
      setFilePreviews(newPreviews);
    }
  }, [selectedFiles, filePreviews.length]);

  // Validate files and show errors
  const validateFiles = useCallback((files: FileList): File[] => {
    const fileArray = Array.from(files);
    const validation = validateFilesForUpload(fileArray, {
      maxFiles,
      maxFileSize,
      allowedTypes
    });

    if (!validation.isValid) {
      validation.errors.forEach(error => {
        toast.error(error);
      });
      return [];
    }

    // Check if adding these files would exceed the limit
    const currentFileCount = filePreviews.length;
    const newFileCount = fileArray.length;
    const totalFiles = currentFileCount + newFileCount;

    if (totalFiles > maxFiles) {
      toast.error(`Maximum ${maxFiles} files allowed. You can add ${maxFiles - currentFileCount} more files.`);
      return fileArray.slice(0, maxFiles - currentFileCount);
    }

    return fileArray;
  }, [maxFiles, maxFileSize, allowedTypes, filePreviews.length]);

  // Create file preview with thumbnail for images
  const createFilePreview = useCallback(async (file: File): Promise<FilePreview> => {
    const filePreview: FilePreview = {
      file,
      id: generateFileId(),
      status: 'pending'
    };

    // Generate preview for images
    if (isImageFile(file.type) && showFilePreview) {
      try {
        const preview = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        filePreview.preview = preview;
      } catch (error) {
        console.warn('Failed to generate image preview:', error);
      }
    }

    return filePreview;
  }, [showFilePreview]);

  // Handle file selection
  const handleFileSelect = useCallback(async (files: FileList) => {
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    const validFiles = validateFiles(files);
    
    if (validFiles.length === 0) {
      setIsProcessing(false);
      return;
    }

    try {
      // Create previews for all valid files
      const newPreviews = await Promise.all(
        validFiles.map(file => createFilePreview(file))
      );

      setFilePreviews(prev => [...prev, ...newPreviews]);

      // Notify parent component
      const allFiles = [...filePreviews.map(p => p.file), ...validFiles];
      onFilesChange?.(allFiles);
      
      toast.success(`${validFiles.length} file${validFiles.length > 1 ? 's' : ''} selected`);
    } catch (error) {
      console.error('Error processing files:', error);
      toast.error('Failed to process selected files');
    } finally {
      setIsProcessing(false);
    }
  }, [validateFiles, createFilePreview, filePreviews, onFilesChange]);

  // Remove individual file
  const removeFile = useCallback((fileId: string) => {
    setFilePreviews(prev => {
      const updated = prev.filter(preview => preview.id !== fileId);
      const remainingFiles = updated.map(p => p.file);
      onFilesChange?.(remainingFiles);
      return updated;
    });
    toast.success('File removed');
  }, [onFilesChange]);

  // Handle drag and drop
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (disabled || isProcessing) return;
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files);
    }
  }, [disabled, isProcessing, handleFileSelect]);

  const uploadFiles = async (files: File[]): Promise<MessageAttachment[]> => {
    if (onFileUpload) {
      return await onFileUpload(files);
    }
    
    // Fallback mock file upload - in real implementation, upload to your file storage
    return files.map(file => ({
      id: `attachment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      fileName: file.name,
      fileUrl: URL.createObjectURL(file), // This would be the actual uploaded URL
      fileSize: file.size,
      mimeType: file.type,
      createdAt: new Date().toISOString(),
    }));
  };

  // Enhanced typing indicator handling
  const handleTypingIndicator = useCallback(() => {
    if (onTyping) {
      onTyping();
      
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Clear existing stop typing timeout
      if (stopTypingTimeoutRef.current) {
        clearTimeout(stopTypingTimeoutRef.current);
      }
      
      // Set new timeout to stop typing indicator after 3 seconds of inactivity
      stopTypingTimeoutRef.current = setTimeout(() => {
        if (onStopTyping) {
          onStopTyping();
        }
      }, 3000);
    }
  }, [onTyping, onStopTyping]);

  // Open image preview in new window
  const openImagePreview = useCallback((preview: string, fileName: string) => {
    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head>
            <title>${fileName}</title>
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
              }
              .info {
                position: absolute;
                top: 20px;
                left: 20px;
                color: white;
                background: rgba(0,0,0,0.7);
                padding: 10px;
                border-radius: 5px;
              }
            </style>
          </head>
          <body>
            <div class="info">${fileName}</div>
            <img src="${preview}" alt="${fileName}">
          </body>
        </html>
      `);
    }
  }, []);

  // Get file icon based on type
  const getFileIcon = useCallback((file: File) => {
    if (isImageFile(file.type)) {
      return <ImageIcon className="w-5 h-5 text-blue-500" />;
    } else if (file.type === 'application/pdf') {
      return <FileText className="w-5 h-5 text-red-500" />;
    } else if (file.type.includes('word')) {
      return <FileText className="w-5 h-5 text-blue-600" />;
    } else {
      return <File className="w-5 h-5 text-gray-500" />;
    }
  }, []);

  const handleSend = async () => {
    if (!message.trim() && filePreviews.length === 0) return;
    if (disabled || isUploading || isSending || externalIsUploading || isProcessing) return;
    
    try {
      setIsSending(true);
      
      let uploadedAttachments: MessageAttachment[] = [];
      
      if (filePreviews.length > 0) {
        setIsUploading(true);
        const files = filePreviews.map(p => p.file);
        uploadedAttachments = await uploadFiles(files);
        setIsUploading(false);
      }
      
      await onSendMessage({
        content: message.trim(),
        attachments: uploadedAttachments.length > 0 ? uploadedAttachments : undefined,
      });
      
      // Clear form after successful send
      setMessage("");
      setFilePreviews([]);
      onFilesChange?.([]);
      
      // Stop typing indicator
      if (onStopTyping) {
        onStopTyping();
      }
      
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
      
      toast.success("Message sent!");
    } catch (error) {
      console.error("Failed to send message:", error);
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
      setIsUploading(false);
    }
  };

  // Enhanced keyboard shortcuts
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      if (e.shiftKey) {
        // Shift+Enter: Add new line (default behavior)
        return;
      } else {
        // Enter: Send message
        e.preventDefault();
        handleSend();
      }
    }
    
    // Escape: Clear message
    if (e.key === "Escape") {
      setMessage("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  }, [handleSend]);

  // Enhanced auto-resize textarea with proper height limits
  const handleTextareaChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setMessage(newValue);
    
    // Auto-resize textarea with min/max height constraints
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      const scrollHeight = textarea.scrollHeight;
      const minHeight = 40; // Minimum height in pixels
      const maxHeight = 120; // Maximum height in pixels (about 5 lines)
      const newHeight = Math.max(minHeight, Math.min(scrollHeight, maxHeight));
      textarea.style.height = `${newHeight}px`;
    }
    
    // Send typing indicator if user is typing
    if (newValue.trim() && !disabled) {
      handleTypingIndicator();
    } else if (!newValue.trim() && onStopTyping) {
      // Stop typing indicator if message is empty
      onStopTyping();
    }
  }, [handleTypingIndicator, disabled, onStopTyping]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (stopTypingTimeoutRef.current) {
        clearTimeout(stopTypingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className={cn("border-t bg-white", className)}>
      {/* Drag and Drop Overlay */}
      {allowDragDrop && dragActive && (
        <div className="absolute inset-0 bg-blue-50 bg-opacity-90 border-2 border-dashed border-blue-500 rounded-lg flex items-center justify-center z-10">
          <div className="text-center">
            <Upload className="w-8 h-8 text-blue-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-blue-700">Drop files here to attach</p>
          </div>
        </div>
      )}

      <div 
        className="p-4 space-y-3"
        onDragEnter={allowDragDrop ? handleDrag : undefined}
        onDragLeave={allowDragDrop ? handleDrag : undefined}
        onDragOver={allowDragDrop ? handleDrag : undefined}
        onDrop={allowDragDrop ? handleDrop : undefined}
      >
        {/* Enhanced File Attachments Preview */}
        {filePreviews.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <h4 className="text-sm font-medium">
                  Attached Files ({filePreviews.length})
                </h4>
                <Badge variant="secondary" className="text-xs">
                  {formatFileSize(filePreviews.reduce((total, preview) => total + preview.file.size, 0))}
                </Badge>
              </div>
              {filePreviews.length > 1 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setFilePreviews([]);
                    onFilesChange?.([]);
                  }}
                  disabled={disabled || isProcessing}
                  className="text-red-600 border-red-200 hover:bg-red-50 h-6 text-xs px-2"
                >
                  Clear All
                </Button>
              )}
            </div>
            
            <div className="grid gap-2 max-h-40 overflow-y-auto">
              {filePreviews.map((preview) => (
                <div
                  key={preview.id}
                  className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg border transition-colors hover:bg-gray-100"
                >
                  {/* File Icon or Image Preview */}
                  <div className="flex-shrink-0">
                    {preview.preview ? (
                      <div className="relative">
                        <img
                          src={preview.preview}
                          alt={preview.file.name}
                          className="w-10 h-10 object-cover rounded border cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => openImagePreview(preview.preview!, preview.file.name)}
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          className="absolute -top-1 -right-1 w-4 h-4 p-0 bg-white border shadow-sm hover:bg-gray-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            openImagePreview(preview.preview!, preview.file.name);
                          }}
                        >
                          <Eye className="w-2 h-2" />
                        </Button>
                      </div>
                    ) : (
                      <div className="w-10 h-10 flex items-center justify-center bg-white rounded border">
                        {getFileIcon(preview.file)}
                      </div>
                    )}
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" title={preview.file.name}>
                      {preview.file.name}
                    </p>
                    <div className="flex items-center space-x-2 text-xs text-gray-500">
                      <span>{formatFileSize(preview.file.size)}</span>
                      <span>•</span>
                      <span>{preview.file.type.split('/')[1]?.toUpperCase() || 'FILE'}</span>
                    </div>
                    
                    {/* Status Badge */}
                    {preview.status === 'uploading' && (
                      <div className="mt-1">
                        <Badge variant="default" className="text-xs">
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          Uploading {preview.progress || 0}%
                        </Badge>
                        {preview.progress !== undefined && (
                          <Progress value={preview.progress} className="w-full h-1 mt-1" />
                        )}
                      </div>
                    )}
                    
                    {preview.status === 'error' && (
                      <div className="mt-1">
                        <Badge variant="destructive" className="text-xs">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          Error
                        </Badge>
                        {preview.error && (
                          <p className="text-xs text-red-600 mt-1">{preview.error}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Remove Button */}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeFile(preview.id)}
                    disabled={disabled || isProcessing}
                    className="h-6 w-6 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50"
                    title="Remove file"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Message Input Area */}
        <div className="flex space-x-2">
          <div className="flex-1 relative">
            <Textarea
              ref={textareaRef}
              placeholder={placeholder}
              value={message}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              className="min-h-[40px] max-h-[120px] resize-none pr-12"
              disabled={disabled || isUploading || isProcessing}
            />
            
            {/* Character count for long messages */}
            {message.length > 500 && (
              <div className="absolute bottom-2 right-2 text-xs text-gray-400">
                {message.length}/2000
              </div>
            )}
          </div>
          
          <div className="flex flex-col space-y-2">
            {/* File Upload Button */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || isUploading || isProcessing || filePreviews.length >= maxFiles}
              className="h-10 w-10 p-0"
              title={filePreviews.length >= maxFiles ? `Maximum ${maxFiles} files allowed` : "Attach files"}
            >
              {isProcessing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Paperclip className="w-4 h-4" />
              )}
            </Button>
            
            {/* Send Button */}
            <Button
              onClick={handleSend}
              disabled={
                disabled || 
                isUploading || 
                isSending || 
                externalIsUploading || 
                isProcessing ||
                (!message.trim() && filePreviews.length === 0)
              }
              className="h-10 w-10 p-0"
              title="Send message (Enter)"
            >
              {(isUploading || isSending || externalIsUploading) ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
        
        {/* Keyboard Shortcuts Help */}
        {message.length > 0 && (
          <div className="text-xs text-gray-500 flex items-center space-x-4">
            <span>Press Enter to send</span>
            <span>•</span>
            <span>Shift+Enter for new line</span>
            <span>•</span>
            <span>Esc to clear</span>
          </div>
        )}
      </div>
      
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
        accept={allowedTypes.join(',')}
        disabled={disabled || isProcessing}
      />
    </div>
  );
};