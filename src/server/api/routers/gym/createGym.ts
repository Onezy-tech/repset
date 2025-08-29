// src/server/routers/gym/createGym.ts
import { TRPCError } from "@trpc/server";
import { createGym } from "@/server/services/gym";
import { createTRPCRouter, protectedProcedure } from "../../trpc";
import { createGymInput } from "./gymSchema";
import { ApiResponse } from "@/types/types";
import { AuthenticationError, withServerErrorHandling } from "@/lib/errors";

export const createGymRouter = createTRPCRouter({
  createGym: protectedProcedure
    .input(createGymInput)
    .mutation(async ({ ctx, input }) => {
      return await withServerErrorHandling(async () => {
        console.log("Creating gym with input:", {
          name: input.name,
          address: input.address,
          hasLogo: !!input.logoUrl,
          hasCover: !!input.coverImageUrl,
          galleryCount: input.galleryImages?.length || 0,
          amenitiesCount: input.amenities?.length || 0,
          workingHoursCount: input.workingHours?.length || 0,
        });
        console.log("User context:", { userId: ctx.user?.id });
        
        if (!ctx.user) {
          throw new AuthenticationError("User not authenticated", {
            requestId: ctx.requestId,
            context: { operation: "createGym" }
          });
        }
        
        // Additional validation
        if (!input.name?.trim()) {
          throw new TRPCError({ 
            code: "BAD_REQUEST", 
            message: "Gym name is required" 
          });
        }
        
        if (!input.address?.trim()) {
          throw new TRPCError({ 
            code: "BAD_REQUEST", 
            message: "Address is required" 
          });
        }
        
        const gym = await createGym(
          { prisma: ctx.prisma, user: { id: ctx.user.id } },
          input
        );
        
        console.log("Gym created successfully:", { 
          gymId: gym.id, 
          name: gym.name,
          slug: gym.slug 
        });
        
        return {
          success: true,
          data: gym,
          message: "Gym registered successfully! Your gym is now pending approval.",
        } as ApiResponse<typeof gym>;
      }, {
        requestId: ctx.requestId,
        userId: ctx.user?.id,
        path: "gym.create.createGym",
      });
    }),
});
