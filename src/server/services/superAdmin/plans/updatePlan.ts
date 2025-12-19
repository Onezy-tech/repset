import {  PlatformPlanStatus, PrismaClient  } from "@/lib/prisma/generated/client";
import { TRPCError } from '@trpc/server';
import { razorpayService } from '../../razorpay/razorpayService';

export interface UpdatePlatformPlanInput {
  id: string;
  name?: string;
  description?: string;
  price?: number;
  duration?: number;
  trialDuration?: number;
  gymLimit?: number;
  features?: string[];
  status?: PlatformPlanStatus;
  razorpayPlanId?: string;
}

export async function updatePlatformPlan(
  ctx: { prisma: PrismaClient },
  input: UpdatePlatformPlanInput
) {
  const { prisma } = ctx;
  const { id, ...updateData } = input;

  try {
    // Check if plan exists
    const existingPlan = await prisma.platformPlan.findUnique({
      where: { id },
    });

    if (!existingPlan) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Platform plan not found',
      });
    }

    // Check if name is unique (if being updated)
    if (updateData.name && updateData.name !== existingPlan.name) {
      const nameExists = await prisma.platformPlan.findFirst({
        where: {
          name: updateData.name,
          id: { not: id },
        },
      });

      if (nameExists) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'A platform plan with this name already exists',
        });
      }
    }

    // If plan has Razorpay integration, update it there too
    let newRazorpayPlanId = existingPlan.razorpayPlanId;
    
    if (existingPlan.razorpayPlanId && (updateData.name || updateData.description || updateData.price)) {
      try {
        const razorpayUpdateData: any = {
          name: updateData.name,
          description: updateData.description,
          notes: {
            platformPlanId: id,
            lastUpdated: new Date().toISOString(),
          }
        };
        
        // Add amount if price is being updated (convert to paise)
        if (updateData.price !== undefined) {
          razorpayUpdateData.amount = Math.round(updateData.price * 100);
        }
        
        const razorpayResult = await razorpayService.updatePlan(existingPlan.razorpayPlanId, razorpayUpdateData);
        
        // If a new plan was created due to price changes, update the reference
        if (razorpayResult.oldPlanId && razorpayResult.id !== existingPlan.razorpayPlanId) {
          newRazorpayPlanId = razorpayResult.id;
          console.log(`Plan ${id}: Updated Razorpay plan from ${razorpayResult.oldPlanId} to ${razorpayResult.id}`);
        }
        
      } catch (razorpayError) {
        process.env.NODE_ENV === "development" && console.error('Failed to update Razorpay plan:', razorpayError);
        // Continue with database update even if Razorpay update fails
        // Log the issue for manual resolution
        console.warn(`Plan ${id}: Razorpay update failed, database will be updated but Razorpay sync is required`);
      }
    }

    // Update the plan (include new Razorpay plan ID if it changed)
    const finalUpdateData = {
      ...updateData,
      ...(newRazorpayPlanId && newRazorpayPlanId !== existingPlan.razorpayPlanId && {
        razorpayPlanId: newRazorpayPlanId
      })
    };
    
    const updatedPlan = await prisma.platformPlan.update({
      where: { id },
      data: finalUpdateData,
      include: {
        _count: {
          select: {
            subscriptions: {
              where: {
                status: 'ACTIVE',
              },
            },
          },
        },
      },
    });

    // Calculate metrics for response
    const activeSubscriptions = updatedPlan._count.subscriptions;
    const totalRevenue = activeSubscriptions * updatedPlan.price.toNumber();

    return {
      ...updatedPlan,
      price: updatedPlan.price.toNumber(),
      activeSubscriptions,
      totalRevenue,
      isPopular: false, // Will be calculated when fetching all plans
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error updating platform plan:', error);

    if (error instanceof TRPCError) {
      throw error;
    }

    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to update platform plan',
    });
  }
}
