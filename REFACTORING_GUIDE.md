# 🔧 Refactoring Guide Using Tracing Data

## Step-by-Step Refactoring Process

### Step 1: Identify Slow Endpoints

Run your app and look for 🔴 red indicators:

```bash
npm run dev 2>&1 | grep "🔴"
```

Output:
```
🔴 [tRPC] QUERY    member.list                          => 1234ms
🔴 [tRPC] QUERY    attendance.getOverview               => 1456ms
🔴 [tRPC] QUERY    subscription.getActive               => 1678ms
```

### Step 2: Analyze SQL Queries

For each slow endpoint, check the SQL queries:

```
🔴 [tRPC] QUERY    member.list                          => 1234ms
🟢 [SQL 45ms] Member.findMany
🟢 [SQL 12ms] Subscription.findFirst
🟢 [SQL 11ms] Subscription.findFirst
🟢 [SQL 13ms] Subscription.findFirst
... (repeated 100 times)
```

**Diagnosis:** N+1 query problem

### Step 3: Fix the Issue

#### Problem Type 1: N+1 Queries

**Before:**
```typescript
// src/server/api/routers/member.ts
export const memberRouter = router({
  list: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      const members = await ctx.prisma.member.findMany({
        where: { gymId: input.gymId }
      });

      // N+1 problem: One query per member
      for (const member of members) {
        member.subscription = await ctx.prisma.subscription.findFirst({
          where: { memberId: member.id }
        });
      }

      return members;
    }),
});
```

**After:**
```typescript
export const memberRouter = router({
  list: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Fixed: Single query with include
      const members = await ctx.prisma.member.findMany({
        where: { gymId: input.gymId },
        include: {
          subscription: true,
          // Include other relations as needed
        }
      });

      return members;
    }),
});
```

**Result:**
```
🟢 [SQL 67ms] Member.findMany
🟢 [tRPC] QUERY    member.list                          => 89ms
```

#### Problem Type 2: Missing Database Index

**Before:**
```
🔴 [SQL 1523ms] Attendance.findMany
🔴 [tRPC] QUERY    attendance.getOverview               => 1678ms
```

**Fix:** Add index to Prisma schema:
```prisma
// prisma/schema.prisma
model Attendance {
  id        String   @id @default(cuid())
  gymId     String
  memberId  String
  date      DateTime
  checkIn   DateTime
  checkOut  DateTime?
  
  gym       Gym      @relation(fields: [gymId], references: [id])
  member    Member   @relation(fields: [memberId], references: [id])
  
  // Add indexes for frequently queried columns
  @@index([gymId, date])
  @@index([memberId, date])
  @@index([gymId, memberId, date])
}
```

Run migration:
```bash
npx prisma migrate dev --name add_attendance_indexes
```

**Result:**
```
🟢 [SQL 45ms] Attendance.findMany
🟢 [tRPC] QUERY    attendance.getOverview               => 89ms
```

#### Problem Type 3: Multiple Sequential Queries

**Before:**
```typescript
// src/server/api/routers/gym.ts
export const gymRouter = router({
  getDashboard: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      const gym = await ctx.prisma.gym.findUnique({
        where: { id: input.gymId }
      });

      const memberCount = await ctx.prisma.member.count({
        where: { gymId: input.gymId }
      });

      const activeSubscriptions = await ctx.prisma.subscription.count({
        where: { 
          member: { gymId: input.gymId },
          status: 'ACTIVE'
        }
      });

      const recentPayments = await ctx.prisma.payment.findMany({
        where: { 
          subscription: { member: { gymId: input.gymId } }
        },
        take: 10,
        orderBy: { createdAt: 'desc' }
      });

      return {
        gym,
        memberCount,
        activeSubscriptions,
        recentPayments
      };
    }),
});
```

**Logs:**
```
🟢 [SQL 45ms] Gym.findUnique
🟢 [SQL 67ms] Member.count
🟢 [SQL 89ms] Subscription.count
🟡 [SQL 123ms] Payment.findMany
🟡 [tRPC] QUERY    gym.getDashboard                     => 567ms
```

**After (Optimized with Parallel Queries):**
```typescript
export const gymRouter = router({
  getDashboard: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Execute all queries in parallel
      const [gym, memberCount, activeSubscriptions, recentPayments] = 
        await Promise.all([
          ctx.prisma.gym.findUnique({
            where: { id: input.gymId }
          }),
          ctx.prisma.member.count({
            where: { gymId: input.gymId }
          }),
          ctx.prisma.subscription.count({
            where: { 
              member: { gymId: input.gymId },
              status: 'ACTIVE'
            }
          }),
          ctx.prisma.payment.findMany({
            where: { 
              subscription: { member: { gymId: input.gymId } }
            },
            take: 10,
            orderBy: { createdAt: 'desc' }
          })
        ]);

      return {
        gym,
        memberCount,
        activeSubscriptions,
        recentPayments
      };
    }),
});
```

**Result:**
```
🟢 [SQL 45ms] Gym.findUnique
🟢 [SQL 67ms] Member.count
🟢 [SQL 89ms] Subscription.count
🟡 [SQL 123ms] Payment.findMany
🟢 [tRPC] QUERY    gym.getDashboard                     => 142ms
```

**Improvement:** 567ms → 142ms (75% faster!)

#### Problem Type 4: Inefficient Query Logic

**Before:**
```typescript
// Fetching all members then filtering in memory
const allMembers = await ctx.prisma.member.findMany({
  where: { gymId: input.gymId }
});

const activeMembers = allMembers.filter(m => m.status === 'ACTIVE');
```

**Logs:**
```
🔴 [SQL 823ms] Member.findMany (fetching 10,000 members)
🔴 [tRPC] QUERY    member.getActive                     => 1234ms
```

**After:**
```typescript
// Filter in database
const activeMembers = await ctx.prisma.member.findMany({
  where: { 
    gymId: input.gymId,
    status: 'ACTIVE'
  }
});
```

**Result:**
```
🟢 [SQL 45ms] Member.findMany (fetching 500 active members)
🟢 [tRPC] QUERY    member.getActive                     => 67ms
```

### Step 4: Verify Improvements

After refactoring, run the same operations and compare:

**Before:**
```
🔴 [tRPC] QUERY    member.list                          => 1234ms
🔴 [tRPC] QUERY    attendance.getOverview               => 1678ms
🟡 [tRPC] QUERY    gym.getDashboard                     => 567ms
```

**After:**
```
🟢 [tRPC] QUERY    member.list                          => 89ms
🟢 [tRPC] QUERY    attendance.getOverview               => 89ms
🟢 [tRPC] QUERY    gym.getDashboard                     => 142ms
```

## Common Optimization Patterns

### 1. Use Prisma Includes
```typescript
// Instead of multiple queries
const member = await prisma.member.findUnique({ where: { id } });
const subscription = await prisma.subscription.findFirst({ where: { memberId: id } });

// Use include
const member = await prisma.member.findUnique({
  where: { id },
  include: { subscription: true }
});
```

### 2. Use Prisma Select
```typescript
// Don't fetch unnecessary fields
const members = await prisma.member.findMany({
  where: { gymId },
  select: {
    id: true,
    name: true,
    email: true,
    // Only fields you need
  }
});
```

### 3. Add Database Indexes
```prisma
model Member {
  // ... fields
  
  @@index([gymId])
  @@index([email])
  @@index([gymId, status])
}
```

### 4. Use Parallel Queries
```typescript
// Sequential (slow)
const a = await query1();
const b = await query2();
const c = await query3();

// Parallel (fast)
const [a, b, c] = await Promise.all([
  query1(),
  query2(),
  query3()
]);
```

### 5. Implement Caching
```typescript
import { cache } from '@/lib/cache';

const cacheKey = `gym:${gymId}:dashboard`;
const cached = await cache.get(cacheKey);

if (cached) return cached;

const data = await fetchDashboardData(gymId);
await cache.set(cacheKey, data, 300); // 5 minutes

return data;
```

## Prioritization Matrix

| Performance | Impact | Priority | Action |
|------------|--------|----------|--------|
| 🔴 > 1000ms | High traffic | 🔥 Critical | Fix immediately |
| 🔴 > 1000ms | Low traffic | ⚠️ High | Fix this week |
| 🟡 500-1000ms | High traffic | ⚠️ High | Fix this week |
| 🟡 500-1000ms | Low traffic | 📋 Medium | Fix when possible |
| 🟢 < 500ms | Any | ✅ Good | No action needed |

## Measuring Success

Track improvements over time:

```bash
# Before optimization
🔴 Average response time: 1234ms
🔴 P95 response time: 2345ms
🔴 Slow queries: 15

# After optimization
🟢 Average response time: 142ms (88% improvement)
🟢 P95 response time: 234ms (90% improvement)
🟢 Slow queries: 0
```

## Next Steps

1. ✅ Identify all 🔴 red endpoints
2. 🔍 Analyze SQL queries for each
3. 🔧 Apply appropriate optimization pattern
4. ✅ Verify improvements with tracing
5. 📊 Document performance gains
6. 🔄 Repeat for 🟡 yellow endpoints

---

**Use the tracing data to make informed optimization decisions!** 📈
