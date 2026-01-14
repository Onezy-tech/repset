-- AlterEnum
-- Add PAUSED to SubscriptionStatus enum
ALTER TYPE "SubscriptionStatus" ADD VALUE 'PAUSED';

-- AlterTable
-- Add pause-related fields to GymSubscription table
ALTER TABLE "GymSubscription" ADD COLUMN "pausedAt" TIMESTAMP(3),
ADD COLUMN "pauseReason" TEXT,
ADD COLUMN "pauseEndDate" TIMESTAMP(3);
