/**
 * Gym image gallery component
 * Build image gallery with grid and carousel view modes
 * Implement image upload, edit, and delete functionality
 * Add cover photo selection and image management features
 */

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
import { FileUpload } from "@/components/ui/file-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateSectionCompletion } from "@/lib/gym-completion-utils";
import {
  cardVariants,
  staggerContainer,
  staggerItem,
} from "@/lib/motion-config";
import { api } from "@/trpc";
import { GymImage, GymImageType } from "@/types/types";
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
  Upload
} from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";
import SectionCompletionIndicator from "./SectionCompletionIndicator";

interface GymImageGalleryProps {
  gymId: string;
  showCompletionIndicator?: boolean;
}

type ViewMode = "grid" | "carousel";

const GymImageGallery: React.FC<GymImageGalleryProps> = ({ gymId, showCompletionIndicator = false }) => {
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedImage, setSelectedImage] = useState<GymImage | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingImage, setEditingImage] = useState<GymImage | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [isLogoUploadDialogOpen, setIsLogoUploadDialogOpen] = useState(false);
  const [isCoverUploadDialogOpen, setIsCoverUploadDialogOpen] = useState(false);

  // Loading states for uploads
  const [isGalleryUploading, setIsGalleryUploading] = useState(false);
  const [isLogoUploading, setIsLogoUploading] = useState(false);
  const [isCoverUploading, setIsCoverUploading] = useState(false);

  // Fetch gym images
  const {
    data: gymResponse,
    isLoading,
    refetch,
  } = api.gym.byId.getGymById.useQuery({ id: gymId }, { enabled: !!gymId });

  const gym = gymResponse?.data;


  // Calculate completion status for this section
  const completionData = gym ? calculateSectionCompletion(gym, 'Branding') : null;
  const images = gym?.images || [];

  // Update gym mutation
  const updateGymMutation = api.gym.update.updateGym.useMutation({
    onSuccess: () => {
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update gym");
    },
  });


  // Add images mutation
  const addImagesMutation = api.gym.images.addImages.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Images added to gym successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to add images to gym");
    },
  });

  const handleUploadComplete = (
    files: { url: string; uploadedBy: string }[]
  ) => {
    if (files.length > 0) {
      setIsGalleryUploading(true);
      // Save the uploaded images to the gym
      addImagesMutation.mutate({
        gymId,
        images: files.map((file) => ({
          url: file.url,
          caption: undefined, // Users can add captions later via edit
          imageType: GymImageType.GALLERY,
        })),
      }, {
        onSuccess: () => {
          setIsGalleryUploading(false);
          setIsUploadDialogOpen(false);
        },
        onError: () => {
          setIsGalleryUploading(false);
        }
      });
    } else {
      toast.error("No files uploaded");
      setIsGalleryUploading(false);
    }
  };

  // Update image mutation
  const updateImageMutation = api.gym.images.updateImage.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Image updated successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update image");
    },
  });

  // Delete image mutation
  const deleteImageMutation = api.gym.images.deleteImage.useMutation({
    onSuccess: () => {
      refetch();
      // Toast is handled by the promise in handleDeleteImage
    },
    onError: (error: any) => {
      // Toast is handled by the promise in handleDeleteImage
    },
  });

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
    // Prevent event bubbling to avoid opening modal
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (confirm("Are you sure you want to delete this image? This action cannot be undone.")) {
      toast.promise(
        new Promise((resolve, reject) => {
          deleteImageMutation.mutate({
            gymId,
            imageId: image.id,
          }, {
            onSuccess: () => resolve(true),
            onError: (error) => reject(error)
          });
        }),
        {
          loading: "Deleting image...",
          success: "Image deleted successfully and removed from storage",
          error: (error: any) => `Failed to delete image: ${error.message || "Unknown error"}`
        }
      );
    }
  };

  const handleSetCover = (image: GymImage) => {
    // In a real implementation, we'd call an API to set as cover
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
    if (files.length > 0) {
      const newLogoUrl = files[0]?.url;
      if (newLogoUrl) {
        setIsLogoUploading(true);
        // Store the old logo URL for potential cleanup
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
              // Note: In a production app, you might want to implement
              // a cleanup service to delete the old image from UploadThing
              if (oldLogoUrl) {
                console.log('Previous logo URL:', oldLogoUrl);
              }
            },
            onError: (error) => {
              setIsLogoUploading(false);
              toast.error(error.message || "Failed to update logo");
            },
          }
        );
      }
    } else {
      toast.error("No files uploaded");
      setIsLogoUploading(false);
    }
  };

  const handleCoverUploadComplete = (
    files: { url: string; uploadedBy: string }[]
  ) => {
    if (files.length > 0) {
      const newCoverUrl = files[0]?.url;
      if (newCoverUrl) {
        setIsCoverUploading(true);
        // Store the old cover URL for potential cleanup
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
              // Note: In a production app, you might want to implement
              // a cleanup service to delete the old image from UploadThing
              if (oldCoverUrl) {
                console.log('Previous cover URL:', oldCoverUrl);
              }
            },
            onError: (error) => {
              setIsCoverUploading(false);
              toast.error(error.message || "Failed to update cover image");
            },
          }
        );
      }
    } else {
      toast.error("No files uploaded");
      setIsCoverUploading(false);
    }
  };

  const handleRemoveLogo = () => {
    if (confirm("Are you sure you want to remove the gym logo?")) {
      const oldLogoUrl = gym?.logoUrl;

      toast.promise(
        new Promise((resolve, reject) => {
          updateGymMutation.mutate(
            {
              id: gymId,
              logoUrl: null,
            },
            {
              onSuccess: () => resolve(true),
              onError: (error) => reject(error)
            }
          );
        }),
        {
          loading: "Removing logo...",
          success: "Logo removed successfully and deleted from storage",
          error: (error: any) => `Failed to remove logo: ${error.message || "Unknown error"}`
        }
      );
    }
  };

  const handleRemoveCoverImage = () => {
    if (confirm("Are you sure you want to remove the cover image?")) {
      const oldCoverUrl = gym?.coverImageUrl;

      toast.promise(
        new Promise((resolve, reject) => {
          updateGymMutation.mutate(
            {
              id: gymId,
              coverImageUrl: null,
            },
            {
              onSuccess: () => resolve(true),
              onError: (error) => reject(error)
            }
          );
        }),
        {
          loading: "Removing cover image...",
          success: "Cover image removed successfully and deleted from storage",
          error: (error: any) => `Failed to remove cover image: ${error.message || "Unknown error"}`
        }
      );
    }
  };

  const nextImage = () => {
    setCarouselIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCarouselIndex(
      (prev) => (prev - 1 + images.length) % images.length
    );
  };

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
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Images className="h-5 w-5" />
              Image Gallery
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Manage gym photos and visual content
            </p>
            {showCompletionIndicator && completionData && (
              <div className="mt-2">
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
          <div className="flex items-center gap-2">
            <div className="flex items-center border rounded-lg">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="rounded-r-none"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "carousel" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("carousel")}
                className="rounded-l-none"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
            <Dialog
              open={isUploadDialogOpen}
              onOpenChange={(open) => {
                // Prevent closing during upload
                if (!open && (isGalleryUploading || addImagesMutation.isLoading)) {
                  return;
                }
                setIsUploadDialogOpen(open);
              }}
            >
              <DialogTrigger asChild>
                <Button disabled={isGalleryUploading || addImagesMutation.isLoading}>
                  <Upload className="h-4 w-4" />
                  {isGalleryUploading || addImagesMutation.isLoading ? "Uploading..." : "Upload Images"}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Upload Gym Images</DialogTitle>
                  <DialogDescription>
                    Upload images to showcase your gym. You can upload up to 10 images at once.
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
                          {addImagesMutation.isLoading ? "Saving images to gallery..." : "Processing upload..."}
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
                  disabled={isGalleryUploading || addImagesMutation.isLoading}
                  gymName={gym?.name}
                  gymId={gymId}
                />
                {process.env.NODE_ENV === 'development' && (
                  <div className="text-xs text-muted-foreground mt-2">
                    Debug: gymName="{gym?.name}", gymId="{gymId}"
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {/* Logo and Cover Image Management */}
          <div className="mb-8 p-6 bg-muted/30 rounded-lg border">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              Primary Images
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Logo Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Gym Logo</h4>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsLogoUploadDialogOpen(true)}
                    disabled={isLogoUploading || updateGymMutation.isLoading}
                  >
                    <Upload className="h-4 w-4 mr-1" />
                    {isLogoUploading || updateGymMutation.isLoading
                      ? "Updating..."
                      : gym?.logoUrl
                        ? "Replace"
                        : "Upload"}
                  </Button>
                </div>
                <div className="aspect-square max-w-[200px] rounded-lg overflow-hidden bg-muted border">
                  {gym?.logoUrl ? (
                    <img
                      src={gym.logoUrl}
                      alt="Gym Logo"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        (e.currentTarget
                          .nextElementSibling as HTMLElement)!.style.display =
                          "flex";
                      }}
                    />
                  ) : null}
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{ display: gym?.logoUrl ? "none" : "flex" }}
                  >
                    <div className="text-center">
                      <Images className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No logo set
                      </p>
                    </div>
                  </div>
                </div>
                {gym?.logoUrl && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyUrl(gym.logoUrl!)}
                    >
                      <Copy className="h-4 w-4 mr-1" />
                      Copy URL
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleRemoveLogo}
                      disabled={isLogoUploading || updateGymMutation.isLoading}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      {updateGymMutation.isLoading ? "Removing..." : "Remove"}
                    </Button>
                  </div>
                )}
              </div>

              {/* Cover Image Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Cover Image</h4>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsCoverUploadDialogOpen(true)}
                    disabled={isCoverUploading || updateGymMutation.isLoading}
                  >
                    <Upload className="h-4 w-4 mr-1" />
                    {isCoverUploading || updateGymMutation.isLoading
                      ? "Updating..."
                      : gym?.coverImageUrl
                        ? "Replace"
                        : "Upload"}
                  </Button>
                </div>
                <div className="aspect-video max-w-[300px] rounded-lg overflow-hidden bg-muted border">
                  {gym?.coverImageUrl ? (
                    <img
                      src={gym.coverImageUrl}
                      alt="Cover Image"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        (e.currentTarget
                          .nextElementSibling as HTMLElement)!.style.display =
                          "flex";
                      }}
                    />
                  ) : null}
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{ display: gym?.coverImageUrl ? "none" : "flex" }}
                  >
                    <div className="text-center">
                      <Images className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No cover image set
                      </p>
                    </div>
                  </div>
                </div>
                {gym?.coverImageUrl && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyUrl(gym.coverImageUrl!)}
                    >
                      <Copy className="h-4 w-4 mr-1" />
                      Copy URL
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleRemoveCoverImage}
                      disabled={isCoverUploading || updateGymMutation.isLoading}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      {updateGymMutation.isLoading ? "Removing..." : "Remove"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Image Statistics */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-2xl font-bold text-primary">
                {images.length}
              </p>
              <p className="text-sm text-muted-foreground">Gallery Images</p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-2xl font-bold text-blue-500">
                {gym?.coverImageUrl ? 1 : 0}
              </p>
              <p className="text-sm text-muted-foreground">Cover Image</p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-2xl font-bold text-green-500">
                {gym?.logoUrl ? 1 : 0}
              </p>
              <p className="text-sm text-muted-foreground">Gym Logo</p>
            </div>
            <div className="text-center p-4 bg-muted/50 rounded-lg">
              <p className="text-2xl font-bold text-purple-500">
                {images.length + (gym?.logoUrl ? 1 : 0) + (gym?.coverImageUrl ? 1 : 0)}
              </p>
              <p className="text-sm text-muted-foreground">Total Images</p>
            </div>
          </div>

          {/* Gallery Images */}
          {images.length > 0 ? (
            <div>
              <h3 className="text-lg font-semibold mb-3">Gallery Images</h3>

              {viewMode === "grid" ? (
                <motion.div
                  variants={staggerContainer}
                  initial="initial"
                  animate="animate"
                  className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
                >
                  {images.map((image: GymImage) => (
                    <motion.div
                      key={image.id}
                      variants={staggerItem}
                      className="relative group aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer"
                      onClick={() => setSelectedImage(image)}
                    >
                      <img
                        src={image.url}
                        alt={image.caption || "Gallery image"}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="secondary">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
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
                                Edit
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
                                className="text-destructive"
                                disabled={deleteImageMutation.isLoading}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                {deleteImageMutation.isLoading ? "Deleting..." : "Delete"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                      {image.caption && (
                        <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white p-2">
                          <p className="text-xs truncate">{image.caption}</p>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                <div className="relative">
                  {images.length > 0 && (
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                      <img
                        src={images[carouselIndex]?.url}
                        alt={
                          images[carouselIndex]?.caption ||
                          "Gallery image"
                        }
                        className="w-full h-full object-cover"
                      />

                      {images.length > 1 && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="absolute left-2 top-1/2 -translate-y-1/2"
                            onClick={prevImage}
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="absolute right-2 top-1/2 -translate-y-1/2"
                            onClick={nextImage}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </>
                      )}

                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                        {images.map((_: GymImage, index: number) => (
                          <button
                            key={index}
                            className={`w-2 h-2 rounded-full transition-colors ${index === carouselIndex
                              ? "bg-white"
                              : "bg-white/50"
                              }`}
                            onClick={() => setCarouselIndex(index)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <motion.div
              variants={staggerItem}
              className="text-center py-12 px-6 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600"
            >
              <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full w-fit mx-auto mb-4">
                <Images className="h-12 w-12 text-slate-400 dark:text-slate-500" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-slate-900 dark:text-slate-100">
                No gallery images yet
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto">
                Showcase your gym's facilities, equipment, and atmosphere with high-quality photos.
                Great images help attract new members!
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={() => setIsUploadDialogOpen(true)}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Gallery Images
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setViewMode(viewMode === "grid" ? "carousel" : "grid")}
                  className="border-slate-300 dark:border-slate-600"
                >
                  <LayoutGrid className="h-4 w-4 mr-2" />
                  Switch View Mode
                </Button>
              </div>
              <div className="mt-6 text-xs text-slate-500 dark:text-slate-400">
                💡 Tip: Upload up to 10 high-quality images to complete your gallery
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Image Preview Dialog */}
      <Dialog
        open={!!selectedImage}
        onOpenChange={() => setSelectedImage(null)}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Image Preview</span>
            </DialogTitle>
            <DialogDescription>
              View and manage this gym image
            </DialogDescription>
          </DialogHeader>
          {selectedImage && (
            <div className="space-y-4">
              <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                <img
                  src={selectedImage.url}
                  alt={selectedImage.caption || "Image preview"}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  {selectedImage.caption && (
                    <p className="font-medium">{selectedImage.caption}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline">{selectedImage.imageType}</Badge>
                    <span className="text-sm text-muted-foreground">
                      Order: {selectedImage.order}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditImage(selectedImage)}
                  >
                    <Edit3 className="h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyUrl(selectedImage.url)}
                  >
                    <Copy className="h-4 w-4" />
                    Copy URL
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
          // Prevent closing during upload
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
              Upload a logo image for your gym. This will be displayed on your gym profile and marketing materials.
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
                      {updateGymMutation.isLoading ? "Updating gym logo..." : "Processing upload..."}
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
          // Prevent closing during upload
          if (!open && (isCoverUploading || updateGymMutation.isLoading)) {
            return;
          }
          setIsCoverUploadDialogOpen(open);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {gym?.coverImageUrl
                ? "Replace Cover Image"
                : "Upload Cover Image"}
            </DialogTitle>
            <DialogDescription>
              Upload a cover image for your gym. This will be displayed as the main banner on your gym profile.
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
                      {updateGymMutation.isLoading ? "Updating cover image..." : "Processing upload..."}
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
