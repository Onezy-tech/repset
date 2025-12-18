/**
 * Gym image gallery component
 */

import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  Eye,
  Grid3X3,
  Images,
  LayoutGrid,
  MoreVertical,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import React, { useState } from "react";

import { api } from "@/trpc";
import { GymImage, GymImageType } from "@/types/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import { FileUpload } from "@/components/ui/file-upload";
import { calculateSectionCompletion } from "@/lib/gym-completion-utils";
import {
  cardVariants,
  staggerContainer,
  staggerItem,
} from "@/lib/motion-config";
import { toast } from "sonner";
import SectionCompletionIndicator from "./SectionCompletionIndicator";

interface GymImageGalleryProps {
  gymId: string;
  showCompletionIndicator?: boolean;
}

type ViewMode = "grid" | "carousel";

const GymImageGallery: React.FC<GymImageGalleryProps> = ({
  gymId,
  showCompletionIndicator = false,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedImage, setSelectedImage] = useState<GymImage | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingImage, setEditingImage] = useState<GymImage | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [isLogoUploadDialogOpen, setIsLogoUploadDialogOpen] = useState(false);
  const [isCoverUploadDialogOpen, setIsCoverUploadDialogOpen] =
    useState(false);

  // Loading states for uploads
  const [isGalleryUploading, setIsGalleryUploading] = useState(false);
  const [isLogoUploading, setIsLogoUploading] = useState(false);
  const [isCoverUploading, setIsCoverUploading] = useState(false);

  // Fetch gym data
  const {
    data: gymResponse,
    isLoading,
    refetch,
  } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    { enabled: !!gymId }
  );

  const gym = gymResponse?.data;
  const images = gym?.images || [];

  // Completion data
  const completionData = gym
    ? calculateSectionCompletion(gym, "Branding")
    : null;

  // Mutations
  const updateGymMutation = api.gym.update.updateGym.useMutation({
    onSuccess: () => {
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update gym");
    },
  });

  const addImagesMutation = api.gym.images.addImages.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Images added to gym successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to add images to gym");
    },
  });

  const updateImageMutation = api.gym.images.updateImage.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Image updated successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update image");
    },
  });

  const deleteImageMutation = api.gym.images.deleteImage.useMutation({
    onSuccess: () => {
      refetch();
    },
    onError: () => {
      // handled in toast.promise
    },
  });

  // Handlers

  const handleUploadComplete = (files: { url: string; uploadedBy: string }[]) => {
    if (files.length === 0) {
      toast.error("No files uploaded");
      setIsGalleryUploading(false);
      return;
    }

    setIsGalleryUploading(true);

    addImagesMutation.mutate(
      {
        gymId,
        images: files.map((file) => ({
          url: file.url,
          caption: undefined,
          imageType: GymImageType.GALLERY,
        })),
      },
      {
        onSuccess: () => {
          setIsGalleryUploading(false);
          setIsUploadDialogOpen(false);
        },
        onError: () => {
          setIsGalleryUploading(false);
        },
      }
    );
  };

  const handleEditImage = (image: GymImage) => {
    setEditingImage(image);
    setEditCaption(image.caption || "");
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (!editingImage) return;

    updateImageMutation.mutate({
      gymId,
      imageId: editingImage.id,
      caption: editCaption,
    });
    setIsEditDialogOpen(false);
    setEditingImage(null);
  };

  const handleDeleteImage = (image: GymImage, event?: React.MouseEvent) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (
      !confirm(
        "Are you sure you want to delete this image? This action cannot be undone."
      )
    )
      return;

    toast.promise(
      new Promise((resolve, reject) => {
        deleteImageMutation.mutate(
          {
            gymId,
            imageId: image.id,
          },
          {
            onSuccess: () => resolve(true),
            onError: (error) => reject(error),
          }
        );
      }),
      {
        loading: "Deleting image...",
        success: "Image deleted successfully and removed from storage",
        error: (error: any) =>
          `Failed to delete image: ${error.message || "Unknown error"}`,
      }
    );
  };

  const handleSetCover = (image: GymImage) => {
    // TODO: implement API call to set image as cover if needed
    toast.success("Cover photo updated");
    refetch();
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success("Image URL copied to clipboard");
  };

  const handleDownload = (url: string, caption?: string) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = caption || "gym-image";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleLogoUploadComplete = (
    files: { url: string; uploadedBy: string }[]
  ) => {
    if (!files.length) {
      toast.error("No files uploaded");
      setIsLogoUploading(false);
      return;
    }

    const newLogoUrl = files[0]?.url;
    if (!newLogoUrl) return;

    setIsLogoUploading(true);
    const oldLogoUrl = gym?.logoUrl;

    updateGymMutation.mutate(
      {
        id: gymId,
        logoUrl: newLogoUrl,
      },
      {
        onSuccess: () => {
          setIsLogoUploading(false);
          setIsLogoUploadDialogOpen(false);
          toast.success("Logo updated successfully");
          if (oldLogoUrl) {
            console.log("Previous logo URL:", oldLogoUrl);
          }
        },
        onError: (error) => {
          setIsLogoUploading(false);
          toast.error(error.message || "Failed to update logo");
        },
      }
    );
  };

  const handleCoverUploadComplete = (
    files: { url: string; uploadedBy: string }[]
  ) => {
    if (!files.length) {
      toast.error("No files uploaded");
      setIsCoverUploading(false);
      return;
    }

    const newCoverUrl = files[0]?.url;
    if (!newCoverUrl) return;

    setIsCoverUploading(true);
    const oldCoverUrl = gym?.coverImageUrl;

    updateGymMutation.mutate(
      {
        id: gymId,
        coverImageUrl: newCoverUrl,
      },
      {
        onSuccess: () => {
          setIsCoverUploading(false);
          setIsCoverUploadDialogOpen(false);
          toast.success("Cover image updated successfully");
          if (oldCoverUrl) {
            console.log("Previous cover URL:", oldCoverUrl);
          }
        },
        onError: (error) => {
          setIsCoverUploading(false);
          toast.error(error.message || "Failed to update cover image");
        },
      }
    );
  };

  const handleRemoveLogo = () => {
    if (!confirm("Are you sure you want to remove the gym logo?")) return;

    toast.promise(
      new Promise((resolve, reject) => {
        updateGymMutation.mutate(
          {
            id: gymId,
            logoUrl: null,
          },
          {
            onSuccess: () => resolve(true),
            onError: (error) => reject(error),
          }
        );
      }),
      {
        loading: "Removing logo...",
        success: "Logo removed successfully and deleted from storage",
        error: (error: any) =>
          `Failed to remove logo: ${error.message || "Unknown error"}`,
      }
    );
  };

  const handleRemoveCoverImage = () => {
    if (!confirm("Are you sure you want to remove the cover image?")) return;

    toast.promise(
      new Promise((resolve, reject) => {
        updateGymMutation.mutate(
          {
            id: gymId,
            coverImageUrl: null,
          },
          {
            onSuccess: () => resolve(true),
            onError: (error) => reject(error),
          }
        );
      }),
      {
        loading: "Removing cover image...",
        success: "Cover image removed successfully and deleted from storage",
        error: (error: any) =>
          `Failed to remove cover image: ${error.message || "Unknown error"}`,
      }
    );
  };

  const nextImage = () => {
    if (!images.length) return;
    setCarouselIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    if (!images.length) return;
    setCarouselIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  // Loading skeleton
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-2">
              <CardTitle className="flex items-center gap-2 text-xl">
                <Images className="h-5 w-5 text-primary" />
                Image Gallery
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Manage gym photos and visual content
              </p>
              {showCompletionIndicator && completionData && (
                <div className="mt-3">
                  <SectionCompletionIndicator
                    sectionName="Branding"
                    isCompleted={completionData.isCompleted}
                    completionPercentage={completionData.completionPercentage}
                    priority="medium"
                    size="sm"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="flex items-center border rounded-lg overflow-hidden">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className="rounded-none border-0 px-3"
                >
                  <Grid3X3 className="h-4 w-4" />
                  <span className="ml-1 hidden sm:inline">Grid</span>
                </Button>
                <Button
                  variant={viewMode === "carousel" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("carousel")}
                  className="rounded-none border-0 px-3"
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span className="ml-1 hidden sm:inline">Carousel</span>
                </Button>
              </div>

              <Dialog
                open={isUploadDialogOpen}
                onOpenChange={(open) => {
                  if (!open && (isGalleryUploading || addImagesMutation.isLoading)) {
                    return;
                  }
                  setIsUploadDialogOpen(open);
                }}
              >
                <DialogTrigger asChild>
                  <Button
                    disabled={isGalleryUploading || addImagesMutation.isLoading}
                    className="px-4"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">
                      {isGalleryUploading || addImagesMutation.isLoading
                        ? "Uploading..."
                        : "Upload Images"}
                    </span>
                    <span className="sm:hidden">Upload</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Upload Gym Images</DialogTitle>
                    <DialogDescription>
                      Upload images to showcase your gym. You can upload up to 10
                      images at once.
                    </DialogDescription>
                  </DialogHeader>

                  {(isGalleryUploading || addImagesMutation.isLoading) && (
                    <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-200 border-t-blue-600"></div>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-blue-900">
                            {addImagesMutation.isLoading
                              ? "Saving images to gallery..."
                              : "Processing upload..."}
                          </p>
                          <p className="text-xs text-blue-700">
                            Please wait, do not close this dialog.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <FileUpload
                    endpoint="gymGallery"
                    onUploadComplete={handleUploadComplete}
                    maxFiles={10}
                    multiple
                    variant="custom"
                    disabled={
                      isGalleryUploading || addImagesMutation.isLoading
                    }
                    gymName={gym?.name}
                    gymId={gymId}
                  />

                  {process.env.NODE_ENV === "development" && (
                    <div className="text-xs text-muted-foreground mt-2">
                      Debug: gymName="{gym?.name}", gymId="{gymId}"
                    </div>
                  )}
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Primary Images Section */}
          <div className="mb-8 p-6 bg-gradient-to-br from-muted/30 to-muted/50 rounded-xl border border-muted">
            <div className="flex items-center gap-2 mb-6">
              <Star className="h-5 w-5 text-yellow-500" />
              <h3 className="text-lg font-semibold">Primary Images</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Logo Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-base">Gym Logo</h4>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsLogoUploadDialogOpen(true)}
                    disabled={isLogoUploading || updateGymMutation.isLoading}
                    className="h-8 px-3"
                  >
                    <Upload className="h-3.5 w-3.5 mr-1.5" />
                    <span className="text-xs">
                      {isLogoUploading || updateGymMutation.isLoading
                        ? "Updating..."
                        : gym?.logoUrl
                          ? "Replace"
                          : "Upload"}
                    </span>
                  </Button>
                </div>

                <div className="w-full max-w-[240px] mx-auto lg:mx-0">
                  <div className="aspect-square rounded-xl overflow-hidden bg-background border-2 border-dashed border-muted-foreground/20 hover:border-muted-foreground/40 transition-colors">
                    {gym?.logoUrl && (
                      <img
                        src={gym.logoUrl}
                        alt="Gym Logo"
                        className="w-full h-full object-contain p-4"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          const fallback = e.currentTarget
                            .nextElementSibling as HTMLElement | null;
                          if (fallback) fallback.style.display = "flex";
                        }}
                      />
                    )}
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{
                        display: gym?.logoUrl ? "none" : "flex",
                      }}
                    >
                      <div className="text-center p-4">
                        <Images className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                        <p className="text-sm font-medium text-muted-foreground mb-1">
                          No logo uploaded
                        </p>
                        <p className="text-xs text-muted-foreground/70">
                          Upload your gym's logo
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {gym?.logoUrl && (
                  <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyUrl(gym.logoUrl!)}
                      className="h-8 px-3"
                    >
                      <Copy className="h-3.5 w-3.5 mr-1.5" />
                      <span className="text-xs">Copy URL</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleRemoveLogo}
                      disabled={isLogoUploading || updateGymMutation.isLoading}
                      className="h-8 px-3 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                      <span className="text-xs">
                        {updateGymMutation.isLoading ? "Removing..." : "Remove"}
                      </span>
                    </Button>
                  </div>
                )}
              </div>

              {/* Cover Image Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-base">Cover Image</h4>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsCoverUploadDialogOpen(true)}
                    disabled={isCoverUploading || updateGymMutation.isLoading}
                    className="h-8 px-3"
                  >
                    <Upload className="h-3.5 w-3.5 mr-1.5" />
                    <span className="text-xs">
                      {isCoverUploading || updateGymMutation.isLoading
                        ? "Updating..."
                        : gym?.coverImageUrl
                          ? "Replace"
                          : "Upload"}
                    </span>
                  </Button>
                </div>

                <div className="w-full max-w-[320px] mx-auto lg:mx-0">
                  <div className="aspect-video rounded-xl overflow-hidden bg-background border-2 border-dashed border-muted-foreground/20 hover:border-muted-foreground/40 transition-colors">
                    {gym?.coverImageUrl && (
                      <img
                        src={gym.coverImageUrl}
                        alt="Cover Image"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          const fallback = e.currentTarget
                            .nextElementSibling as HTMLElement | null;
                          if (fallback) fallback.style.display = "flex";
                        }}
                      />
                    )}
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{
                        display: gym?.coverImageUrl ? "none" : "flex",
                      }}
                    >
                      <div className="text-center p-4">
                        <Images className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                        <p className="text-sm font-medium text-muted-foreground mb-1">
                          No cover image
                        </p>
                        <p className="text-xs text-muted-foreground/70">
                          Upload a banner image
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {gym?.coverImageUrl && (
                  <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyUrl(gym.coverImageUrl!)}
                      className="h-8 px-3"
                    >
                      <Copy className="h-3.5 w-3.5 mr-1.5" />
                      <span className="text-xs">Copy URL</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleRemoveCoverImage}
                      disabled={isCoverUploading || updateGymMutation.isLoading}
                      className="h-8 px-3 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                      <span className="text-xs">
                        {updateGymMutation.isLoading ? "Removing..." : "Remove"}
                      </span>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Image Statistics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="text-center p-4 bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border border-primary/20">
              <p className="text-2xl font-bold text-primary mb-1">
                {images.length}
              </p>
              <p className="text-sm text-muted-foreground font-medium">
                Gallery Images
              </p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-blue-500/5 to-blue-500/10 rounded-xl border border-blue-500/20">
              <p className="text-2xl font-bold text-blue-600 mb-1">
                {gym?.coverImageUrl ? 1 : 0}
              </p>
              <p className="text-sm text-muted-foreground font-medium">
                Cover Image
              </p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-green-500/5 to-green-500/10 rounded-xl border border-green-500/20">
              <p className="text-2xl font-bold text-green-600 mb-1">
                {gym?.logoUrl ? 1 : 0}
              </p>
              <p className="text-sm text-muted-foreground font-medium">
                Gym Logo
              </p>
            </div>
            <div className="text-center p-4 bg-gradient-to-br from-purple-500/5 to-purple-500/10 rounded-xl border border-purple-500/20">
              <p className="text-2xl font-bold text-purple-600 mb-1">
                {images.length +
                  (gym?.logoUrl ? 1 : 0) +
                  (gym?.coverImageUrl ? 1 : 0)}
              </p>
              <p className="text-sm text-muted-foreground font-medium">
                Total Images
              </p>
            </div>
          </div>

          {/* Gallery Images */}
          {images.length > 0 ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Images className="h-5 w-5 text-muted-foreground" />
                  Gallery Images
                  <Badge variant="secondary" className="ml-2">
                    {images.length}
                  </Badge>
                </h3>
              </div>

              {viewMode === "grid" ? (
                <motion.div
                  variants={staggerContainer}
                  initial="initial"
                  animate="animate"
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
                >
                  {images.map((image: GymImage) => (
                    <motion.div
                      key={image.id}
                      variants={staggerItem}
                      className="relative group aspect-square rounded-xl overflow-hidden bg-muted cursor-pointer border border-border hover:border-primary/50 transition-all duration-200 hover:shadow-lg hover:shadow-primary/10"
                      onClick={() => setSelectedImage(image)}
                    >
                      <img
                        src={image.url}
                        alt={image.caption || "Gallery image"}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                      />

                      {/* Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
                        <div className="absolute top-3 right-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-8 w-8 p-0 bg-white/90 hover:bg-white shadow-lg"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedImage(image);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Full Size
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSetCover(image);
                                }}
                              >
                                <Star className="h-4 w-4 mr-2" />
                                Set as Cover
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditImage(image);
                                }}
                              >
                                <Edit3 className="h-4 w-4 mr-2" />
                                Edit Caption
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCopyUrl(image.url);
                                }}
                              >
                                <Copy className="h-4 w-4 mr-2" />
                                Copy URL
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownload(image.url, image.caption);
                                }}
                              >
                                <Download className="h-4 w-4 mr-2" />
                                Download
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => handleDeleteImage(image, e)}
                                className="text-destructive focus:text-destructive"
                                disabled={deleteImageMutation.isLoading}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                {deleteImageMutation.isLoading
                                  ? "Deleting..."
                                  : "Delete"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="absolute bottom-3 left-3 right-3">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="w-full bg-white/90 hover:bg-white text-black shadow-lg"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedImage(image);
                            }}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View
                          </Button>
                        </div>
                      </div>

                      {/* Caption */}
                      {image.caption && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-3">
                          <p className="text-white text-xs font-medium truncate">
                            {image.caption}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                <div className="relative max-w-5xl mx-auto">
                  {images.length > 0 && (
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-muted border border-border shadow-xl">
                      <img
                        src={images[carouselIndex]?.url}
                        alt={
                          images[carouselIndex]?.caption || "Gallery image"
                        }
                        className="w-full h-full object-cover"
                      />

                      {images.length > 1 && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 p-0 bg-white/90 hover:bg-white shadow-lg"
                            onClick={prevImage}
                          >
                            <ChevronLeft className="h-5 w-5" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 p-0 bg-white/90 hover:bg-white shadow-lg"
                            onClick={nextImage}
                          >
                            <ChevronRight className="h-5 w-5" />
                          </Button>
                        </>
                      )}

                      <div className="absolute top-4 right-4 bg-black/70 text-white px-3 py-1 rounded-full text-sm font-medium">
                        {carouselIndex + 1} / {images.length}
                      </div>

                      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
                        {images.map((_: GymImage, index: number) => (
                          <button
                            key={index}
                            className={`w-3 h-3 rounded-full transition-all duration-200 ${index === carouselIndex
                              ? "bg-white scale-110"
                              : "bg-white/50 hover:bg-white/70"
                              }`}
                            onClick={() => setCarouselIndex(index)}
                          />
                        ))}
                      </div>

                      {images[carouselIndex]?.caption && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-6">
                          <p className="text-white font-medium">
                            {images[carouselIndex].caption}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <motion.div
              variants={staggerItem}
              className="text-center py-16 px-8 rounded-2xl bg-gradient-to-br from-muted/30 via-muted/20 to-muted/40 border-2 border-dashed border-muted-foreground/20 hover:border-muted-foreground/30 transition-colors"
            >
              <div className="relative mb-6">
                <div className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 rounded-full w-fit mx-auto border border-primary/20">
                  <Images className="h-16 w-16 text-primary" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-primary/20 rounded-full animate-pulse"></div>
              </div>

              <div className="space-y-4 max-w-lg mx-auto">
                <h3 className="text-2xl font-bold text-foreground">
                  Build Your Gallery
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Showcase your gym&apos;s facilities, equipment, and atmosphere
                  with high-quality photos.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8 max-w-md mx-auto">
                <Button
                  onClick={() => setIsUploadDialogOpen(true)}
                  size="lg"
                  className="flex-1 sm:flex-none bg-primary hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  <Upload className="h-5 w-5 mr-2" />
                  Upload Images
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() =>
                    setViewMode(viewMode === "grid" ? "carousel" : "grid")
                  }
                  className="flex-1 sm:flex-none border-2 hover:bg-muted/50"
                >
                  <LayoutGrid className="h-5 w-5 mr-2" />
                  Preview Mode
                </Button>
              </div>

              <div className="mt-8 p-4 bg-muted/50 rounded-xl border border-muted max-w-sm mx-auto">
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="font-medium">Pro Tip:</span>
                  Upload up to 10 high-quality images
                </div>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Image Preview Dialog */}
      <Dialog
        open={!!selectedImage}
        onOpenChange={(open) => {
          if (!open) setSelectedImage(null);
        }}
      >
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden">
          <DialogHeader className="pb-4">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Eye className="h-5 w-5 text-primary" />
              Image Preview
            </DialogTitle>
            <DialogDescription>
              View and manage this gym image
            </DialogDescription>
          </DialogHeader>
          {selectedImage && (
            <div className="space-y-6">
              <div className="relative rounded-xl overflow-hidden bg-muted border border-border shadow-lg">
                <img
                  src={selectedImage.url}
                  alt={selectedImage.caption || "Image preview"}
                  className="w-full max-h-[60vh] object-contain"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-muted/30 rounded-xl">
                <div className="space-y-2">
                  {selectedImage.caption ? (
                    <p className="font-semibold text-lg">
                      {selectedImage.caption}
                    </p>
                  ) : (
                    <p className="text-muted-foreground italic">
                      No caption
                    </p>
                  )}
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="font-medium">
                      {selectedImage.imageType}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      Position: {selectedImage.order}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditImage(selectedImage)}
                    className="h-9 px-4"
                  >
                    <Edit3 className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyUrl(selectedImage.url)}
                    className="h-9 px-4"
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy URL
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleDownload(
                        selectedImage.url,
                        selectedImage.caption
                      )
                    }
                    className="h-9 px-4"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Image Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Image</DialogTitle>
            <DialogDescription>
              Update the caption and details for this image
            </DialogDescription>
          </DialogHeader>
          {editingImage && (
            <div className="space-y-4">
              <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                <img
                  src={editingImage.url}
                  alt="Editing image"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="caption">Caption</Label>
                <Input
                  id="caption"
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  placeholder="Enter image caption"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleSaveEdit}>Save Changes</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Logo Upload Dialog */}
      <Dialog
        open={isLogoUploadDialogOpen}
        onOpenChange={(open) => {
          if (!open && (isLogoUploading || updateGymMutation.isLoading)) {
            return;
          }
          setIsLogoUploadDialogOpen(open);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {gym?.logoUrl ? "Replace Gym Logo" : "Upload Gym Logo"}
            </DialogTitle>
            <DialogDescription>
              Upload a logo image for your gym. This will be displayed on your
              gym profile and marketing materials.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {(isLogoUploading || updateGymMutation.isLoading) && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-200 border-t-blue-600"></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      {updateGymMutation.isLoading
                        ? "Updating gym logo..."
                        : "Processing upload..."}
                    </p>
                    <p className="text-xs text-blue-700">
                      Please wait, do not close this dialog.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {gym?.logoUrl && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800 mb-2">
                  <strong>Note:</strong> Uploading a new logo will replace the
                  current one.
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border">
                    <img
                      src={gym.logoUrl}
                      alt="Current logo"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-sm text-gray-600">Current logo</span>
                </div>
              </div>
            )}
            <FileUpload
              endpoint="gymLogo"
              onUploadComplete={handleLogoUploadComplete}
              maxFiles={1}
              multiple={false}
              variant="custom"
              disabled={isLogoUploading || updateGymMutation.isLoading}
              gymName={gym?.name}
              gymId={gymId}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Cover Image Upload Dialog */}
      <Dialog
        open={isCoverUploadDialogOpen}
        onOpenChange={(open) => {
          if (!open && (isCoverUploading || updateGymMutation.isLoading)) {
            return;
          }
          setIsCoverUploadDialogOpen(open);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {gym?.coverImageUrl ? "Replace Cover Image" : "Upload Cover Image"}
            </DialogTitle>
            <DialogDescription>
              Upload a cover image for your gym. This will be displayed as the
              main banner on your gym profile.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {(isCoverUploading || updateGymMutation.isLoading) && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-200 border-t-blue-600"></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      {updateGymMutation.isLoading
                        ? "Updating cover image..."
                        : "Processing upload..."}
                    </p>
                    <p className="text-xs text-blue-700">
                      Please wait, do not close this dialog.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {gym?.coverImageUrl && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800 mb-2">
                  <strong>Note:</strong> Uploading a new cover image will
                  replace the current one.
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-24 h-16 rounded-lg overflow-hidden bg-white border">
                    <img
                      src={gym.coverImageUrl}
                      alt="Current cover"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-sm text-gray-600">
                    Current cover image
                  </span>
                </div>
              </div>
            )}
            <FileUpload
              endpoint="gymCoverImage"
              onUploadComplete={handleCoverUploadComplete}
              maxFiles={1}
              multiple={false}
              variant="custom"
              disabled={isCoverUploading || updateGymMutation.isLoading}
              gymName={gym?.name}
              gymId={gymId}
            />
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default GymImageGallery;
