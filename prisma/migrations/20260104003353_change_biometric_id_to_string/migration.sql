-- AlterTable: Change biometricId from INTEGER to TEXT to support any device format
-- This allows biometric IDs to be strings, numbers, or any format depending on the device

-- Step 1: Drop the unique index on MemberProfile
DROP INDEX IF EXISTS "MemberProfile_biometricId_key";

-- Step 2: Change the column type from INTEGER to TEXT on MemberProfile
ALTER TABLE "MemberProfile" ALTER COLUMN "biometricId" TYPE TEXT USING "biometricId"::TEXT;

-- Step 3: Recreate the unique index on MemberProfile
CREATE UNIQUE INDEX "MemberProfile_biometricId_key" ON "MemberProfile"("biometricId");
