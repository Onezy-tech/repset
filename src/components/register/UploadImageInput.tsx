"use client";

import React, { useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ImagePlus, Trash2, Loader2, Upload, AlertCircle, Zap } from "lucide-react";
import { useUploadThing } from "@/lib/uploadthing";
import { toast } from "sonner";
import { processFilesForUpload, uploadWithRetry, UploadSpeedCalculator } from "@/lib/upload-utils";

type ImageObj = {
  url: string;
  order?: number;
  caption?: string;
};

type Props = {
  value: ImageObj[];
  onChange: (val: ImageObj[]) => void;
};

interface UploadedFile {
  url: string;
  name: string;
  serverData?: {
    uploadedBy: string;
  };
}

export function UploadImageInput({ value = [], onChange }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  const [uploadSpeed, setUploadSpeed] = useState<string>("");
  const [uploadETA, setUploadETA] = useState<string>("");
  const speedCalculator = useRef(new UploadSpeedCalculator());

  const { startUpload, isUploading } = useUploadThing("gymImage", {
    onClientUploadComplete: (res: UploadedFile[] | undefined) => {
      if (res && res.length > 0) {
        const newImages: ImageObj[] = res.map((file: UploadedFile, i: number) => ({
          url: file.url,
          order: value.length + i,
          caption: file.name.split('.')[0], // Use filename without extension as caption
        }));
        
        onChange([...(value || []), ...newImages]);
        setUploadingFiles([]);
        setUploadProgress(0);
        setUploadSpeed("");
        setUploadETA("");
        toast.success(`${res.length} image${res.length > 1 ? 's' : ''} uploaded successfully!`);
      }
    },
    onUploadError: (error: Error) => {
      console.error("Upload error:", error);
      setUploadingFiles([]);
      setUploadProgress(0);
      setUploadSpeed("");
      setUploadETA("");
      toast.error(`Upload failed: ${error.message}`);
    },
    onUploadBegin: (name: string) => {
      setUploadingFiles(prev => [...prev, name]);
      speedCalculator.current.start();
    },
    onUploadProgress: (progress: number) => {
      setUploadProgress(progress);
      
      // Update speed calculation
      const totalBytes = uploadingFiles.length * 2 * 1024 * 1024; // Estimate based on compressed size
      const uploadedBytes = (progress / 100) * totalBytes;
      speedCalculator.current.update(uploadedBytes);
      
      const speed = speedCalculator.current.getSpeed();
      const eta = speedCalculator.current.getETA(totalBytes);
      
      setUploadSpeed(speedCalculator.current.formatSpeed(speed));
      setUploadETA(speedCalculator.current.formatETA(eta));
    },
  });

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    
    try {
      // Process files with compression and validation
      const { processedFiles, errors } = await processFilesForUpload(fileArray, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.85,
        maxSizeMB: 2, // Compress to 2MB before upload
        maxFiles: 5,
        currentFileCount: value.length,
        allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        maxFileSize: 8 * 1024 * 1024, // 8MB limit
      });

      // Show any validation errors
      if (errors.length > 0) {
        errors.forEach(error => toast.error(error));
        if (processedFiles.length === 0) return;
      }

      // Upload with retry mechanism
      await uploadWithRetry(
        () => startUpload(processedFiles),
        3, // max retries
        1000 // initial delay
      );

    } catch (error) {
      console.error("Failed to process or upload files:", error);
      toast.error("Failed to upload files. Please try again.");
    }
  }, [startUpload, value.length]);

  const removeImage = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      {/* Upload Progress */}
      {(isUploading || uploadingFiles.length > 0) && (
        <div className="space-y-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Uploading {uploadingFiles.length} image{uploadingFiles.length > 1 ? 's' : ''}...</span>
            </div>
            {uploadSpeed && (
              <div className="flex items-center gap-1 text-xs text-blue-600">
                <Zap className="h-3 w-3" />
                <span>{uploadSpeed}</span>
              </div>
            )}
          </div>
          
          <Progress value={uploadProgress} className="h-2" />
          
          <div className="flex justify-between text-xs text-blue-600">
            <span>{uploadProgress}% complete</span>
            {uploadETA && <span>ETA: {uploadETA}</span>}
          </div>
        </div>
      )}

      {/* Images Grid */}
      <div className="flex gap-2 flex-wrap">
        {value &&
          value.length > 0 &&
          value.map((img, idx) => (
            <div
              key={img.url}
              className="relative w-24 h-24 rounded-md overflow-hidden border border-gray-200 bg-gray-50 group"
            >
              <img
                src={img.url}
                alt={`Gym image ${idx + 1}`}
                className="w-full h-full object-cover transition-transform group-hover:scale-105"
                onError={(e) => {
                  console.error('Image failed to load:', img.url);
                  e.currentTarget.src = '/placeholder-image.png'; // Fallback image
                }}
                loading="lazy" // Lazy load for better performance
              />
              <Button
                type="button"
                size="icon"
                variant="destructive"
                onClick={() => removeImage(idx)}
                className="absolute top-1 right-1 p-1 w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Remove image"
              >
                <Trash2 size={12} />
              </Button>
              {/* Image order indicator */}
              <div className="absolute bottom-1 left-1 bg-black/70 text-white text-xs px-1 rounded">
                {idx + 1}
              </div>
            </div>
          ))}
        
        {/* Add Image Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading || value.length >= 5}
          className="w-24 h-24 flex flex-col items-center justify-center gap-1 border-dashed border-2 border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <ImagePlus size={24} />
          )}
          <span className="text-xs">
            {isUploading ? "Uploading..." : "Add Image"}
          </span>
        </Button>
      </div>

      {/* Enhanced Info and Limits */}
      <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
        <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
        <div className="text-sm text-amber-800">
          <p className="font-medium">Upload Guidelines & Optimizations:</p>
          <ul className="mt-1 space-y-1 text-xs">
            <li>• Maximum 5 images allowed</li>
            <li>• Images auto-compressed to optimize upload speed</li>
            <li>• Supported formats: JPG, PNG, GIF, WebP</li>
            <li>• Large images resized to 1920x1080 for faster upload</li>
            <li>• Automatic retry on upload failures</li>
            <li>• Multiple files uploaded concurrently</li>
          </ul>
        </div>
      </div>

      {/* Current count */}
      {value.length > 0 && (
        <div className="text-sm text-gray-600 text-center">
          {value.length} of 5 images uploaded
        </div>
      )}

      {/* Hidden file input with optimized accept */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />
    </div>
  );
}
