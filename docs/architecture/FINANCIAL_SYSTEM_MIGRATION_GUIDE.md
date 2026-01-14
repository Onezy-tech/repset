# Financial System Migration Guide

## Overview

This guide provides step-by-step instructions for migrating from the old financial system (with stored calculations) to the new centralized financial system (with dynamic calculations).

## What Changed

### Before (Old System)

- Financial calculations scattered across multiple files
- `totalPaid` and `outstandingAmount` stored in database
- Inconsistent calculation logic
- No validation before payment creation
- Manual updates to subscription totals

### After (New System)

- Single `FinancialCalculationService` for all calculations
- No stored calculated fields (removed from database)
- Consistent calculation logic everywhere
- Validation before all payment operations
- Automatic calculation on read

## Migration Steps

### Step 1: Backup Your Data

**CRITICAL**: Before starting migration, backup your database.

```bash
# PostgreSQL backup
pg_dump -U your_username -d your_database > backup_$(date +%Y%m%d).sql

# Or use your hosting provider's backup tools
```

### Step 2: Update Dependencies

Ensure you have the latest code:

```bash
git pull origin main
npm install
```

### Step 3: Run Database Migration

The migration removes `totalPaid` and `outstandingAmount` columns from `GymSubscription` table.

```bash
# Review the migration
cat prisma/migrations/20260106230725_remove_calculated_financial_fields/migration.sql

# Run migration
npx prisma migrate deploy
```

**Migration SQL**:
```sql
-- Remove calculated financial fields
ALTER TABLE "GymSubscription" DROP COLUMN IF EXISTS "totalPaid";
ALTER TABLE "GymSubscription" DROP COLUMN IF EXISTS "outstandingAmount";
```

### Step 4: Update Your Code

#### 4.1 Replace Database Field Access

**Before**:
```typescript
const totalPaid = subscription.totalPaid;
const outstanding = subscription.outstandingAmount;
```

**After**:
```typescript
import { FinancialCalculationService } from '@/server/services/gym/financial';

const financialService = new FinancialCalculationService();
const financials = financialService.calculateFinancials({
  planPrice: subscription.plan.price,
  payments: subscription.payments
});

const totalPaid = financials.totalPaid;
const outstanding = financials.outstandingAmount;
```

#### 4.2 Update Payment Recording

**Before**:
```typescript
// Create payment
const payment = await prisma.payment.create({
  data: { amount, status: 'CAPTURED', ... }
});

// Manually update subscription
await prisma.gymSubscription.update({
  where: { id: subscriptionId },
  data: {
    totalPaid: subscription.totalPaid + amount,
    outstandingAmount: subscription.outstandingAmount - amount
  }
});
```

**After**:
```typescript
import { FinancialCalculationService } from '@/server/services/gym/financial';
import { AuditTrailService } from '@/server/services/gym/financial';

const financialService = new FinancialCalculationService();
const auditService = new AuditTrailService(prisma);

// Validate payment
const validation = financialService.validatePayment({
  amount,
  planPrice: subscription.plan.price
});

if (!validation.isValid) {
  throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
}

// Create payment in transaction
await prisma.$transaction(async (tx) => {
  const payment = await tx.payment.create({
    data: { amount, status: 'CAPTURED', ... }
  });

  // Only update lastPaymentDate
  await tx.gymSubscription.update({
    where: { id: subscriptionId },
    data: { lastPaymentDate: new Date() }
  });

  // Log to audit trail
  await auditService.logPaymentCreation(payment.id, userId, {});
});
```

#### 4.3 Update Member List Queries

**Before**:
```typescript
const members = await prisma.memberProfile.findMany({
  include: {
    gymSubscriptions: {
      include: { plan: true }
    }
  }
});

// Use stored values
const totalPaid = member.gymSubscriptions[0].totalPaid;
```

**After**:
```typescript
const members = await prisma.memberProfile.findMany({
  include: {
    gymSubscriptions: {
      include: {
        plan: true,
        payments: {
          where: { status: 'CAPTURED' }
        }
      }
    }
  }
});

const financialService = new FinancialCalculationService();

// Calculate dynamically
const subscription = member.gymSubscriptions[0];
const financials = financialService.calculateFinancials({
  planPrice: subscription.plan.price,
  payments: subscription.payments
});

const totalPaid = financials.totalPaid;
```

#### 4.4 Update Dashboard Analytics

**Before**:
```typescript
const subscriptions = await prisma.gymSubscription.findMany({
  where: { plan: { gymId } }
});

const totalRevenue = subscriptions.reduce((sum, sub) => sum + sub.totalPaid, 0);
```

**After**:
```typescript
import { DashboardAnalyticsService } from '@/server/services/gym/analytics';

const analyticsService = new DashboardAnalyticsService(
  prisma,
  new FinancialCalculationService()
);

const metrics = await analyticsService.calculateDashboardFinancials(gymId);
const totalRevenue = metrics.totalRevenue;
```

### Step 5: Update Tests

#### 5.1 Update Test Expectations

**Before**:
```typescript
expect(subscription.totalPaid).toBe(1000);
expect(subscription.outstandingAmount).toBe(0);
```

**After**:
```typescript
const financials = financialService.calculateFinancials({
  planPrice: subscription.plan.price,
  payments: subscription.payments
});

expect(financials.totalPaid).toBe(1000);
expect(financials.outstandingAmount).toBe(0);
```

#### 5.2 Add Validation Tests

```typescript
describe('Payment Validation', () => {
  it('should reject negative amounts', () => {
    const result = financialService.validatePayment({
      amount: -100,
      planPrice: 1000
    });
    
    expect(result.isValid).toBe(false);
  });

  it('should reject excessive amounts', () => {
    const result = financialService.validatePayment({
      amount: 2000,
      planPrice: 1000
    });
    
    expect(result.isValid).toBe(false);
  });
});
```

### Step 6: Verify Migration

Run these verification steps:

#### 6.1 Check Database Schema

```bash
npx prisma db pull
```

Verify that `GymSubscription` model no longer has `totalPaid` or `outstandingAmount` fields.

#### 6.2 Run All Tests

```bash
npm test
```

All tests should pass.

#### 6.3 Test Key Flows

1. **Create Member with Payment**
   - Create a new member
   - Record initial payment
   - Verify subscription status is ACTIVE
   - Verify financials display correctly

2. **Record Additional Payment**
   - Record another payment for existing member
   - Verify total paid increases
   - Verify outstanding amount decreases

3. **View Dashboard**
   - Open gym dashboard
   - Verify total revenue displays correctly
   - Verify outstanding amounts display correctly

4. **Generate Reconciliation Report**
   - Generate report for gym
   - Verify all calculations are correct

### Step 7: Monitor Production

After deploying to production:

#### 7.1 Monitor Error Logs

```bash
# Check for errors related to financial calculations
grep "FinancialCalculationService" logs/production.log
grep "validatePayment" logs/production.log
```

#### 7.2 Monitor Performance

- Check dashboard load times
- Check member list load times
- Verify no N+1 query issues

#### 7.3 Verify Audit Trail

```typescript
// Check audit logs are being created
const recentLogs = await prisma.auditLog.findMany({
  where: {
    timestamp: {
      gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
    }
  },
  orderBy: { timestamp: 'desc' },
  take: 100
});

console.log(`${recentLogs.length} audit logs in last 24 hours`);
```

## Rollback Plan

If you need to rollback:

### Step 1: Restore Database Backup

```bash
# PostgreSQL restore
psql -U your_username -d your_database < backup_YYYYMMDD.sql
```

### Step 2: Revert Code Changes

```bash
git revert <commit-hash>
git push origin main
```

### Step 3: Redeploy Previous Version

Deploy the previous version of your application.

## Common Issues and Solutions

### Issue 1: "Cannot read property 'totalPaid' of undefined"

**Cause**: Code still trying to access removed database fields.

**Solution**: Replace with FinancialCalculationService:

```typescript
// Replace this
const totalPaid = subscription.totalPaid;

// With this
const financials = financialService.calculateFinancials({
  planPrice: subscription.plan.price,
  payments: subscription.payments
});
const totalPaid = financials.totalPaid;
```

### Issue 2: "Payments not included in query"

**Cause**: Forgot to include payments relation in query.

**Solution**: Add payments to include:

```typescript
const subscription = await prisma.gymSubscription.findUnique({
  where: { id },
  include: {
    plan: true,
    payments: {
      where: { status: 'CAPTURED' }
    }
  }
});
```

### Issue 3: "Payment validation failed"

**Cause**: Payment amount violates business rules.

**Solution**: Check validation errors and adjust:

```typescript
const validation = financialService.validatePayment({
  amount,
  planPrice
});

if (!validation.isValid) {
  console.error('Validation errors:', validation.errors);
  console.error('Validation warnings:', validation.warnings);
  // Handle appropriately
}
```

### Issue 4: "Dashboard loads slowly"

**Cause**: N+1 queries or missing indexes.

**Solution**: 
1. Include all relations in initial query
2. Add database indexes if needed
3. Consider caching dashboard metrics

```typescript
// Add index to Payment.status if not exists
// In Prisma schema:
model Payment {
  // ...
  status PaymentStatus
  
  @@index([status])
  @@index([gymSubscriptionId, status])
}
```

## Data Validation

After migration, validate your data:

### Validation Script

```typescript
import { PrismaClient } from '@prisma/client';
import { FinancialCalculationService } from '@/server/services/gym/financial';

const prisma = new PrismaClient();
const financialService = new FinancialCalculationService();

async function validateFinancials() {
  const subscriptions = await prisma.gymSubscription.findMany({
    include: {
      plan: true,
      payments: {
        where: { status: 'CAPTURED' }
      }
    }
  });

  console.log(`Validating ${subscriptions.length} subscriptions...`);

  for (const sub of subscriptions) {
    const financials = financialService.calculateFinancials({
      planPrice: sub.plan.price,
      payments: sub.payments
    });

    console.log(`Subscription ${sub.id}:`);
    console.log(`  Plan Price: ₹${sub.plan.price}`);
    console.log(`  Total Paid: ₹${financials.totalPaid}`);
    console.log(`  Outstanding: ₹${financials.outstandingAmount}`);
    console.log(`  Fully Paid: ${financials.isFullyPaid}`);
  }

  console.log('Validation complete!');
}

validateFinancials();
```

Run this script:

```bash
npx ts-node scripts/validate-financials.ts
```

## Support

If you encounter issues during migration:

1. Check the error logs
2. Review this migration guide
3. Consult the API documentation: `docs/FINANCIAL_SYSTEM_API.md`
4. Consult the developer guide: `docs/FINANCIAL_SYSTEM_DEVELOPER_GUIDE.md`
5. Review the design document: `.kiro/specs/gym-financial-consistency/design.md`

## Post-Migration Checklist

- [ ] Database backup created
- [ ] Database migration completed successfully
- [ ] All code updated to use FinancialCalculationService
- [ ] All tests passing
- [ ] Manual testing completed
- [ ] Deployed to staging
- [ ] Smoke tests in staging passed
- [ ] Deployed to production
- [ ] Production monitoring active
- [ ] Audit trail verified
- [ ] Data validation completed
- [ ] Team trained on new system

## Timeline

Recommended migration timeline:

- **Day 1**: Backup data, run migration in staging
- **Day 2**: Update code, run tests
- **Day 3**: Deploy to staging, perform smoke tests
- **Day 4**: Monitor staging, fix any issues
- **Day 5**: Deploy to production during low-traffic period
- **Day 6-7**: Monitor production closely

## Conclusion

The migration to the new financial system provides:

- ✅ 100% data consistency
- ✅ Simplified codebase
- ✅ Better validation
- ✅ Complete audit trail
- ✅ Easier maintenance

Follow this guide carefully to ensure a smooth migration.
