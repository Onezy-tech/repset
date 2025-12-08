# 🚀 Tracing Quick Reference

## Start Tracing
```bash
npm run dev
```
That's it! Tracing is automatic.

## Reading the Logs

### API Calls
```
🟢 [tRPC] QUERY    endpoint.name    => 142ms | User: abc12345 | Req: xyz98765
```
- **🟢 Green**: Fast (< 500ms)
- **🟡 Yellow**: Moderate (500-1000ms)  
- **🔴 Red**: Slow (> 1000ms) ⚠️ **Fix this!**

### SQL Queries
```
🟢 [SQL 45ms] Member.findMany
```
- Shows model and action
- Same color coding as API calls

### Errors
```
❌ [tRPC] ERROR in endpoint.name after 912ms | Code: BAD_REQUEST
   └─ Message: Error details here
```

## Common Issues & Fixes

### 🔴 Slow Endpoint
**Problem:**
```
🔴 [tRPC] QUERY member.list => 1234ms
```

**Check SQL:**
```
🔴 [SQL 823ms] Member.findMany
```

**Fix:** Add database index or optimize query

### N+1 Query Problem
**Problem:**
```
🟢 [SQL 12ms] Member.findMany
🟢 [SQL 8ms] Subscription.findFirst
🟢 [SQL 9ms] Subscription.findFirst
🟢 [SQL 7ms] Subscription.findFirst
... (repeated 100 times)
```

**Fix:** Use `include` in Prisma
```typescript
// Before (N+1)
const members = await prisma.member.findMany({ where: { gymId } });
for (const member of members) {
  member.subscription = await prisma.subscription.findFirst({
    where: { memberId: member.id }
  });
}

// After (optimized)
const members = await prisma.member.findMany({
  where: { gymId },
  include: { subscription: true }
});
```

## Filter Logs

```bash
# Only slow requests
npm run dev 2>&1 | grep "🔴"

# Only errors
npm run dev 2>&1 | grep "❌"

# Specific endpoint
npm run dev 2>&1 | grep "member.list"

# SQL queries only
npm run dev 2>&1 | grep "\[SQL"
```

## Files to Check

- `src/server/middleware/tracer.ts` - tRPC tracer
- `src/db/index.ts` - SQL tracer
- `src/server/trpc.ts` - Integration point

## Disable Tracing

### Disable tRPC tracing:
In `src/server/trpc.ts`:
```typescript
// Comment out tracerMiddleware
export const publicProcedure = t.procedure; // .use(tracerMiddleware);
```

### Disable SQL tracing:
In `src/db/index.ts`:
```typescript
// Remove or comment out the $use middleware
```

## Full Documentation

- **Setup:** `TRACING_SETUP.md`
- **Testing:** `TEST_TRACING.md`
- **Summary:** `TRACING_IMPLEMENTATION_SUMMARY.md`

---

**Happy tracing!** 🔍
