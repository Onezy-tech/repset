-- Add indexes to improve activity feed query performance
-- Run this SQL directly on your database or use: npx prisma migrate dev --name add_activity_feed_indexes

-- Index for GymSubscription queries filtering by planId and ordering by createdAt
CREATE INDEX IF NOT EXISTS "GymSubscription_planId_createdAt_idx" ON "GymSubscription"("planId", "createdAt");

-- Index for Payment queries filtering by gymId, planScope, status and ordering by createdAt
CREATE INDEX IF NOT EXISTS "Payment_gymId_planScope_status_createdAt_idx" ON "Payment"("gymId", "planScope", "status", "createdAt");

-- Verify indexes were created
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename IN ('GymSubscription', 'Payment', 'Attendance')
ORDER BY tablename, indexname;
