# Testing the Tracing System

## Quick Test

1. **Start your development server:**
   ```bash
   npm run dev
   ```

2. **Make some API calls** through your application (login, view dashboard, etc.)

3. **Check your terminal** - you should see logs like:

   ```
   🟢 [tRPC] QUERY    user.getCurrentUser                  => 45ms  | User: abc12345 | Req: xyz98765
   🟢 [SQL 12ms] User.findUnique
   🟢 [tRPC] QUERY    gym.list                             => 89ms  | User: abc12345 | Req: xyz98765
   🟢 [SQL 34ms] Gym.findMany
   🟡 [tRPC] QUERY    member.list                          => 567ms | User: abc12345 | Req: xyz98765
   🟡 [SQL 234ms] Member.findMany
   🔴 [tRPC] QUERY    attendance.getOverview               => 1234ms | User: abc12345 | Req: xyz98765
   🔴 [SQL 823ms] Attendance.findMany
   ```

## What to Look For

### Performance Indicators
- 🟢 **Green** (< 500ms): Good performance
- 🟡 **Yellow** (500-1000ms): Could be optimized
- 🔴 **Red** (> 1000ms): Needs immediate attention

### Common Issues to Identify

1. **N+1 Query Problem**
   ```
   🟢 [SQL 12ms] Member.findMany
   🟢 [SQL 8ms] Subscription.findUnique
   🟢 [SQL 9ms] Subscription.findUnique
   🟢 [SQL 7ms] Subscription.findUnique
   🟢 [SQL 8ms] Subscription.findUnique
   ... (repeated many times)
   ```
   **Fix:** Use Prisma's `include` or `select` to fetch related data in one query

2. **Slow Queries**
   ```
   🔴 [SQL 1523ms] Attendance.findMany
   ```
   **Fix:** Add database indexes, optimize query conditions

3. **Multiple Sequential Queries**
   ```
   🟢 [SQL 45ms] Gym.findUnique
   🟢 [SQL 67ms] Member.findMany
   🟢 [SQL 89ms] Subscription.findMany
   🟢 [tRPC] QUERY gym.getDashboard => 234ms
   ```
   **Fix:** Combine queries or use transactions

## Example Refactoring Workflow

### Before:
```typescript
// Slow endpoint with N+1 problem
const members = await prisma.member.findMany({ where: { gymId } });
for (const member of members) {
  member.subscription = await prisma.subscription.findFirst({
    where: { memberId: member.id }
  });
}
```

**Logs:**
```
🟢 [SQL 45ms] Member.findMany
🟢 [SQL 12ms] Subscription.findFirst
🟢 [SQL 11ms] Subscription.findFirst
... (100 times)
🔴 [tRPC] QUERY member.list => 1234ms
```

### After:
```typescript
// Optimized with include
const members = await prisma.member.findMany({
  where: { gymId },
  include: { subscription: true }
});
```

**Logs:**
```
🟢 [SQL 67ms] Member.findMany
🟢 [tRPC] QUERY member.list => 89ms
```

## Filtering Logs

### Show only slow requests:
```bash
npm run dev 2>&1 | grep "🔴"
```

### Show only errors:
```bash
npm run dev 2>&1 | grep "❌"
```

### Show specific endpoint:
```bash
npm run dev 2>&1 | grep "member.list"
```

### Show SQL queries only:
```bash
npm run dev 2>&1 | grep "\[SQL"
```

## Next Steps

1. ✅ Verify tracing is working
2. 📊 Identify slow endpoints (🔴 red indicators)
3. 🔍 Analyze SQL queries for those endpoints
4. ⚡ Refactor and optimize
5. ✅ Verify improvements

---

**The tracing system is now active!** Every API call and database query will be logged automatically.
