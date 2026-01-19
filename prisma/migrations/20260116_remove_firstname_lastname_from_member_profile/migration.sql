-- Remove firstName and lastName from MemberProfile and add name, email, phone fields
-- This migration consolidates member information into the MemberProfile table

-- Step 1: Add new columns (nullable initially)
ALTER TABLE "MemberProfile" ADD COLUMN IF NOT EXISTS "name" VARCHAR(200);
ALTER TABLE "MemberProfile" ADD COLUMN IF NOT EXISTS "email" VARCHAR(255);
ALTER TABLE "MemberProfile" ADD COLUMN IF NOT EXISTS "phone" VARCHAR(20);

-- Step 2: Migrate existing data from User table to MemberProfile
UPDATE "MemberProfile" mp
SET 
  "name" = u.name,
  "email" = u.email,
  "phone" = u.phone
FROM "User" u
WHERE mp."userId" = u.id;

-- Step 3: For profiles with firstName and lastName, combine them into name if name is still null
UPDATE "MemberProfile"
SET "name" = TRIM(CONCAT(COALESCE("firstName", ''), ' ', COALESCE("lastName", '')))
WHERE "name" IS NULL AND ("firstName" IS NOT NULL OR "lastName" IS NOT NULL);

-- Step 4: Drop the old firstName and lastName columns
ALTER TABLE "MemberProfile" DROP COLUMN IF EXISTS "firstName";
ALTER TABLE "MemberProfile" DROP COLUMN IF EXISTS "lastName";
