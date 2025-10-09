"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { processFilesForUpload, uploadWithRetry } from "@/lib/upload-utils";
import { useUploadThing } from "@/lib/uploadthing";
import { Camera, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface ProfileImageUploadProps {
  currentImageUrl?: string;
  onUploadComplete?: (imageUrl: string) => void;
  onUploadError?: (error: Error) => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  userName?: string;
  className?: string;
}

export function ProfileImageUpload({
  currentImageUrl,
  onUploadComplete,
  onUploadError,
  disabled = false,
  size = "md",
  userName = "User",
  className = "",
}: ProfileImageUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(currentImageUrl);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { startUpload, isUploading } = useUploadThing("profileImage", {
    onClientUploadComplete: (res) => {
      if (res?.[0]) {
        const imageUrl = res[0].url;
        setPreviewUrl(imageUrl);
        onUploadComplete?.(imageUrl);
        setUploadProgress(0);
        toast.success("Profile picture updated successfully!");
      }
    },
    onUploadError: (error) => {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Upload error:", error);
      onUploadError?.(error);
      setUploadProgress(0);
      toast.error(`Upload failed: ${error.message}`);
    },
    onUploadProgress: (progress) => {
      setUploadProgress(progress);
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // Process file with compression and validation
      const { processedFiles, errors } = await processFilesForUpload([file], {
        maxWidth: 512, // Profile images can be smaller
        maxHeight: 512,
        quality: 0.9, // Higher quality for profile pictures
        maxSizeMB: 1, // Compress to 1MB for profile images
        maxFiles: 1,
        currentFileCount: 0,
        allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        maxFileSize: 4 * 1024 * 1024, // 4MB limit
      });

      // Show validation errors
      if (errors.length > 0) {
        errors.forEach(error => toast.error(error));
        if (processedFiles.length === 0) return;
      }

      const processedFile = processedFiles[0];
      if (!processedFile) return;

      // Create optimized preview
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewUrl(event.target?.result as string);
      };
      reader.readAsDataURL(processedFile);

      // Upload with retry mechanism
      await uploadWithRetry(
        () => startUpload([processedFile]),
        3, // max retries
        1000 // initial delay
      );

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to process or upload profile image:", error);
      toast.error("Failed to upload profile image. Please try again.");
    }

    // Clear input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const sizeClasses = {
    sm: "h-16 w-16",
    md: "h-24 w-24",
    lg: "h-32 w-32",
  };

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  return (
    <div className={`relative inline-block ${className}`}>
      <Avatar className={sizeClasses[size]}>
        <AvatarImage src={previewUrl} alt={userName} />
        <AvatarFallback>
          {userName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2)}
        </AvatarFallback>
      </Avatar>
      
      <div className="absolute inset-0 flex items-center justify-center">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
          onChange={handleFileChange}
          disabled={disabled || isUploading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          id="profile-image-upload"
        />
        <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
          {isUploading ? (
            <div className="flex flex-col items-center justify-center">
              <Loader2 className={`${iconSizes[size]} text-white animate-spin`} />
              {uploadProgress > 0 && (
                <div className="text-xs text-white mt-1">
                  {uploadProgress}%
                </div>
              )}
            </div>
          ) : (
            <Camera className={`${iconSizes[size]} text-white`} />
          )}
        </div>
      </div>
      
      {/* Hover tooltip */}
      <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 opacity-0 hover:opacity-100 transition-opacity pointer-events-none">
        <div className="bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap">
          {isUploading ? `Uploading... ${uploadProgress}%` : "Click to change photo"}
        </div>
      </div>
    </div>
  );
}
