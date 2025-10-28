"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { UploadSpeedCalculator, processFilesForUpload, uploadWithRetry } from "@/lib/upload-utils";
import { UploadButton, UploadDropzone, useUploadThing } from "@/lib/uploadthing";
import { Upload, X, Zap } from "lucide-react";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

interface FileUploadProps {
  endpoint: "profileImage" | "gymLogo" | "gymCoverImage" | "gymGallery";
  onUploadComplete?: (files: { url: string; uploadedBy: string }[]) => void;
  onUploadError?: (error: Error) => void;
  maxFiles?: number;
  disabled?: boolean;
  className?: string;
  variant?: "button" | "dropzone" | "custom";
  multiple?: boolean;
  gymName?: string;
  gymId?: string;
}

interface UploadedFile {
  url: string;
  name: string;
  size: number;
  type: string;
}

export function FileUpload({
  endpoint,
  onUploadComplete,
  onUploadError,
  maxFiles = 1,
  disabled = false,
  className = "",
  variant = "dropzone",
  multiple = false,
  gymName,
  gymId,
}: FileUploadProps) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState<string>("");
  const [uploadETA, setUploadETA] = useState<string>("");
  const speedCalculator = useRef(new UploadSpeedCalculator());

  const { startUpload, isUploading: uploading } = useUploadThing(endpoint, {
    onBeforeUploadBegin: (files) => {
      // Rename files before upload for gym endpoints
      if ((endpoint === "gymGallery" || endpoint === "gymLogo" || endpoint === "gymCoverImage") && gymName && gymId) {
        return files.map((file) => {
          const fileExtension = file.name.split('.').pop();
          const sanitizedGymName = gymName.replace(/[^a-zA-Z0-9]/g, '_');
          let newName: string;

          if (endpoint === "gymLogo") {
            newName = `${sanitizedGymName}_${gymId}_logo.${fileExtension}`;
          } else if (endpoint === "gymCoverImage") {
            newName = `${sanitizedGymName}_${gymId}_cover.${fileExtension}`;
          } else {
            const timestamp = Date.now();
            newName = `${sanitizedGymName}_${gymId}_gallery_${timestamp}.${fileExtension}`;
          }

          console.log('Renaming file:', file.name, '->', newName);
          return new File([file], newName, { type: file.type });
        });
      }
      return files;
    },
    onClientUploadComplete: (res) => {
      const files = res?.map((file) => ({
        url: file.ufsUrl,
        uploadedBy: file.serverData?.uploadedBy || "",
      })) || [];

      onUploadComplete?.(files);

      setUploadedFiles((prev) => [
        ...prev,
        ...res.map((file) => ({
          url: file.ufsUrl,
          name: file.name,
          size: file.size,
          type: file.type,
        })),
      ]);

      setIsUploading(false);
      setUploadProgress(0);
      setUploadSpeed("");
      setUploadETA("");
      toast.success("Upload completed successfully!");
    },
    onUploadError: (error) => {
      process.env.NODE_ENV === "development" && console.error("Upload error:", error);
      onUploadError?.(error);
      setIsUploading(false);
      setUploadProgress(0);
      setUploadSpeed("");
      setUploadETA("");
      toast.error(`Upload failed: ${error.message}`);
    },
    onUploadBegin: () => {
      setIsUploading(true);
      setUploadProgress(0);
      speedCalculator.current.start();
    },
    onUploadProgress: (progress) => {
      setUploadProgress(progress);

      // Update speed calculation for custom variant
      if (variant === "custom") {
        const estimatedTotalBytes = maxFiles * 2 * 1024 * 1024; // Estimate
        const uploadedBytes = (progress / 100) * estimatedTotalBytes;
        speedCalculator.current.update(uploadedBytes);

        const speed = speedCalculator.current.getSpeed();
        const eta = speedCalculator.current.getETA(estimatedTotalBytes);

        setUploadSpeed(speedCalculator.current.formatSpeed(speed));
        setUploadETA(speedCalculator.current.formatETA(eta));
      }
    },
  });

  const handleFileChange = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);

    if (uploadedFiles.length + fileArray.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} files allowed`);
      return;
    }

    try {
      // Determine file processing options based on endpoint
      const isImageEndpoint = ["profileImage", "gymLogo", "gymCoverImage", "gymGallery"].includes(endpoint);
      const maxFileSize = 8 * 1024 * 1024; // 8MB for all image endpoints

      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

      // Process files with compression if they are images
      const { processedFiles, errors } = await processFilesForUpload(fileArray, {
        maxWidth: isImageEndpoint ? 1920 : undefined,
        maxHeight: isImageEndpoint ? 1080 : undefined,
        quality: isImageEndpoint ? 0.85 : undefined,
        maxSizeMB: isImageEndpoint ? 2 : undefined,
        maxFiles,
        currentFileCount: uploadedFiles.length,
        allowedTypes,
        maxFileSize,
      });

      // Show validation errors
      if (errors.length > 0) {
        errors.forEach(error => toast.error(error));
        if (processedFiles.length === 0) return;
      }

      // Upload with retry - pass input parameters for gym endpoints
      // Upload with retry - pass input parameters for gym endpoints
      console.log('FileUpload: Uploading with gym params:', { gymName, gymId, endpoint });
      if (endpoint === "gymGallery" || endpoint === "gymLogo" || endpoint === "gymCoverImage") {
        await uploadWithRetry(
          () => startUpload(processedFiles, { gymName, gymId } as any),
          3,
          1000
        );
      } else {
        await uploadWithRetry(
          () => startUpload(processedFiles),
          3,
          1000
        );
      }

    } catch (error) {
      process.env.NODE_ENV === "development" && console.error("Failed to process or upload files:", error);
      toast.error("Failed to upload files. Please try again.");
    }
  }, [startUpload, uploadedFiles.length, maxFiles, endpoint, gymName, gymId]);

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const isImage = (type: string) => type.startsWith("image/");

  if (variant === "button") {
    return (
      <div className={className}>
        <UploadButton
          endpoint={endpoint}
          onClientUploadComplete={(res) => {
            const files = res?.map((file) => ({
              url: file.ufsUrl,
              uploadedBy: file.serverData?.uploadedBy || "",
            })) || [];
            onUploadComplete?.(files);
            toast.success("Upload completed!");
          }}
          onUploadError={(error: Error) => {
            onUploadError?.(error);
            toast.error(`Upload failed: ${error.message}`);
          }}
        />
      </div>
    );
  }

  if (variant === "dropzone") {
    return (
      <div className={className}>
        <UploadDropzone
          endpoint={endpoint}
          onClientUploadComplete={(res) => {
            const files = res?.map((file) => ({
              url: file.ufsUrl,
              uploadedBy: file.serverData?.uploadedBy || "",
            })) || [];
            onUploadComplete?.(files);
            toast.success("Upload completed!");
          }}
          onUploadError={(error: Error) => {
            onUploadError?.(error);
            toast.error(`Upload failed: ${error.message}`);
          }}
        />
      </div>
    );
  }

  // Custom variant with enhanced features
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Optimized File Upload
        </CardTitle>
        <CardDescription>
          Upload files (max {maxFiles} file{maxFiles > 1 ? 's' : ''}) • Auto-compression enabled
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upload Area */}
        <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-muted-foreground/50 transition-colors">
          <input
            type="file"
            multiple={multiple}
            disabled={disabled || isUploading || uploading}
            onChange={(e) => handleFileChange(e.target.files)}
            className="hidden"
            id={`file-upload-${endpoint}`}
            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
          />
          <label
            htmlFor={`file-upload-${endpoint}`}
            className="cursor-pointer space-y-2"
          >
            <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
            <div className="text-sm text-muted-foreground">
              Click to upload or drag and drop
            </div>
            <div className="text-xs text-muted-foreground">
              Images are auto-compressed for faster uploads
            </div>

          </label>
        </div>

        {/* Enhanced Upload Progress */}
        {(isUploading || uploading) && (
          <div className="space-y-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex justify-between items-center text-sm">
              <span className="text-blue-700">Uploading...</span>
              <div className="flex items-center gap-2">
                {uploadSpeed && (
                  <div className="flex items-center gap-1 text-xs text-blue-600">
                    <Zap className="h-3 w-3" />
                    <span>{uploadSpeed}</span>
                  </div>
                )}
                <span className="text-blue-700">{uploadProgress}%</span>
              </div>
            </div>
            <Progress value={uploadProgress} className="h-2" />
            {uploadETA && (
              <div className="text-xs text-blue-600 text-right">
                ETA: {uploadETA}
              </div>
            )}
          </div>
        )}

        {/* Uploaded Files */}
        {uploadedFiles.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Uploaded Files</h4>
            <div className="grid grid-cols-1 gap-2">
              {uploadedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {isImage(file.type) ? (
                      <div className="relative h-10 w-10 rounded overflow-hidden">
                        <Image
                          src={file.url}
                          alt={file.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-10 w-10 bg-muted rounded flex items-center justify-center">
                        <Upload className="h-4 w-4" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium truncate max-w-48">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                    className="hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
