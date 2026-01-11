# Financial System Developer Guide

## Overview

This guide provides developers with detailed information about the gym financial system architecture, implementation patterns, and best practices.

## Architecture

### Single Source of Truth Pattern

The financial system follows the "Single Source of Truth" pattern where all financial calculations are performed by a centralized service:

```
┌─────────────────────────────────────────────────────────────┐
│                     Application Layer                        │
│  (Members List, Dashboard, Analytics, Payment Recording)    │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│           FinancialCalculationService (NEW)                  │
│  - Single source of truth for all calculations              │
│  - No stored calculated fields in database                  │
│  - Consistent calculation logic everywhere                  │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    Database Layer                            │
│  - GymSubscription (no totalPaid, no outstandingAmount)     │
│  - Payment (all transaction records)                         │
│  - GymPlan (plan pricing)                                    │
└─────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

1. **No Stored Calculations**: We removed `totalPaid` and `outstandingAmount` from the database to prevent inconsistencies
2. **Dynamic Calculation**: Financial values are calculated on-demand using payment records
3. **Simple Billing**: One payment per cycle, no partial payments or prorations
4. **Cycle-Based Changes**: Plan changes take effect at next billing cycle
5. **Validation First**: All payments are validated before creation

## Core Services

### FinancialCalculationService

**Purpose**: Centralized financial calculation logic

**Location**: `src/server/services/gym/financial/FinancialCalculationService.ts`

**Usage Example**:
```typescript
import { FinancialCalculationService } from '@/server/services/gym/financial';

const financialService = new FinancialCalculationService();

// Calculate subscription financials
const financials = financialService.calculateFinancials({
  planPrice: subscription.plan.price,
  payments: subscription.payments
});

console.log(financials.outstandingAmount); // Calculated value
console.log(financials.totalPaid); // Sum of CAPTURED payments
console.log(financials.isFullyPaid); // Boolean flag
```

**Key Methods**:

1. `calculateFinancials()` - Main calculation method
2. `validatePayment()` - Payment validation
3. `calculateDiscountAmount()` - Discount calculation
4. `calculateFinalAmount()` - Final amount after discount

### DashboardAnalyticsService

**Purpose**: Aggregated financial analytics for dashboards

**Location**: `src/server/services/gym/analytics/DashboardAnalyticsService.ts`

**Usage Example**:
```typescript
import { DashboardAnalyticsService } from '@/server/services/gym/analytics';

const analyticsService = new DashboardAnalyticsService(prisma, financialService);

const metrics = await analyticsService.calculateDashboardFinancials(gymId);

console.log(metrics.totalRevenue); // Total revenue (CAPTURED - REFUNDED)
console.log(metrics.totalOutstanding); // Sum of all outstanding amounts
console.log(metrics.paymentCollectionRate); // Collection rate percentage
```

### ReconciliationService

**Purpose**: Financial data reconciliation and reporting

**Location**: `src/server/services/gym/financial/ReconciliationService.ts`

**Usage Example**:
```typescript
import { ReconciliationService } from '@/server/services/gym/financial';

const reconciliationService = new ReconciliationService(prisma, financialService);

const report = await reconciliationService.generateReport(gymId);

// Report contains calculated financials for all subscriptions
report.forEach(item => {
  console.log(`${item.memberName}: ₹${item.outstandingAmount} outstanding`);
});
```

### AuditTrailService

**Purpose**: Audit logging for financial operations

**Location**: `src/server/services/gym/financial/AuditTrailService.ts`

**Usage Example**:
```typescript
import { AuditTrailService } from '@/server/services/gym/financial';

const auditService = new AuditTrailService(prisma);

// Log payment creation
await auditService.logPaymentCreation(
  payment.id,
  userId,
  { amount: payment.amount, subscriptionId: payment.gymSubscriptionId }
);

// Log status change
await auditService.logSubscriptionStatusChange(
  subscriptionId,
  'PENDING',
  'ACTIVE',
  userId,
  'Payment received'
);
```

## Implementation Patterns

### Pattern 1: Calculating Subscription Financials

**Always use FinancialCalculationService**:

```typescript
// ❌ WRONG - Manual calculation
const totalPaid = subscription.payments
  .filter(p => p.status === 'CAPTURED')
  .reduce((sum, p) => sum + p.amount, 0);

// ✅ CORRECT - Use service
const financialService = new FinancialCalculationService();
const financials = financialService.calculateFinancials({
  planPrice: subscription.plan.price,
  payments: subscription.payments
});
const totalPaid = financials.totalPaid;
```

### Pattern 2: Recording Payments

**Always validate before creating**:

```typescript
// ✅ CORRECT - Validate then create
const financialService = new FinancialCalculationService();

// 1. Validate payment
const validation = financialService.validatePayment({
  amount: paymentAmount,
  planPrice: subscription.plan.price,
  discount: discountInfo
});

if (!validation.isValid) {
  throw new Error(`Payment validation failed: ${validation.errors.join(', ')}`);
}

// 2. Calculate discount and final amount
const discountAmount = discountInfo
  ? financialService.calculateDiscountAmount(paymentAmount, discountInfo)
  : 0;

const finalAmount = financialService.calculateFinalAmount(
  paymentAmount,
  discountAmount
);

// 3. Create payment in transaction
await prisma.$transaction(async (tx) => {
  const payment = await tx.payment.create({
    data: {
      amount: paymentAmount,
      discountAmount,
      finalAmount,
      status: 'CAPTURED',
      // ... other fields
    }
  });

  // 4. Update subscription (only lastPaymentDate)
  await tx.gymSubscription.update({
    where: { id: subscriptionId },
    data: { lastPaymentDate: new Date() }
  });

  // 5. Log to audit trail
  await auditService.logPaymentCreation(payment.id, userId, {});
});
```

### Pattern 3: Displaying Financial Data

**Calculate on read, never store**:

```typescript
// ✅ CORRECT - Calculate when displaying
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

const membersWithFinancials = members.map(member => {
  const subscription = member.gymSubscriptions[0];
  
  const financials = financialService.calculateFinancials({
    planPrice: subscription.plan.price,
    payments: subscription.payments
  });

  return {
    ...member,
    subscription: {
      ...subscription,
      financials
    }
  };
});
```

### Pattern 4: Dashboard Analytics

**Use DashboardAnalyticsService for aggregations**:

```typescript
// ✅ CORRECT - Use analytics service
const analyticsService = new DashboardAnalyticsService(
  prisma,
  new FinancialCalculationService()
);

const metrics = await analyticsService.calculateDashboardFinancials(gymId);

// Metrics are calculated consistently using FinancialCalculationService
return {
  totalRevenue: metrics.totalRevenue,
  totalOutstanding: metrics.totalOutstanding,
  collectionRate: metrics.paymentCollectionRate
};
```

## Database Schema

### GymSubscription Model

**Important**: No stored financial calculations

```prisma
model GymSubscription {
  id                String             @id @default(cuid())
  planId            String
  memberProfileId   String
  startDate         DateTime
  currentPeriodEnd  DateTime?
  status            SubscriptionStatus @default(PENDING)
  autoRenewal       Boolean            @default(false)
  
  // ✅ Keep this - tracks last payment
  lastPaymentDate   DateTime?
  
  // ❌ REMOVED - calculated dynamically
  // totalPaid         Float
  // outstandingAmount Float
  
  // Relations
  plan              GymPlan            @relation(fields: [planId], references: [id])
  memberProfile     MemberProfile      @relation(fields: [memberProfileId], references: [id])
  payments          Payment[]
  
  createdAt         DateTime           @default(now())
  updatedAt         DateTime           @updatedAt
}
```

### Payment Model

**All fields preserved for accurate calculations**:

```prisma
model Payment {
  id                  String      @id @default(cuid())
  userId              String
  gymId               String?
  gymSubscriptionId   String?
  amount              Float
  originalAmount      Float?
  discountAmount      Float?
  discountType        DiscountType?
  discountReason      String?
  finalAmount         Float?      // Used in calculations
  paymentType         PaymentType
  isManual            Boolean     @default(false)
  status              PaymentStatus
  currency            String
  createdAt           DateTime    @default(now())
  updatedAt           DateTime    @updatedAt
}
```

## Testing

### Unit Tests

Test individual service methods:

```typescript
describe('FinancialCalculationService', () => {
  const service = new FinancialCalculationService();

  it('should calculate zero outstanding for fully paid subscription', () => {
    const result = service.calculateFinancials({
      planPrice: 1000,
      payments: [
        { status: 'CAPTURED', finalAmount: 1000, amount: 1000 }
      ]
    });
    
    expect(result.outstandingAmount).toBe(0);
    expect(result.isFullyPaid).toBe(true);
  });

  it('should reject negative payment amounts', () => {
    const result = service.validatePayment({
      amount: -100,
      planPrice: 1000
    });
    
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Payment amount must be greater than zero');
  });
});
```

### Integration Tests

Test complete flows:

```typescript
describe('Payment Recording Flow', () => {
  it('should record payment and update subscription status', async () => {
    // Create subscription
    const subscription = await createTestSubscription();
    
    // Record payment
    const result = await trpc.gym.payments.recordPayment.mutate({
      subscriptionId: subscription.id,
      amount: subscription.plan.price,
      paymentDate: new Date(),
      paymentType: 'CASH'
    });
    
    // Verify payment created
    expect(result.payment.status).toBe('CAPTURED');
    
    // Verify subscription status updated
    expect(result.subscription.status).toBe('ACTIVE');
    
    // Verify financials calculated correctly
    const members = await trpc.gym.members.getMembers.query({
      gymId: subscription.plan.gymId
    });
    
    const member = members.members.find(m => m.subscription.id === subscription.id);
    expect(member.subscription.financials.isFullyPaid).toBe(true);
  });
});
```

## Common Pitfalls

### ❌ Pitfall 1: Reading Removed Fields

```typescript
// ❌ WRONG - These fields no longer exist
const totalPaid = subscription.totalPaid;
const outstanding = subscription.outstandingAmount;
```

**Solution**: Use FinancialCalculationService

```typescript
// ✅ CORRECT
const financials = financialService.calculateFinancials({
  planPrice: subscription.plan.price,
  payments: subscription.payments
});
const totalPaid = financials.totalPaid;
const outstanding = financials.outstandingAmount;
```

### ❌ Pitfall 2: Manual Calculation

```typescript
// ❌ WRONG - Manual calculation can be inconsistent
const totalPaid = payments
  .filter(p => p.status === 'CAPTURED')
  .reduce((sum, p) => sum + (p.finalAmount || p.amount), 0);
```

**Solution**: Always use the service

```typescript
// ✅ CORRECT
const financials = financialService.calculateFinancials({
  planPrice: planPrice,
  payments: payments
});
```

### ❌ Pitfall 3: Skipping Validation

```typescript
// ❌ WRONG - Creating payment without validation
await prisma.payment.create({
  data: { amount: userProvidedAmount, ... }
});
```

**Solution**: Validate first

```typescript
// ✅ CORRECT
const validation = financialService.validatePayment({
  amount: userProvidedAmount,
  planPrice: planPrice
});

if (!validation.isValid) {
  throw new Error(validation.errors.join(', '));
}

await prisma.payment.create({
  data: { amount: userProvidedAmount, ... }
});
```

### ❌ Pitfall 4: Forgetting Transactions

```typescript
// ❌ WRONG - Separate operations can fail partially
await prisma.payment.create({ ... });
await prisma.gymSubscription.update({ ... });
```

**Solution**: Use transactions

```typescript
// ✅ CORRECT
await prisma.$transaction(async (tx) => {
  await tx.payment.create({ ... });
  await tx.gymSubscription.update({ ... });
});
```

## Performance Considerations

### Query Optimization

Always include payments in subscription queries:

```typescript
// ✅ CORRECT - Include payments to avoid N+1
const subscriptions = await prisma.gymSubscription.findMany({
  include: {
    plan: true,
    payments: {
      where: { status: 'CAPTURED' }
    }
  }
});
```

### Caching

Dashboard analytics can be cached:

```typescript
// Cache for 5 minutes
const cacheKey = `dashboard:${gymId}`;
const cached = await redis.get(cacheKey);

if (cached) {
  return JSON.parse(cached);
}

const metrics = await analyticsService.calculateDashboardFinancials(gymId);
await redis.setex(cacheKey, 300, JSON.stringify(metrics));

return metrics;
```

## Debugging

### Enable Detailed Logging

```typescript
// In FinancialCalculationService
console.log('Calculating financials:', {
  planPrice,
  paymentCount: payments.length,
  capturedPayments: payments.filter(p => p.status === 'CAPTURED').length
});
```

### Check Audit Trail

```typescript
// Query audit logs for a subscription
const logs = await prisma.auditLog.findMany({
  where: {
    entityType: 'SUBSCRIPTION',
    entityId: subscriptionId
  },
  orderBy: { timestamp: 'desc' }
});

console.log('Audit trail:', logs);
```

## Migration Checklist

When migrating existing code:

- [ ] Remove all references to `subscription.totalPaid`
- [ ] Remove all references to `subscription.outstandingAmount`
- [ ] Replace with `FinancialCalculationService.calculateFinancials()`
- [ ] Add payment validation before creating payments
- [ ] Wrap payment operations in transactions
- [ ] Add audit trail logging
- [ ] Update tests to use new patterns
- [ ] Run database migration to remove fields

## Additional Resources

- API Documentation: `docs/FINANCIAL_SYSTEM_API.md`
- Migration Guide: `docs/FINANCIAL_SYSTEM_MIGRATION_GUIDE.md`
- Design Document: `.kiro/specs/gym-financial-consistency/design.md`
- Requirements: `.kiro/specs/gym-financial-consistency/requirements.md`
