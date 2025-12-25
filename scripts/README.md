# Database Optimization Scripts

This directory contains scripts for optimizing and monitoring database performance.

## User Query Optimization

### 1. optimize-user-queries.sql
**Purpose:** Optimize the User table and clerkId index for better query performance.

**Usage:**
```bash
psql -U your_username -d your_database -f scripts/optimize-user-queries.sql
```

**What it does:**
- Updates table statistics with ANALYZE
- Rebuilds the clerkId index with REINDEX
- Reclaims space with VACUUM
- Provides optimization recommendations

**When to run:**
- After deploying the schema changes
- When User.findUnique queries are slow
- As part of regular database maintenance (monthly)

### 2. check-optimization-status.sql
**Purpose:** Check the current optimization status of the User table.

**Usage:**
```bash
psql -U your_username -d your_database -f scripts/check-optimization-status.sql
```

**What it shows:**
- Table size and statistics
- Index information and usage
- Query execution plans
- Redundant index detection
- Recent query performance

**When to run:**
- After running optimize-user-queries.sql
- To verify optimization is working
- To troubleshoot slow queries

### 3. test-user-query-performance.ts
**Purpose:** Automated performance testing for User.findUnique queries.

**Usage:**
```bash
npx tsx scripts/test-user-query-performance.ts
```

**What it tests:**
- Cold query performance (first execution)
- Warm query performance (cached)
- Average performance over multiple queries
- Comparison with email-based queries

**Output:**
- ✅ GREEN: <50ms (Excellent)
- 🟡 YELLOW: 50-200ms (Good)
- 🔴 RED: >200ms (Needs optimization)

**When to run:**
- After deploying optimizations
- Before and after schema changes
- As part of performance regression testing

## Quick Reference

### Problem: User.findUnique is slow (>100ms)

**Solution:**
```bash
# 1. Check current status
psql -U user -d db -f scripts/check-optimization-status.sql

# 2. Apply optimizations
psql -U user -d db -f scripts/optimize-user-queries.sql

# 3. Test performance
npx tsx scripts/test-user-query-performance.ts
```

### Expected Results
- Query time: <50ms
- Index usage: User_clerkId_key
- No redundant indexes
- Recent ANALYZE timestamp

## Maintenance Schedule

### Weekly
- Monitor slow query logs
- Check cache hit rates

### Monthly
- Run check-optimization-status.sql
- Review query performance trends

### Quarterly
- Run optimize-user-queries.sql
- Update database statistics
- Review and optimize other tables

## Troubleshooting

### Query still slow after optimization?

1. **Check database connection latency:**
   ```bash
   psql -U user -d db -c "SELECT 1;" --timing
   ```

2. **Verify index is being used:**
   ```sql
   EXPLAIN ANALYZE 
   SELECT * FROM "User" WHERE "clerkId" = 'user_xxx';
   ```
   Should show: "Index Scan using User_clerkId_key"

3. **Check for table bloat:**
   ```sql
   SELECT pg_size_pretty(pg_total_relation_size('User'));
   ```

4. **Review connection pool settings:**
   - Check DATABASE_URL connection pool size
   - Consider using PgBouncer

5. **Check database location:**
   - High latency if database is in different region
   - Consider read replicas

## Additional Resources

- [QUICK_FIX_GUIDE.md](../QUICK_FIX_GUIDE.md) - Step-by-step fix guide
- [USER_QUERY_OPTIMIZATION.md](../USER_QUERY_OPTIMIZATION.md) - Detailed optimization guide
- [PERFORMANCE_FIX_SUMMARY.md](../PERFORMANCE_FIX_SUMMARY.md) - Summary of changes

## Notes

- All scripts are safe to run in production
- REINDEX CONCURRENTLY doesn't lock the table
- VACUUM ANALYZE can be run during normal operations
- Always test in staging first if possible
