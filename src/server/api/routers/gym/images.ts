// src/server/api/routers/gym/images.ts

import { ApiResponse, GymImageType } from "@/types/types";
import { z } from "zod";
import { deleteFileByUrl } from "../../../services/uploadthing/fileCleanup";
import { protectedProcedure, router } from "../../trpc";

const addGymImagesInput = z.object({
    gymId: z.string(),
    images: z.array(z.object({
        url: z.string().url(),
        caption: z.string().optional(),
        imageType: z.nativeEnum(GymImageType).default(GymImageType.GALLERY),
    })),
});

const deleteGymImageInput = z.object({
    gymId: z.string(),
    imageId: z.string(),
});

const updateGymImageInput = z.object({
    gymId: z.string(),
    imageId: z.string(),
    caption: z.string().optional(),
    order: z.number().optional(),
});

export const gymImagesRouter = router({
    // Add multiple images to gym gallery
    addImages: protectedProcedure
        .input(addGymImagesInput)
        .mutation(async ({ ctx, input }) => {
            if (!ctx.user) {
                throw new Error("User not authenticated");
            }

            // Get the admin profile for the current user
            const adminProfile = await ctx.prisma.adminProfile.findUnique({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

            // Verify user has access to this gym
            const gym = await ctx.prisma.gym.findFirst({
                where: {
                    id: input.gymId,
                    OR: [
                        { creatorId: adminProfile.id },
                        {
                            admins: {
                                some: { userId: ctx.user.id }
                            }
                        }
                    ]
                }
            });

            if (!gym) {
                throw new Error("Gym not found or access denied");
            }

            // Get the current highest order for gallery images
            const lastImage = await ctx.prisma.gymImage.findFirst({
                where: {
                    gymId: input.gymId,
                    imageType: GymImageType.GALLERY,
                },
                orderBy: { order: 'desc' },
            });

            let nextOrder = (lastImage?.order || 0) + 1;
            // Create the images
            const createdImages = await Promise.all(
                input.images.map(async (image) => {
                    const gymImage = await ctx.prisma.gymImage.create({
                        data: {
                            gymId: input.gymId,
                            url: image.url,
                            caption: image.caption,
                            imageType: image.imageType,
                            order: nextOrder++,
                        },
                    });
                    return gymImage;
                })
            );

            return {
                success: true,
                data: createdImages,
                message: `${createdImages.length} image(s) added successfully`,
            } as ApiResponse<typeof createdImages>;
        }),

    // Delete a gym image
    deleteImage: protectedProcedure
        .input(deleteGymImageInput)
        .mutation(async ({ ctx, input }) => {
            if (!ctx.user) {
                throw new Error("User not authenticated");
            }

            // Get the admin profile for the current user
            const adminProfile = await ctx.prisma.adminProfile.findUnique({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

            // Verify user has access to this gym and image exists
            const image = await ctx.prisma.gymImage.findFirst({
                where: {
                    id: input.imageId,
                    gymId: input.gymId,
                    gym: {
                        OR: [
                            { creatorId: adminProfile.id },
                            {
                                admins: {
                                    some: { userId: ctx.user.id }
                                }
                            }
                        ]
                    }
                }
            });

            if (!image) {
                throw new Error("Image not found or access denied");
            }

            // Delete the image from database
            await ctx.prisma.gymImage.delete({
                where: { id: input.imageId }
            });

            // Delete the image from UploadThing in the background
            // Don't await this to avoid blocking the response
            deleteFileByUrl(image.url)
                .then(() => {
                    console.log(`Successfully deleted image from UploadThing: ${image.url}`);
                })
                .catch((error: unknown) => {
                    console.error(`Failed to delete image from UploadThing: ${image.url}`, error);
                });

            return {
                success: true,
                data: { id: input.imageId },
                message: "Image deleted successfully",
            } as ApiResponse<{ id: string }>;
        }),

    // Update gym image (caption, order)
    updateImage: protectedProcedure
        .input(updateGymImageInput)
        .mutation(async ({ ctx, input }) => {
            if (!ctx.user) {
                throw new Error("User not authenticated");
            }

            // Get the admin profile for the current user
            const adminProfile = await ctx.prisma.adminProfile.findUnique({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

            // Verify user has access to this gym and image exists
            const image = await ctx.prisma.gymImage.findFirst({
                where: {
                    id: input.imageId,
                    gymId: input.gymId,
                    gym: {
                        OR: [
                            { creatorId: adminProfile.id },
                            {
                                admins: {
                                    some: { userId: ctx.user.id }
                                }
                            }
                        ]
                    }
                }
            });

            if (!image) {
                throw new Error("Image not found or access denied");
            }

            // Update the image
            const updatedImage = await ctx.prisma.gymImage.update({
                where: { id: input.imageId },
                data: {
                    ...(input.caption !== undefined && { caption: input.caption }),
                    ...(input.order !== undefined && { order: input.order }),
                },
            });

            return {
                success: true,
                data: updatedImage,
                message: "Image updated successfully",
            } as ApiResponse<typeof updatedImage>;
        }),
});