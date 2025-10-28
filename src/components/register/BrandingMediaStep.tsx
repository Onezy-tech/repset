"use client";

import DragDropUpload from "@/components/ui/drag-drop-upload";
import { useUploadThing } from "@/lib/uploadthing";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";

interface BrandingMediaStepProps {
  data: {
    logoUrl: string | undefined;
    coverImageUrl: string | undefined;
    galleryImages: Array<{
      url: string;
      caption: string;
      order: number;
    }>;
  };
  onChange: (data: any) => void;
  errors?: { [key: string]: string };
  gymName?: string;
  gymId?: string;
}

export default function BrandingMediaStep({
  data,
  onChange,
  gymName,
  gymId,
}: BrandingMediaStepProps) {
  const [editingCaption, setEditingCaption] = useState<number | null>(null);
  const [captionText, setCaptionText] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  // UploadThing hooks
  const { startUpload: uploadLogo, isUploading: isUploadingLogo } =
    useUploadThing("gymLogo");
  const { startUpload: uploadCover, isUploading: isUploadingCover } =
    useUploadThing("gymCoverImage");
  const { startUpload: uploadGallery, isUploading: isUploadingGallery } =
    useUploadThing("gymGallery");

  const removeImage = (type: "logoUrl" | "coverImageUrl") => {
    onChange({ [type]: undefined });
  };

  const removeGalleryImage = (index: number) => {
    const newGallery = data.galleryImages.filter((_, i) => i !== index);
    onChange({ galleryImages: newGallery });
  };

  const updateGalleryImage = (index: number, updates: any) => {
    const newGallery = [...data.galleryImages];
    newGallery[index] = { ...newGallery[index], ...updates };
    onChange({ galleryImages: newGallery });
  };

  const startEditingCaption = (index: number) => {
    setEditingCaption(index);
    setCaptionText(data.galleryImages[index]?.caption || "");
  };

  const saveCaption = () => {
    if (editingCaption !== null) {
      updateGalleryImage(editingCaption, { caption: captionText });
      setEditingCaption(null);
      setCaptionText("");
    }
  };

  // File validation helper
  const validateFile = (file: File | undefined, maxSize: number, type: string) => {
    if (!file) {
      toast.error(`${type} file is required`);
      return false;
    }

    if (!file.type.startsWith("image/")) {
      toast.error(`${type} must be an image file`);
      return false;
    }

    if (file.size > maxSize * 1024 * 1024) {
      toast.error(`${type} must be smaller than ${maxSize}MB`);
      return false;
    }

    return true;
  };

  // File upload handlers
  const handleLogoUpload = async (files: File[]) => {
    if (files.length > 0) {
      const file = files[0];
      if (file && validateFile(file, 4, "Logo")) {
        setUploadingLogo(true);
        toast.info("Uploading logo...");

        try {
          const res = await uploadLogo([file], { gymName, gymId });
          if (res?.[0]) {
            onChange({ logoUrl: res[0].url });
            toast.success("Logo uploaded successfully!");
          }
        } catch (error: any) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Logo upload error:", error);
          toast.error(
            `Logo upload failed: ${error.message || "Unknown error"}`
          );
        } finally {
          setUploadingLogo(false);
        }
      }
    }
  };

  const handleCoverUpload = async (files: File[]) => {
    if (files.length > 0) {
      const file = files[0];
      if (file && validateFile(file, 8, "Cover image")) {
        setUploadingCover(true);
        toast.info("Uploading cover image...");

        try {
          const res = await uploadCover([file], { gymName, gymId });
          if (res?.[0]) {
            onChange({ coverImageUrl: res[0].url });
            toast.success("Cover image uploaded successfully!");
          }
        } catch (error: any) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Cover upload error:", error);
          toast.error(
            `Cover image upload failed: ${error.message || "Unknown error"}`
          );
        } finally {
          setUploadingCover(false);
        }
      }
    }
  };

  const handleGalleryUpload = async (files: File[]) => {
    if (files.length > 0) {
      // Validate all files
      const validFiles = files.filter((file) =>
        validateFile(file, 8, "Gallery image")
      );

      if (validFiles.length > 0) {
        // Check if adding these files would exceed the limit
        const totalImages = data.galleryImages.length + validFiles.length;
        if (totalImages > 10) {
          toast.error(
            `You can only upload up to 10 gallery images. You currently have ${data.galleryImages.length} images.`
          );
          return;
        }

        setUploadingGallery(true);
        toast.info("Uploading gallery images...");

        try {
          const res = await uploadGallery(validFiles, { gymName, gymId });
          if (res && res.length > 0) {
            const newImages = res.map((file, index) => ({
              url: file.ufsUrl,
              caption: "",
              order: data.galleryImages.length + index,
            }));
            onChange({ galleryImages: [...data.galleryImages, ...newImages] });
            toast.success(`${res.length} image(s) uploaded successfully!`);
          }
        } catch (error: any) {
          process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Gallery upload error:", error);
          toast.error(
            `Gallery upload failed: ${error.message || "Unknown error"}`
          );
        } finally {
          setUploadingGallery(false);
        }
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="space-y-8"
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-black text-white mb-2">
          Branding & Media
        </h2>
        <p className="text-gray-400">
          Upload your gym's logo, cover image, and gallery photos
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Logo Upload */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="space-y-4"
        >
          <label className="block text-white font-bold mb-2">
            Gym Logo
            <span className="text-gray-400 font-normal text-sm ml-2">
              (Recommended: 400x400px)
            </span>
          </label>

          {data.logoUrl ? (
            <div className="relative border-2 border-green-500/50 bg-green-500/10 rounded-xl p-4">
              <img
                src={data.logoUrl}
                alt="Logo preview"
                className="w-full h-32 object-contain rounded-lg"
              />
              <div className="absolute top-2 right-2">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => removeImage("logoUrl")}
                  className="w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center"
                >
                  <i className="ri-delete-bin-line text-sm"></i>
                </motion.button>
              </div>
              <div className="text-center mt-2">
                <p className="text-green-400 text-sm">
                  Logo uploaded successfully
                </p>
              </div>
            </div>
          ) : (
            <DragDropUpload
              onFilesSelected={handleLogoUpload}
              accept="image/*"
              maxFiles={1}
              maxSize={4}
              disabled={uploadingLogo || isUploadingLogo}
              uploading={uploadingLogo || isUploadingLogo}
            >
              <div className="text-center">
                <i className="ri-image-add-line text-4xl text-gray-400 mb-4"></i>
                <p className="text-white font-medium mb-1">Upload Logo</p>
                <p className="text-gray-400 text-sm mb-4">
                  Drag & drop or click to browse
                </p>
                <div
                  className={`inline-flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors ${uploadingLogo || isUploadingLogo ? "opacity-50" : ""
                    }`}
                >
                  {uploadingLogo || isUploadingLogo ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <i className="ri-upload-line"></i>
                      Choose File
                    </>
                  )}
                </div>
                <p className="text-gray-500 text-xs mt-2">PNG, JPG up to 4MB</p>
              </div>
            </DragDropUpload>
          )}
        </motion.div>

        {/* Cover Image Upload */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="space-y-4"
        >
          <label className="block text-white font-bold mb-2">
            Cover Image
            <span className="text-gray-400 font-normal text-sm ml-2">
              (Recommended: 1200x600px)
            </span>
          </label>

          {data.coverImageUrl ? (
            <div className="relative border-2 border-green-500/50 bg-green-500/10 rounded-xl p-4">
              <img
                src={data.coverImageUrl}
                alt="Cover preview"
                className="w-full h-32 object-cover rounded-lg"
              />
              <div className="absolute top-2 right-2">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => removeImage("coverImageUrl")}
                  className="w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center"
                >
                  <i className="ri-delete-bin-line text-sm"></i>
                </motion.button>
              </div>
              <div className="text-center mt-2">
                <p className="text-green-400 text-sm">
                  Cover image uploaded successfully
                </p>
              </div>
            </div>
          ) : (
            <DragDropUpload
              onFilesSelected={handleCoverUpload}
              accept="image/*"
              maxFiles={1}
              maxSize={8}
              disabled={uploadingCover || isUploadingCover}
              uploading={uploadingCover || isUploadingCover}
            >
              <div className="text-center">
                <i className="ri-landscape-line text-4xl text-gray-400 mb-4"></i>
                <p className="text-white font-medium mb-1">
                  Upload Cover Image
                </p>
                <p className="text-gray-400 text-sm mb-4">
                  Drag & drop or click to browse
                </p>
                <div
                  className={`inline-flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors ${uploadingCover || isUploadingCover ? "opacity-50" : ""
                    }`}
                >
                  {uploadingCover || isUploadingCover ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <i className="ri-upload-line"></i>
                      Choose File
                    </>
                  )}
                </div>
                <p className="text-gray-500 text-xs mt-2">PNG, JPG up to 8MB</p>
              </div>
            </DragDropUpload>
          )}
        </motion.div>
      </div>

      {/* Gallery Upload */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="space-y-4"
      >
        <label className="block text-white font-bold mb-2">
          Photo Gallery
          <span className="text-gray-400 font-normal text-sm ml-2">
            (Optional - showcase your gym)
          </span>
        </label>

        <DragDropUpload
          onFilesSelected={handleGalleryUpload}
          accept="image/*"
          multiple={true}
          maxFiles={10}
          maxSize={8}
          disabled={uploadingGallery || isUploadingGallery}
          uploading={uploadingGallery || isUploadingGallery}
        >
          <div className="text-center">
            <i className="ri-gallery-line text-4xl text-gray-400 mb-4"></i>
            <p className="text-white font-medium mb-1">Add Gallery Images</p>
            <p className="text-gray-400 text-sm mb-4">
              Drag & drop multiple images or click to browse
            </p>
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors ${uploadingGallery || isUploadingGallery ? "opacity-50" : ""
                }`}
            >
              {uploadingGallery || isUploadingGallery ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <i className="ri-upload-line"></i>
                  Add Images
                </>
              )}
            </div>
            <p className="text-gray-500 text-xs mt-2">
              PNG, JPG up to 8MB each (max 10 images)
            </p>
          </div>
        </DragDropUpload>
      </motion.div>

      {/* Gallery Grid */}
      <AnimatePresence>
        {data.galleryImages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4"
          >
            <h3 className="text-white font-bold flex items-center gap-2">
              <i className="ri-gallery-fill text-red-400"></i>
              Gallery Images ({data.galleryImages.length})
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.galleryImages.map((image, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="relative bg-gray-800/30 rounded-xl border border-gray-700/50"
                >
                  <div className="aspect-video relative">
                    <img
                      src={image.url}
                      alt={`Gallery image ${index + 1}`}
                      className="w-full h-full object-cover rounded-t-xl"
                    />

                    <div className="absolute top-2 right-2">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => removeGalleryImage(index)}
                        className="w-7 h-7 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center"
                      >
                        <i className="ri-delete-bin-line text-xs"></i>
                      </motion.button>
                    </div>
                  </div>

                  <div className="p-3">
                    {editingCaption === index ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={captionText}
                          onChange={(e) => setCaptionText(e.target.value)}
                          placeholder="Add caption..."
                          className="flex-1 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm focus:outline-none focus:border-red-500"
                          autoFocus
                        />
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={saveCaption}
                          className="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-sm"
                        >
                          <i className="ri-check-line"></i>
                        </motion.button>
                      </div>
                    ) : (
                      <div
                        className="cursor-pointer"
                        onClick={() => startEditingCaption(index)}
                      >
                        <p className="text-gray-300 text-sm">
                          {image.caption || "Click to add caption..."}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Media Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="bg-gray-800/30 border border-gray-700/50 rounded-xl p-6"
      >
        <h3 className="text-white font-bold mb-4 flex items-center gap-2">
          <i className="ri-file-list-line text-red-400"></i>
          Media Summary
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="text-center">
            <div
              className={`text-2xl font-black ${data.logoUrl ? "text-green-400" : "text-gray-500"
                }`}
            >
              {data.logoUrl ? "1" : "0"}
            </div>
            <div className="text-gray-400 text-sm">Logo</div>
          </div>
          <div className="text-center">
            <div
              className={`text-2xl font-black ${data.coverImageUrl ? "text-green-400" : "text-gray-500"
                }`}
            >
              {data.coverImageUrl ? "1" : "0"}
            </div>
            <div className="text-gray-400 text-sm">Cover Image</div>
          </div>
          <div className="text-center">
            <div
              className={`text-2xl font-black ${data.galleryImages.length > 0
                ? "text-blue-400"
                : "text-gray-500"
                }`}
            >
              {data.galleryImages.length}
            </div>
            <div className="text-gray-400 text-sm">Gallery Images</div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
