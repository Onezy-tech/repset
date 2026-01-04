-- AlterTable: Change biometricId from INTEGER to TEXT to support any device format
-- This allows biometric IDs to be strings, numbers, or any format depending on the device

-- Step 1: Drop the unique index
DROP INDEX IF EXISTS "User_biometricId_key";

-- Step 2: Change the column type from INTEGER to TEXT
ALTER TABLE "User" ALTER COLUMN "biometricId" TYPE TEXT USING "biometricId"::TEXT;

-- Step 3: Recreate the unique index
CREATE UNIQUE INDEX "User_biometricId_key" ON "User"("biometricId");
