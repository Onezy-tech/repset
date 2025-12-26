-- Performance optimization for User.findUnique queries
-- This script addresses the 897ms query time issue

-- 1. Analyze the User table to update statistics
ANALYZE "User";

-- 2. Check if the clerkId index is being used properly
-- Run this to see the query plan:
-- EXPLAIN ANALYZE SELECT id, "clerkId", "platformRoles", name, email 
-- FROM "User" WHERE "clerkId" = 'your_clerk_id_here';

-- 3. Reindex the clerkId unique constraint to fix any bloat
REINDEX INDEX CONCURRENTLY "User_clerkId_key";

-- 4. Since we have both @unique and @@index on clerkId, the @@index is redundant
-- The @unique constraint already creates an index
-- We'll remove the redundant index in the schema

-- 5. Vacuum the User table to reclaim space and update statistics
VACUUM ANALYZE "User";

-- 6. Check for missing indexes on frequently queried fields
-- The email field is also queried frequently and has proper indexing

-- 7. Optional: If you have a large dataset, consider partial indexes
-- For example, if you frequently query active users:
-- CREATE INDEX CONCURRENTLY "User_clerkId_active_idx" 
-- ON "User" ("clerkId") WHERE "deletedAt" IS NULL;

-- 8. Monitor query performance
-- Enable query logging in PostgreSQL to track slow queries:
-- ALTER DATABASE your_database SET log_min_duration_statement = 100;
