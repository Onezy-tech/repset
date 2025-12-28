-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM (
  'ATTENDANCE_CHECK_IN',
  'ATTENDANCE_CHECK_OUT',
  'PAYMENT_SUCCESS',
  'PAYMENT_FAILED',
  'CLASS_REGISTERED',
  'CLASS_CANCELLED',
  'CLASS_REMINDER',
  'MEMBERSHIP_EXPIRING',
  'MEMBERSHIP_EXPIRED',
  'STAFF_SHIFT_REMINDER',
  'ADMIN_ALERT',
  'SYSTEM_ANNOUNCEMENT',
  'NEW_MEMBER_REGISTERED',
  'PAYMENT_PENDING_APPROVAL',
  'MEMBER_ISSUE_REPORTED'
);

-- CreateEnum
CREATE TYPE "NotificationPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- AlterTable: Add new columns to existing Notification table
ALTER TABLE "Notification" 
  ADD COLUMN IF NOT EXISTS "gymId" TEXT,
  ADD COLUMN IF NOT EXISTS "type" "NotificationType",
  ADD COLUMN IF NOT EXISTS "priority" "NotificationPriority" DEFAULT 'MEDIUM',
  ADD COLUMN IF NOT EXISTS "actionData" JSONB,
  ADD COLUMN IF NOT EXISTS "metadata" JSONB,
  ADD COLUMN IF NOT EXISTS "readAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);

-- Update title column to have VARCHAR constraint
ALTER TABLE "Notification" 
  ALTER COLUMN "title" SET NOT NULL,
  ALTER COLUMN "title" TYPE VARCHAR(200);

-- Set default type for existing notifications (if any)
UPDATE "Notification" SET "type" = 'SYSTEM_ANNOUNCEMENT' WHERE "type" IS NULL;

-- Make type column NOT NULL after setting defaults
ALTER TABLE "Notification" 
  ALTER COLUMN "type" SET NOT NULL;

-- CreateTable: NotificationPreference
CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "enabledTypes" TEXT[],
    "enableToast" BOOLEAN NOT NULL DEFAULT true,
    "enablePush" BOOLEAN NOT NULL DEFAULT true,
    "quietHoursStart" INTEGER,
    "quietHoursEnd" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

-- CreateIndex: Add new indexes for Notification table
CREATE INDEX IF NOT EXISTS "Notification_userId_isRead_createdAt_idx" ON "Notification"("userId", "isRead", "createdAt");
CREATE INDEX IF NOT EXISTS "Notification_gymId_createdAt_idx" ON "Notification"("gymId", "createdAt");
CREATE INDEX IF NOT EXISTS "Notification_type_createdAt_idx" ON "Notification"("type", "createdAt");
CREATE INDEX IF NOT EXISTS "Notification_expiresAt_idx" ON "Notification"("expiresAt");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_gymId_fkey" FOREIGN KEY ("gymId") REFERENCES "Gym"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
