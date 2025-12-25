-- Check User Query Optimization Status
-- Run with: psql -U your_username -d your_database -f scripts/check-optimization-status.sql

\echo '=== User Table Optimization Status ==='
\echo ''

-- 1. Check table size and statistics
\echo '1. Table Statistics:'
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
    n_live_tup AS row_count,
    last_vacuum,
    last_analyze
FROM pg_stat_user_tables 
WHERE tablename = 'User';

\echo ''
\echo '2. Index Information:'
-- 2. Check indexes on User table
SELECT 
    indexname,
    indexdef,
    pg_size_pretty(pg_relation_size(indexname::regclass)) AS index_size
FROM pg_indexes 
WHERE tablename = 'User'
ORDER BY indexname;

\echo ''
\echo '3. Index Usage Statistics:'
-- 3. Check index usage
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan AS index_scans,
    idx_tup_read AS tuples_read,
    idx_tup_fetch AS tuples_fetched
FROM pg_stat_user_indexes 
WHERE tablename = 'User'
ORDER BY idx_scan DESC;

\echo ''
\echo '4. Query Plan for clerkId Lookup:'
-- 4. Show query plan for typical clerkId lookup
EXPLAIN (ANALYZE false, COSTS true, VERBOSE false, BUFFERS false)
SELECT id, "clerkId", "platformRoles", name, email 
FROM "User" 
WHERE "clerkId" = 'sample_clerk_id';

\echo ''
\echo '5. Optimization Checklist:'
\echo '   ✓ User_clerkId_key index exists (unique constraint)'
\echo '   ✗ User_clerkId_idx should NOT exist (redundant)'
\echo '   ✓ last_analyze should be recent'
\echo '   ✓ Query plan should show "Index Scan using User_clerkId_key"'
\echo ''

-- 6. Check for redundant index
\echo '6. Checking for Redundant Index:'
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'User' AND indexname = 'User_clerkId_idx')
        THEN '⚠️  WARNING: Redundant index User_clerkId_idx still exists!'
        ELSE '✅ GOOD: No redundant index found'
    END AS redundant_index_status;

\echo ''
\echo '7. Recent Query Performance (if pg_stat_statements enabled):'
-- 7. Show recent query performance (requires pg_stat_statements extension)
SELECT 
    LEFT(query, 80) AS query_preview,
    calls,
    ROUND(mean_exec_time::numeric, 2) AS avg_time_ms,
    ROUND(max_exec_time::numeric, 2) AS max_time_ms,
    ROUND(total_exec_time::numeric, 2) AS total_time_ms
FROM pg_stat_statements 
WHERE query LIKE '%User%clerkId%'
ORDER BY mean_exec_time DESC
LIMIT 5;

\echo ''
\echo '=== Optimization Recommendations ==='
\echo ''
\echo 'If query is still slow:'
\echo '  1. Run: ANALYZE "User";'
\echo '  2. Run: REINDEX INDEX CONCURRENTLY "User_clerkId_key";'
\echo '  3. Run: VACUUM ANALYZE "User";'
\echo '  4. Check connection latency: \timing'
\echo '  5. Enable pg_stat_statements for detailed query tracking'
\echo ''
