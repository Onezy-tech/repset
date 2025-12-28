-- Remove redundant index on clerkId
-- The @unique constraint already creates an index, so @@index([clerkId]) is redundant
-- This improves write performance and reduces index maintenance overhead

-- Drop the redundant index (if it exists)
DROP INDEX IF EXISTS "User_clerkId_idx";

-- The unique constraint index "User_clerkId_key" remains and is sufficient
-- for optimal query performance on clerkId lookups

-- Analyze the User table to update query planner statistics
ANALYZE "User";
