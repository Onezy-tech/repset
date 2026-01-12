-- CreateEnum
CREATE TYPE "WhatsAppMethod" AS ENUM ('UNOFFICIAL', 'OFFICIAL');

-- CreateEnum
CREATE TYPE "TemplateCategory" AS ENUM ('UTILITY', 'MARKETING', 'AUTHENTICATION');

-- CreateEnum
CREATE TYPE "TemplateStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "MessageStatus" AS ENUM ('PENDING', 'SENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED');

-- CreateEnum
CREATE TYPE "GymEventType" AS ENUM ('MEMBERSHIP_EXPIRY', 'PAYMENT_RECEIVED', 'SUBSCRIPTION_RENEWAL', 'MEMBER_INVITATION', 'STAFF_INVITATION');

-- AlterTable
ALTER TABLE "AdminProfile" ADD COLUMN "whatsappMethod" "WhatsAppMethod" DEFAULT 'UNOFFICIAL',
ADD COLUMN "officialWhatsappWABAId" TEXT,
ADD COLUMN "officialWhatsappPhoneId" TEXT,
ADD COLUMN "officialWhatsappSystemToken" TEXT,
ADD COLUMN "officialWhatsappConnectedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "WhatsAppTemplate" (
    "id" TEXT NOT NULL,
    "adminProfileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "TemplateCategory" NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "bodyText" TEXT NOT NULL,
    "variables" JSONB NOT NULL,
    "metaTemplateId" TEXT,
    "status" "TemplateStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WhatsAppTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTrigger" (
    "id" TEXT NOT NULL,
    "gymId" TEXT NOT NULL,
    "eventType" "GymEventType" NOT NULL,
    "templateId" TEXT NOT NULL,
    "variableMapping" JSONB NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventTrigger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WhatsAppMessage" (
    "id" TEXT NOT NULL,
    "gymId" TEXT NOT NULL,
    "recipientPhone" TEXT NOT NULL,
    "templateId" TEXT,
    "messageBody" TEXT NOT NULL,
    "variables" JSONB,
    "status" "MessageStatus" NOT NULL DEFAULT 'PENDING',
    "metaMessageId" TEXT,
    "errorMessage" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "scheduledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WhatsAppMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WhatsAppTemplate_adminProfileId_status_idx" ON "WhatsAppTemplate"("adminProfileId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "WhatsAppTemplate_adminProfileId_name_key" ON "WhatsAppTemplate"("adminProfileId", "name");

-- CreateIndex
CREATE INDEX "EventTrigger_gymId_enabled_idx" ON "EventTrigger"("gymId", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "EventTrigger_gymId_eventType_key" ON "EventTrigger"("gymId", "eventType");

-- CreateIndex
CREATE INDEX "WhatsAppMessage_gymId_status_idx" ON "WhatsAppMessage"("gymId", "status");

-- CreateIndex
CREATE INDEX "WhatsAppMessage_status_scheduledAt_idx" ON "WhatsAppMessage"("status", "scheduledAt");

-- AddForeignKey
ALTER TABLE "WhatsAppTemplate" ADD CONSTRAINT "WhatsAppTemplate_adminProfileId_fkey" FOREIGN KEY ("adminProfileId") REFERENCES "AdminProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTrigger" ADD CONSTRAINT "EventTrigger_gymId_fkey" FOREIGN KEY ("gymId") REFERENCES "Gym"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTrigger" ADD CONSTRAINT "EventTrigger_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "WhatsAppTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhatsAppMessage" ADD CONSTRAINT "WhatsAppMessage_gymId_fkey" FOREIGN KEY ("gymId") REFERENCES "Gym"("id") ON DELETE CASCADE ON UPDATE CASCADE;
