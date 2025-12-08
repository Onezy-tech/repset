# 📊 Example Tracing Output

## What You'll See in Your Console

### Typical Application Flow

```
🟢 [tRPC] QUERY    user.getCurrentUser                  => 45ms  | User: a1b2c3d4 | Req: x9y8z7w6
🟢 [SQL 12ms] User.findUnique
🟢 [SQL 8ms] UserRole.findMany

🟢 [tRPC] QUERY    gym.list                             => 89ms  | User: a1b2c3d4 | Req: x9y8z7w6
🟢 [SQL 34ms] Gym.findMany
🟢 [SQL 23ms] UserRole.findMany

🟢 [tRPC] QUERY    gym.getDashboard                     => 142ms | User: a1b2c3d4 | Req: x9y8z7w6
🟢 [SQL 45ms] Gym.findUnique
🟢 [SQL 67ms] Member.count
🟢 [SQL 30ms] Subscription.count

🟡 [tRPC] QUERY    member.list                          => 567ms | User: a1b2c3d4 | Req: x9y8z7w6
🟡 [SQL 234ms] Member.findMany
🟢 [SQL 89ms] Subscription.findMany
🟡 [SQL 156ms] Payment.findMany

🔴 [tRPC] QUERY    attendance.getOverview               => 1234ms | User: a1b2c3d4 | Req: x9y8z7w6
🔴 [SQL 823ms] Attendance.findMany
🟡 [SQL 234ms] Member.findMany
🟡 [SQL 177ms] Attendance.groupBy

🟢 [tRPC] MUTATION subscription.create                  => 234ms | User: a1b2c3d4 | Req: x9y8z7w6
🟢 [SQL 45ms] Subscription.create
🟢 [SQL 67ms] Member.update
🟢 [SQL 34ms] Payment.create
```

### Error Example

```
❌ [tRPC] ERROR in razorpay.callback after 912ms | Code: BAD_REQUEST | User: a1b2c3d4 | Req: x9y8z7w6
   └─ Message: Invalid payment signature

❌ [tRPC] ERROR in member.create after 156ms | Code: CONFLICT | User: a1b2c3d4 | Req: x9y8z7w6
   └─ Message: Member with this email already exists

❌ [tRPC] ERROR in subscription.update after 234ms | Code: FORBIDDEN | User: a1b2c3d4 | Req: x9y8z7w6
   └─ Message: Insufficient permissions to modify subscription
```

### N+1 Query Problem (Bad)

```
🟢 [SQL 45ms] Member.findMany
🟢 [SQL 12ms] Subscription.findFirst
🟢 [SQL 11ms] Subscription.findFirst
🟢 [SQL 13ms] Subscription.findFirst
🟢 [SQL 12ms] Subscription.findFirst
🟢 [SQL 11ms] Subscription.findFirst
🟢 [SQL 12ms] Subscription.findFirst
🟢 [SQL 13ms] Subscription.findFirst
🟢 [SQL 11ms] Subscription.findFirst
... (repeated 100 times)
🔴 [tRPC] QUERY    member.list                          => 1456ms | User: a1b2c3d4 | Req: x9y8z7w6
```

**Problem:** Making 100+ individual queries instead of one

### After Optimization (Good)

```
🟢 [SQL 67ms] Member.findMany
🟢 [tRPC] QUERY    member.list                          => 89ms | User: a1b2c3d4 | Req: x9y8z7w6
```

**Solution:** Used Prisma's `include` to fetch related data in one query

### Slow Query Example

```
🔴 [SQL 1523ms] Attendance.findMany
🔴 [tRPC] QUERY    attendance.getOverview               => 1678ms | User: a1b2c3d4 | Req: x9y8z7w6
```

**Problem:** Missing database index on frequently queried columns

**Solution:** Add index to `Attendance` table:
```prisma
model Attendance {
  // ... fields
  @@index([gymId, date])
}
```

### After Adding Index

```
🟢 [SQL 45ms] Attendance.findMany
🟢 [tRPC] QUERY    attendance.getOverview               => 89ms | User: a1b2c3d4 | Req: x9y8z7w6
```

## Real-World Scenarios

### Scenario 1: Dashboard Loading

**Before Optimization:**
```
🔴 [SQL 823ms] Member.findMany
🟡 [SQL 234ms] Subscription.findMany
🟡 [SQL 189ms] Payment.findMany
🟡 [SQL 156ms] Attendance.findMany
🔴 [tRPC] QUERY    gym.getDashboard                     => 1456ms | User: a1b2c3d4 | Req: x9y8z7w6
```

**After Optimization:**
```
🟢 [SQL 89ms] Gym.findUnique (with includes)
🟢 [tRPC] QUERY    gym.getDashboard                     => 142ms | User: a1b2c3d4 | Req: x9y8z7w6
```

### Scenario 2: Member List with Subscriptions

**Before (N+1 Problem):**
```
🟢 [SQL 45ms] Member.findMany
🟢 [SQL 12ms] Subscription.findFirst
🟢 [SQL 11ms] Subscription.findFirst
... (100 times)
🔴 [tRPC] QUERY    member.list                          => 1234ms | User: a1b2c3d4 | Req: x9y8z7w6
```

**After (Optimized):**
```
🟢 [SQL 67ms] Member.findMany (with subscription include)
🟢 [tRPC] QUERY    member.list                          => 89ms | User: a1b2c3d4 | Req: x9y8z7w6
```

### Scenario 3: Payment Processing

**Normal Flow:**
```
🟢 [SQL 23ms] Payment.findUnique
🟢 [SQL 34ms] Subscription.findUnique
🟢 [SQL 45ms] Member.findUnique
🟢 [SQL 56ms] Payment.update
🟢 [SQL 67ms] Subscription.update
🟢 [tRPC] MUTATION razorpay.callback                    => 289ms | User: a1b2c3d4 | Req: x9y8z7w6
```

**Error Flow:**
```
🟢 [SQL 23ms] Payment.findUnique
❌ [tRPC] ERROR in razorpay.callback after 45ms | Code: NOT_FOUND | User: a1b2c3d4 | Req: x9y8z7w6
   └─ Message: Payment not found
```

## How to Read the Logs

1. **Look for 🔴 Red** - These need immediate attention
2. **Check 🟡 Yellow** - These should be optimized when possible
3. **Watch for patterns** - Multiple similar queries = N+1 problem
4. **Correlate SQL with API** - See which queries make endpoints slow
5. **Track request IDs** - Follow a single request through the system

## Tips

- **Focus on red first** - Biggest impact on user experience
- **Fix N+1 queries** - Often the easiest wins
- **Add indexes** - For frequently queried columns
- **Use includes** - Fetch related data in one query
- **Monitor trends** - Is performance getting worse over time?

---

**This is what production-grade observability looks like!** 🎯
