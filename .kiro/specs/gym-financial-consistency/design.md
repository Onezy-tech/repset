# Design Document: Gym Financial Consistency

## Overview

This design addresses the critical financial data consistency issues in the gym members management system by centralizing all financial calculations into a single authoritative service. The current system has three different calculation methods spread across `getMembers.ts`, `createMemberInvite.ts`, and `subscriptionManagementService.ts`, leading to financial discrepancies and incorrect billing.

The solution creates a `FinancialCalculationService` that becomes the single source of truth for all financial calculations, removes stored calculated fields from the database, and ensures all components use consistent calculation logic. The design prioritizes simplicity to accommodate less-educated users while maintaining accuracy and data integrity.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Application Layer                        │
│  (Members List, Dashboard, Analytics, Payment Recording)    │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│           FinancialCalculationService (NEW)                  │
│  - calculateOutstandingAmount()                              │
│  - calculateTotalPaid()                                      │
│  - calculateTotalDiscounts()                                 │
│  - validatePaymentAmount()                                   │
│  - calculateDiscountAmount()                                 │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    Database Layer                            │
│  - GymSubscription (remove totalPaid, outstandingAmount)    │
│  - Payment (keep all fields)                                 │
│  - GymPlan (keep price)                                      │
└─────────────────────────────────────────────────────────────┘
```

### Key Design Principles

1. **Single Source of Truth**: All financial calculations go through `FinancialCalculationService`
2. **No Stored Calculations**: Remove `totalPaid` and `outstandingAmount` from database
3. **Simple Billing**: One payment per cycle, no partial payments
4. **Cycle-Based Changes**: Plan changes take effect at next billing cycle
5. **Consistent Analytics**: Dashboard and member views use same calculation service

## Components and Interfaces

### 1. FinancialCalculationService

**Location**: `src/server/services/gym/financial/FinancialCalculationService.ts`

```typescript
export interface FinancialCalculationInput {
  planPrice: number;
  payments: Payment[];
}

export interface FinancialCalculationResult {
  totalPaid: number;
  totalDiscounts: number;
  outstandingAmount: number;
  isFullyPaid: boolean;
}

export interface PaymentValidationInput {
  amount: number;
  planPrice: number;
  discount?: {
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
  };
}

export interface PaymentValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export class FinancialCalculationService {
  /**
   * Calculates financial totals for a subscription
   * This is the authoritative calculation method
   */
  calculateFinancials(input: FinancialCalculationInput): FinancialCalculationResult {
    // Filter only CAPTURED payments
    const capturedPayments = input.payments.filter(p => p.status === 'CAPTURED');
    
    // Calculate total paid (sum of finalAmount)
    const totalPaid = capturedPayments.reduce((sum, p) => {
      return sum + (p.finalAmount ?? p.amount);
    }, 0);
    
    // Calculate total discounts
    const totalDiscounts = capturedPayments.reduce((sum, p) => {
      return sum + (p.discountAmount ?? 0);
    }, 0);
    
    // Calculate outstanding amount
    const outstandingAmount = Math.max(0, input.planPrice - totalPaid);
    
    return {
      totalPaid,
      totalDiscounts,
      outstandingAmount,
      isFullyPaid: outstandingAmount === 0
    };
  }

  /**
   * Validates payment amount against business rules
   */
  validatePayment(input: PaymentValidationInput): PaymentValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Validate amount is positive
    if (input.amount <= 0) {
      errors.push('Payment amount must be greater than zero');
    }
    
    // Validate amount doesn't exceed 150% of plan price
    if (input.amount > input.planPrice * 1.5) {
      errors.push('Payment amount exceeds 150% of plan price');
    }
    
    // Validate discount
    if (input.discount) {
      const discountAmount = this.calculateDiscountAmount(
        input.amount,
        input.discount
      );
      
      if (discountAmount >= input.amount) {
        errors.push('Discount cannot exceed payment amount');
      }
      
      if (discountAmount > input.planPrice * 0.75) {
        warnings.push('Discount exceeds 75% of plan price');
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Calculates discount amount based on type
   */
  calculateDiscountAmount(
    amount: number,
    discount: { type: 'PERCENTAGE' | 'FIXED_AMOUNT'; value: number }
  ): number {
    if (discount.type === 'PERCENTAGE') {
      return (amount * discount.value) / 100;
    }
    return discount.value;
  }

  /**
   * Calculates final amount after discount
   */
  calculateFinalAmount(amount: number, discountAmount: number): number {
    return Math.max(0, amount - discountAmount);
  }
}
```

### 2. Updated getMembers Service

**Location**: `src/server/services/gym/member/getMembers.ts`

**Changes**:
- Remove complex financial calculation logic (lines 150-250)
- Replace with call to `FinancialCalculationService`
- Remove fallback to stored `totalPaid` and `outstandingAmount`

```typescript
// OLD (Complex, inconsistent)
let planPrice = 0;
let totalPaid = 0;
let outstandingAmount = 0;

try {
  planPrice = activeSubscription?.plan?.price || 0;
  
  if (activeSubscription?.payments && activeSubscription.payments.length > 0) {
    totalPaid = activeSubscription.payments
      .filter(payment => payment.status === 'CAPTURED')
      .reduce((sum, payment) => {
        const paymentAmount = payment.finalAmount ?? payment.amount;
        return sum + paymentAmount;
      }, 0);
    
    outstandingAmount = Math.max(0, planPrice - totalPaid);
    
    // Complex discount handling...
  } else {
    totalPaid = activeSubscription?.totalPaid || 0;
    outstandingAmount = activeSubscription?.outstandingAmount || 0;
  }
} catch (error) {
  // Error handling...
}

// NEW (Simple, consistent)
const financialService = new FinancialCalculationService();
const financials = financialService.calculateFinancials({
  planPrice: activeSubscription?.plan?.price || 0,
  payments: activeSubscription?.payments || []
});

const { totalPaid, outstandingAmount, totalDiscounts } = financials;
```

### 3. Updated createMemberInvite Service

**Location**: `src/server/services/gym/member/invites/createMemberInvite.ts`

**Changes**:
- Use `FinancialCalculationService` for discount calculation
- Remove manual `totalPaid` and `outstandingAmount` updates
- Add payment validation before creating payment

```typescript
// OLD (Manual calculation)
let discountAmount = 0;
let finalAmount = paymentDetails!.amount;

if (paymentDetails!.discount) {
  switch (paymentDetails!.discount.type) {
    case DiscountType.PERCENTAGE:
      discountAmount = (paymentDetails!.amount * paymentDetails!.discount.value) / 100;
      break;
    case DiscountType.FIXED_AMOUNT:
      discountAmount = paymentDetails!.discount.value;
      break;
  }
  finalAmount = paymentDetails!.amount - discountAmount;
}

// Update subscription with payment totals
await tx.gymSubscription.update({
  where: { id: gymSubscription.id },
  data: {
    totalPaid: finalAmount,
    outstandingAmount: 0,
    lastPaymentDate: paymentDetails!.paymentDate
  }
});

// NEW (Using service)
const financialService = new FinancialCalculationService();

// Validate payment
const validation = financialService.validatePayment({
  amount: paymentDetails!.amount,
  planPrice: gymPlanExists.price,
  discount: paymentDetails!.discount
});

if (!validation.isValid) {
  throw new Error(`Payment validation failed: ${validation.errors.join(', ')}`);
}

// Calculate discount and final amount
const discountAmount = paymentDetails!.discount
  ? financialService.calculateDiscountAmount(paymentDetails!.amount, paymentDetails!.discount)
  : 0;

const finalAmount = financialService.calculateFinalAmount(
  paymentDetails!.amount,
  discountAmount
);

// Update subscription (only lastPaymentDate, no totals)
await tx.gymSubscription.update({
  where: { id: gymSubscription.id },
  data: {
    lastPaymentDate: paymentDetails!.paymentDate
  }
});
```

### 4. Updated subscriptionManagementService

**Location**: `src/server/services/gym/subscription/subscriptionManagementService.ts`

**Changes**:
- Remove `updateOutstandingAmount()` method
- Remove `recalculateSubscriptionTotals()` method
- Remove `upgradeSubscription()` method (plan changes at cycle end)
- Update `createSubscription()` to not set `totalPaid` or `outstandingAmount`

```typescript
// Remove these methods entirely:
// - updateOutstandingAmount()
// - recalculateSubscriptionTotals()
// - upgradeSubscription()

// Update createSubscription
async createSubscription(input: CreateSubscriptionInput) {
  // ... validation code ...
  
  const subscription = await this.prisma.gymSubscription.create({
    data: {
      planId: input.planId,
      memberProfileId: input.memberProfileId,
      startDate,
      currentPeriodEnd,
      status: 'PENDING', // Pending until payment
      autoRenewal: input.autoRenewal || false,
      gracePeriodDays: 0,
      // Remove: outstandingAmount, totalPaid
      lastStatusChange: new Date(),
      statusChangedBy: this.userId
    }
  });
  
  return subscription;
}
```

### 5. Reconciliation Service

**Location**: `src/server/services/gym/financial/ReconciliationService.ts`

```typescript
export interface ReconciliationReport {
  subscriptionId: string;
  memberName: string;
  planPrice: number;
  totalPaid: number;
  outstandingAmount: number;
  paymentCount: number;
  lastPaymentDate: Date | null;
}

export class ReconciliationService {
  constructor(
    private prisma: PrismaClient,
    private financialService: FinancialCalculationService
  ) {}

  /**
   * Generates reconciliation report for a gym
   */
  async generateReport(gymId: string): Promise<ReconciliationReport[]> {
    const subscriptions = await this.prisma.gymSubscription.findMany({
      where: {
        plan: { gymId }
      },
      include: {
        plan: true,
        memberProfile: {
          include: { user: true }
        },
        payments: {
          where: { status: 'CAPTURED' }
        }
      }
    });

    return subscriptions.map(sub => {
      const financials = this.financialService.calculateFinancials({
        planPrice: sub.plan.price,
        payments: sub.payments
      });

      return {
        subscriptionId: sub.id,
        memberName: sub.memberProfile.user.name || 'Unknown',
        planPrice: sub.plan.price,
        totalPaid: financials.totalPaid,
        outstandingAmount: financials.outstandingAmount,
        paymentCount: sub.payments.length,
        lastPaymentDate: sub.lastPaymentDate
      };
    });
  }
}
```

### 6. Dashboard Analytics Service

**Location**: `src/server/services/gym/analytics/DashboardAnalyticsService.ts`

```typescript
export interface DashboardFinancials {
  totalRevenue: number;
  totalOutstanding: number;
  totalDiscounts: number;
  paymentCollectionRate: number;
  averageRevenuePerMember: number;
}

export class DashboardAnalyticsService {
  constructor(
    private prisma: PrismaClient,
    private financialService: FinancialCalculationService
  ) {}

  /**
   * Calculates dashboard financials for a gym
   */
  async calculateDashboardFinancials(gymId: string): Promise<DashboardFinancials> {
    const subscriptions = await this.prisma.gymSubscription.findMany({
      where: {
        plan: { gymId },
        status: { in: ['ACTIVE', 'PENDING'] }
      },
      include: {
        plan: true,
        payments: {
          where: { status: { in: ['CAPTURED', 'REFUNDED'] } }
        }
      }
    });

    let totalRevenue = 0;
    let totalOutstanding = 0;
    let totalDiscounts = 0;
    let totalExpected = 0;

    for (const sub of subscriptions) {
      const financials = this.financialService.calculateFinancials({
        planPrice: sub.plan.price,
        payments: sub.payments
      });

      // Add captured payments to revenue
      const capturedPayments = sub.payments.filter(p => p.status === 'CAPTURED');
      totalRevenue += capturedPayments.reduce((sum, p) => sum + (p.finalAmount ?? p.amount), 0);

      // Subtract refunded payments from revenue
      const refundedPayments = sub.payments.filter(p => p.status === 'REFUNDED');
      totalRevenue -= refundedPayments.reduce((sum, p) => sum + (p.finalAmount ?? p.amount), 0);

      totalOutstanding += financials.outstandingAmount;
      totalDiscounts += financials.totalDiscounts;
      totalExpected += sub.plan.price;
    }

    const paymentCollectionRate = totalExpected > 0
      ? (totalRevenue / totalExpected) * 100
      : 0;

    const averageRevenuePerMember = subscriptions.length > 0
      ? totalRevenue / subscriptions.length
      : 0;

    return {
      totalRevenue,
      totalOutstanding,
      totalDiscounts,
      paymentCollectionRate,
      averageRevenuePerMember
    };
  }
}
```

## Data Models

### Database Schema Changes

**Remove fields from GymSubscription**:
```prisma
model GymSubscription {
  id                String             @id @default(cuid())
  planId            String
  memberProfileId   String
  startDate         DateTime
  currentPeriodEnd  DateTime?
  status            SubscriptionStatus @default(PENDING)
  autoRenewal       Boolean            @default(false)
  gracePeriodDays   Int                @default(0)
  
  // REMOVE THESE FIELDS:
  // totalPaid         Float              @default(0)
  // outstandingAmount Float              @default(0)
  
  // KEEP THESE FIELDS:
  lastPaymentDate   DateTime?
  lastStatusChange  DateTime           @default(now())
  statusChangedBy   String?
  
  // Relations
  plan              GymPlan            @relation(fields: [planId], references: [id])
  memberProfile     MemberProfile      @relation(fields: [memberProfileId], references: [id])
  payments          Payment[]
  
  createdAt         DateTime           @default(now())
  updatedAt         DateTime           @updatedAt
}
```

**Keep Payment model unchanged**:
```prisma
model Payment {
  id                  String      @id @default(cuid())
  userId              String
  gymId               String?
  gymSubscriptionId   String?
  planScope           String
  amount              Float
  originalAmount      Float?
  discountAmount      Float?
  discountType        DiscountType?
  discountReason      String?
  finalAmount         Float?
  paymentType         PaymentType
  isManual            Boolean     @default(false)
  recordedByAdminId   String?
  receiptNumber       String?
  notes               String?
  status              PaymentStatus
  providerOrderId     String?
  currency            String
  metadata            Json?
  createdAt           DateTime    @default(now())
  updatedAt           DateTime    @updatedAt
  
  // Relations
  user                User        @relation(fields: [userId], references: [id])
  gym                 Gym?        @relation(fields: [gymId], references: [id])
  gymSubscription     GymSubscription? @relation(fields: [gymSubscriptionId], references: [id])
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Financial Calculation Consistency

*For any* subscription with payments, calculating financials multiple times should always return the same result.

**Validates: Requirements 1.1, 1.2, 1.3**

### Property 2: Outstanding Amount Non-Negative

*For any* subscription, the calculated outstanding amount should always be greater than or equal to zero.

**Validates: Requirements 1.4**

### Property 3: Total Paid Equals Sum of Captured Payments

*For any* subscription, the total paid should equal the sum of all CAPTURED payment finalAmounts.

**Validates: Requirements 1.5**

### Property 4: Payment Validation Rejects Invalid Amounts

*For any* payment with amount less than or equal to zero, validation should reject it.

**Validates: Requirements 2.1, 2.3**

### Property 5: Payment Validation Rejects Excessive Amounts

*For any* payment with amount exceeding 150% of plan price, validation should reject it.

**Validates: Requirements 2.2, 2.4**

### Property 6: Discount Cannot Exceed Payment Amount

*For any* payment with discount, the final amount should always be greater than or equal to zero.

**Validates: Requirements 2.5, 3.4**

### Property 7: Percentage Discount Calculation

*For any* payment with percentage discount, the discount amount should equal (amount × percentage) / 100.

**Validates: Requirements 3.1**

### Property 8: Fixed Discount Calculation

*For any* payment with fixed amount discount, the discount amount should equal the discount value.

**Validates: Requirements 3.2**

### Property 9: Final Amount Calculation

*For any* payment, the final amount should equal amount minus discount amount.

**Validates: Requirements 3.3**

### Property 10: Subscription Status Based on Payment

*For any* subscription with outstanding amount equal to zero, the status should be ACTIVE (if within period).

**Validates: Requirements 5.2**

### Property 11: Subscription Status Based on Outstanding

*For any* subscription with outstanding amount greater than zero, the status should be PENDING or INACTIVE.

**Validates: Requirements 5.3, 5.7**

### Property 12: Dashboard Totals Match Individual Calculations

*For any* gym, the sum of individual subscription outstanding amounts should equal the dashboard total outstanding.

**Validates: Requirements 16.4, 16.10**

### Property 13: Revenue Includes Refunds

*For any* gym, the total revenue should equal sum of CAPTURED payments minus sum of REFUNDED payments.

**Validates: Requirements 12.1, 12.2**

### Property 14: Analytics Use Same Calculation Service

*For any* subscription, the outstanding amount shown in member list should equal the outstanding amount in analytics.

**Validates: Requirements 16.1, 16.2, 16.6**

## Error Handling

### Validation Errors

All validation errors should be returned to the user with clear, actionable messages:

```typescript
// Payment validation errors
- "Payment amount must be greater than zero"
- "Payment amount exceeds 150% of plan price"
- "Discount cannot exceed payment amount"
- "Discount exceeds 75% of plan price" (warning)

// Discount validation errors
- "Discount value cannot be negative"
- "Percentage discount cannot exceed 100%"
- "Fixed discount amount cannot exceed payment amount"
```

### Calculation Errors

If financial calculations fail, return safe defaults:

```typescript
try {
  const financials = financialService.calculateFinancials(input);
  return financials;
} catch (error) {
  console.error('Financial calculation error:', error);
  return {
    totalPaid: 0,
    totalDiscounts: 0,
    outstandingAmount: input.planPrice,
    isFullyPaid: false
  };
}
```

### Database Transaction Errors

All payment and subscription operations should be wrapped in transactions:

```typescript
await prisma.$transaction(async (tx) => {
  // Create payment
  const payment = await tx.payment.create({ ... });
  
  // Update subscription
  await tx.gymSubscription.update({ ... });
  
  // Create audit log
  await tx.auditLog.create({ ... });
});
```

## Testing Strategy

### Unit Tests

**FinancialCalculationService Tests**:
- Test `calculateFinancials()` with various payment combinations
- Test `validatePayment()` with valid and invalid amounts
- Test `calculateDiscountAmount()` for percentage and fixed discounts
- Test `calculateFinalAmount()` with various discount amounts
- Test edge cases: empty payments array, null values, negative amounts

**Example Unit Tests**:
```typescript
describe('FinancialCalculationService', () => {
  it('should calculate zero outstanding for fully paid subscription', () => {
    const result = service.calculateFinancials({
      planPrice: 1000,
      payments: [{ status: 'CAPTURED', finalAmount: 1000 }]
    });
    expect(result.outstandingAmount).toBe(0);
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

### Property-Based Tests

**Test Configuration**:
- Minimum 100 iterations per property test
- Use fast-check library for TypeScript
- Tag each test with property number and feature name

**Property Test Examples**:
```typescript
import fc from 'fast-check';

describe('Property Tests: Financial Consistency', () => {
  it('Property 1: Financial calculations are consistent', () => {
    fc.assert(
      fc.property(
        fc.record({
          planPrice: fc.float({ min: 0, max: 100000 }),
          payments: fc.array(fc.record({
            status: fc.constantFrom('CAPTURED', 'PENDING', 'FAILED'),
            finalAmount: fc.float({ min: 0, max: 10000 })
          }))
        }),
        (input) => {
          const result1 = service.calculateFinancials(input);
          const result2 = service.calculateFinancials(input);
          expect(result1).toEqual(result2);
        }
      ),
      { numRuns: 100 }
    );
  });
  // Feature: gym-financial-consistency, Property 1: Financial calculations are consistent

  it('Property 2: Outstanding amount is non-negative', () => {
    fc.assert(
      fc.property(
        fc.record({
          planPrice: fc.float({ min: 0, max: 100000 }),
          payments: fc.array(fc.record({
            status: fc.constantFrom('CAPTURED', 'PENDING', 'FAILED'),
            finalAmount: fc.float({ min: 0, max: 10000 })
          }))
        }),
        (input) => {
          const result = service.calculateFinancials(input);
          expect(result.outstandingAmount).toBeGreaterThanOrEqual(0);
        }
      ),
      { numRuns: 100 }
    );
  });
  // Feature: gym-financial-consistency, Property 2: Outstanding amount is non-negative
});
```

### Integration Tests

- Test complete payment recording flow with financial calculations
- Test member list retrieval with financial data
- Test dashboard analytics calculations
- Test reconciliation report generation
- Test subscription status updates based on payments

### End-to-End Tests

- Admin creates member with payment → verify financials in member list
- Admin records additional payment → verify updated financials
- Admin views dashboard → verify totals match individual members
- Subscription expires → verify status update and financials remain accurate

## Migration Strategy

### Phase 1: Add FinancialCalculationService

1. Create `FinancialCalculationService` class
2. Add unit tests for all calculation methods
3. Deploy service without using it yet

### Phase 2: Update Read Operations

1. Update `getMembers.ts` to use `FinancialCalculationService`
2. Update dashboard analytics to use `FinancialCalculationService`
3. Test thoroughly in staging environment
4. Deploy to production

### Phase 3: Update Write Operations

1. Update `createMemberInvite.ts` to use `FinancialCalculationService`
2. Remove `totalPaid` and `outstandingAmount` updates
3. Test payment recording flows
4. Deploy to production

### Phase 4: Database Schema Migration

1. Create migration to remove `totalPaid` and `outstandingAmount` columns
2. Run migration in staging
3. Verify all functionality works without these columns
4. Run migration in production

### Phase 5: Cleanup

1. Remove `updateOutstandingAmount()` from `subscriptionManagementService`
2. Remove `recalculateSubscriptionTotals()` from `subscriptionManagementService`
3. Remove `upgradeSubscription()` from `subscriptionManagementService`
4. Update documentation

## Performance Considerations

### Calculation Performance

- Financial calculations are simple arithmetic operations (O(n) where n = number of payments)
- Typical subscription has 1-12 payments, so performance impact is minimal
- No caching needed for calculations

### Database Query Optimization

- Always include payments in subscription queries to avoid N+1 queries
- Use `include: { payments: { where: { status: 'CAPTURED' } } }` to filter at database level
- Consider adding index on `Payment.status` if not already present

### Dashboard Performance

- For large gyms (>1000 members), consider pagination
- Cache dashboard analytics for 5 minutes
- Use database aggregation where possible

## Security Considerations

### Payment Validation

- Always validate payment amounts on server side
- Never trust client-provided financial calculations
- Log all payment validation failures for audit

### Access Control

- Only gym admins can record payments
- Only gym owners can view financial reports
- Audit all financial operations

### Data Integrity

- Use database transactions for all financial operations
- Validate data consistency before and after operations
- Log all financial changes with user ID and timestamp

## Monitoring and Alerts

### Key Metrics

- Financial calculation errors per hour
- Payment validation failure rate
- Average calculation time
- Dashboard load time

### Alerts

- Alert if financial calculation error rate > 1%
- Alert if payment validation failure rate > 10%
- Alert if dashboard load time > 3 seconds

## Conclusion

This design centralizes all financial calculations into a single `FinancialCalculationService`, eliminating the three conflicting calculation methods that currently exist. By removing stored calculated fields and ensuring all components use the same calculation logic, we achieve 100% financial data consistency.

The design prioritizes simplicity for less-educated users while maintaining accuracy through comprehensive validation and property-based testing. The migration strategy allows for incremental deployment with minimal risk, and the monitoring plan ensures ongoing data integrity.
