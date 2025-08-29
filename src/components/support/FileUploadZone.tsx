"use client";

import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Upload, 
  X, 
  File, 
  Image as ImageIcon, 
  FileText,
  AlertCircle,
  CheckCircle,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFileUpload } from "@/hooks/useFileUpload";
import { formatFileSize, getFileTypeIcon, isImageFile } from "@/lib/support/fileUpload";

interface FileUploadZoneProps {
  onFilesUploaded: (files: Array<{
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }>) => void;
  maxFiles?: number;
  maxFileSize?: number;
  allowedTypes?: string[];
  disabled?: boolean;
  className?: string;
}

export function FileUploadZone({
  onFilesUploaded,
  maxFiles = 5,
  maxFileSize = 4 * 1024 * 1024, // 4MB
  allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "application/pdf",
    "text/plain",
  ],
  disabled = false,
  className,
}: FileUploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { uploadFiles, isUploading, progress, error, reset } = useFileUpload({
    maxFiles,
    maxFileSize,
    allowedTypes,
    onUploadComplete: (result) => {
      if (result.success && result.files) {
        onFilesUploaded(result.files);
        setSelectedFiles([]);
        reset();
      }
    },
  });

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
    
    if (disabled) return;
    
    const files = Array.from(e.dataTransfer.files);
    setSelectedFiles(files);
  }, [disabled]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    
    const files = e.target.files ? Array.from(e.target.files) : [];
    setSelectedFiles(files);
  }, [disabled]);

  const handleUpload = useCallback(async () => {
    if (selectedFiles.length === 0) return;
    await uploadFiles(selectedFiles);
  }, [selectedFiles, uploadFiles]);

  const removeFile = useCallback((index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearAll = useCallback(() => {
    setSelectedFiles([]);
    reset();
  }, [reset]);

  const getFileIcon = (file: File) => {
    if (isImageFile(file.type)) {
      return <ImageIcon className="h-4 w-4" />;
    } else if (file.type === "application/pdf") {
      return <FileText className="h-4 w-4" />;
    } else {
      return <File className="h-4 w-4" />;
    }
  };

  const allowedTypesText = allowedTypes
    .map(type => {
      switch (type) {
        case "image/jpeg": return "JPEG";
        case "image/png": return "PNG";
        case "image/gif": return "GIF";
        case "application/pdf": return "PDF";
        case "text/plain": return "TXT";
        default: return type.split("/")[1]?.toUpperCase() || type;
      }
    })
    .join(", ");

  return (
    <div className={cn("space-y-4", className)}>
      {/* Drop Zone */}
      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center transition-colors",
          dragActive && "border-blue-400 bg-blue-50",
          !dragActive && "border-gray-300 hover:border-gray-400",
          disabled && "opacity-50 cursor-not-allowed",
          !disabled && "cursor-pointer"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
      >
        <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
        <p className="text-sm text-gray-600 mb-1">
          {dragActive ? "Drop files here" : "Click to upload or drag and drop"}
        </p>
        <p className="text-xs text-gray-500">
          {allowedTypesText} • Max {formatFileSize(maxFileSize)} per file • Up to {maxFiles} files
        </p>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={allowedTypes.join(",")}
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled}
      />

      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Selected Files */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Selected Files ({selectedFiles.length})</h4>
            <Button
              size="sm"
              variant="outline"
              onClick={clearAll}
              disabled={isUploading}
            >
              Clear All
            </Button>
          </div>
          
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {selectedFiles.map((file, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-2 bg-gray-50 rounded border"
              >
                {getFileIcon(file)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{file.name}</p>
                  <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                </div>
                {!isUploading && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeFile(index)}
                    className="h-6 w-6 p-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          {/* Upload Progress */}
          {isUploading && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Uploading files... {Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}

          {/* Upload Button */}
          {!isUploading && (
            <Button
              onClick={handleUpload}
              disabled={selectedFiles.length === 0 || disabled}
              className="w-full"
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// Compact version for inline use
export function CompactFileUpload({
  onFilesUploaded,
  maxFiles = 3,
  disabled = false,
  className,
}: Pick<FileUploadZoneProps, "onFilesUploaded" | "maxFiles" | "disabled" | "className">) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { uploadFiles, isUploading, error } = useFileUpload({
    maxFiles,
    onUploadComplete: (result) => {
      if (result.success && result.files) {
        onFilesUploaded(result.files);
      }
    },
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      await uploadFiles(files);
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        size="sm"
        variant="outline"
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled || isUploading}
      >
        {isUploading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Upload className="h-3 w-3" />
        )}
      </Button>
      
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.pdf,.txt"
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled}
      />
      
      {error && (
        <span className="text-xs text-red-600">{error}</span>
      )}
    </div>
  );
}