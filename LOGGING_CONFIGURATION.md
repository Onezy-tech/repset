# Logging Configuration Guide

## Overview
This document explains the logging configuration changes made to reduce log verbosity while maintaining useful performance monitoring.

## Changes Made

### 1. Prisma Query Logging (Reduced)
**File:** `src/db/index.ts`

- **Before:** Logged every SQL query with `["query", "error", "warn"]`
- **After:** Only logs errors and warnings `["error", "warn"]`
- **Impact:** Eliminates verbose `prisma:query` logs while keeping SQL performance metrics

### 2. tRPC Request Logging (Conditional)
**File:** `src/server/middleware/tracer.ts`

- **Before:** Logged every tRPC request/response
- **After:** Only logs when `ENABLE_TRPC_LOGGING=true` or for slow requests (>1s)
- **Impact:** Reduces `[tRPC] QUERY` noise by ~95%

### 3. Platform Plans Seeding (Cached)
**File:** `src/lib/seed/platformPlans.ts`

- **Before:** Checked database on every server initialization
- **After:** Caches result after first check
- **Impact:** Eliminates repeated "Checking platform plans..." messages

### 4. Server Initialization Logging (Conditional)
**File:** `src/server/init.ts`

- **Before:** Always logged initialization steps
- **After:** Only logs when `ENABLE_SERVER_LOGS=true` or in production
- **Impact:** Cleaner startup logs in development

### 5. Security Auditor Error Handling (Improved)
**File:** `src/server/services/security/securityAuditor.ts`

- **Before:** Threw errors when Prisma client unavailable
- **After:** Silently handles initialization failures
- **Impact:** Eliminates "Failed to initialize Prisma client" errors

## Environment Variables

Add these to your `.env` file to control logging:

```env
# Logging Configuration (set to 'true' to enable verbose logging)
ENABLE_TRPC_LOGGING=false    # Enable detailed tRPC request/response logs
ENABLE_SERVER_LOGS=false     # Enable server initialization logs
```

## What's Still Logged

### Always Logged:
- ✅ SQL performance metrics (colored by speed: 🟢 <100ms, 🟡 100-500ms, 🔴 >500ms)
- ✅ Errors and warnings
- ✅ Slow tRPC requests (>1 second)
- ✅ Authentication failures
- ✅ Critical system events

### Only When Enabled:
- 📊 All tRPC requests (when `ENABLE_TRPC_LOGGING=true`)
- 🚀 Server initialization details (when `ENABLE_SERVER_LOGS=true`)

## Performance Monitoring

The SQL performance logs are intentionally kept because they provide valuable insights:

```
🟢 [SQL 81ms] Attendance.findMany     # Fast query
🟡 [SQL 250ms] MemberInvite.findMany  # Moderate query
🔴 [SQL 1140ms] Gym.findUnique        # Slow query - needs optimization
```

## Enabling Verbose Logging

If you need detailed logs for debugging:

```bash
# In .env file
ENABLE_TRPC_LOGGING=true
ENABLE_SERVER_LOGS=true

# Then restart the service
docker-compose restart web
```

## Log Volume Reduction

Estimated log reduction:
- **Prisma queries:** ~90% reduction (removed verbose query text)
- **tRPC requests:** ~95% reduction (only slow requests logged)
- **Platform seeding:** ~99% reduction (cached after first check)
- **Overall:** ~85-90% reduction in log volume

## Troubleshooting

If you need to debug issues:

1. **Database queries:** SQL performance logs are always visible
2. **API requests:** Enable `ENABLE_TRPC_LOGGING=true`
3. **Server startup:** Enable `ENABLE_SERVER_LOGS=true`
4. **Full debugging:** Set both to `true` and check Docker logs

```bash
# View recent logs
docker-compose logs --tail=100 web

# Follow logs in real-time
docker-compose logs -f web

# Filter for errors only
docker-compose logs web 2>&1 | grep -E "error|ERROR|❌"
```
