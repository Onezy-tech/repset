# Financial System API Documentation

## Overview

The gym financial system provides a centralized, consistent approach to calculating and managing member subscription finances. All financial calculations are performed by the `FinancialCalculationService`, ensuring data consistency across the application.

## Core Concepts

### Financial Calculation Service

The `FinancialCalculationService` is the single source of truth for all financial calculations. It provides:

- **Outstanding Amount Calculation**: `max(0, plan_price - total_paid)`
- **Total Paid Calculation**: Sum of all CAPTURED payment finalAmounts
- **Discount Calculation**: Percentage or fixed amount discounts
- **Payment Validation**: Business rule validation for payment amounts

### Subscription Status

Subscriptions can have the following statuses:
- `PENDING`: Created but awaiting payment
- `ACTIVE`: Fully paid and within subscription period
- `INACTIVE`: Has outstanding amount
- `SUSPENDED`: Manually suspended by admin
- `EXPIRED`: Subscription period has ended
- `CANCELLED`: Permanently cancelled

### Payment Status

Payments can have the following statuses:
- `CAPTURED`: Successfully processed and counted toward subscription
- `PENDING`: Awaiting processing
- `FAILED`: Payment failed
- `REFUNDED`: Payment was refunded (subtracted from revenue)

## API Endpoints

### Get Members with Financial Data

**Endpoint**: `gym.members.getMembers`

**Description**: Retrieves all members for a gym with calculated financial information.

**Input**:
```typescript
{
  gymId: string;
  page?: number;
  limit?: number;
  search?: string;
}
```

**Output**:
```typescript
{
  members: Array<{
    id: string;
    name: string;
    email: string;
    subscription: {
      id: string;
      status: SubscriptionStatus;
      planName: string;
      planPrice: number;
      startDate: Date;
      currentPeriodEnd: Date;
      financials: {
        totalPaid: number;
        totalDiscounts: number;
        outstandingAmount: number;
        isFullyPaid: boolean;
      };
    };
  }>;
  total: number;
}
```

**Example**:
```typescript
const members = await trpc.gym.members.getMembers.query({
  gymId: "gym_123"
});
```

### Get Dashboard Financials

**Endpoint**: `gym.dashboard.getFinancials`

**Description**: Retrieves aggregated financial analytics for a gym.

**Input**:
```typescript
{
  gymId: string;
}
```

**Output**:
```typescript
{
  totalRevenue: number;
  totalOutstanding: number;
  totalDiscounts: number;
  paymentCollectionRate: number;
  averageRevenuePerMember: number;
}
```

**Example**:
```typescript
const financials = await trpc.gym.dashboard.getFinancials.query({
  gymId: "gym_123"
});
```

### Record Payment

**Endpoint**: `gym.payments.recordPayment`

**Description**: Records a manual payment with validation.

**Input**:
```typescript
{
  subscriptionId: string;
  amount: number;
  paymentDate: Date;
  paymentType: PaymentType;
  discount?: {
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
    reason?: string;
  };
  receiptNumber?: string;
  notes?: string;
}
```

**Output**:
```typescript
{
  payment: {
    id: string;
    amount: number;
    finalAmount: number;
    discountAmount: number;
    status: PaymentStatus;
  };
  subscription: {
    id: string;
    status: SubscriptionStatus;
  };
}
```

**Validation Rules**:
- Amount must be greater than zero
- Amount cannot exceed 150% of plan price
- Discount cannot result in negative final amount
- Discount > 75% of plan price shows warning

**Example**:
```typescript
const result = await trpc.gym.payments.recordPayment.mutate({
  subscriptionId: "sub_123",
  amount: 1000,
  paymentDate: new Date(),
  paymentType: "CASH",
  discount: {
    type: "PERCENTAGE",
    value: 10,
    reason: "Early payment discount"
  }
});
```

### Create Subscription

**Endpoint**: `gym.subscriptions.create`

**Description**: Creates a new subscription with PENDING status.

**Input**:
```typescript
{
  gymId: string;
  memberProfileId: string;
  planId: string;
  startDate: Date;
  autoRenewal?: boolean;
}
```

**Output**:
```typescript
{
  subscription: {
    id: string;
    status: 'PENDING';
    planId: string;
    startDate: Date;
    currentPeriodEnd: Date;
  };
}
```

**Example**:
```typescript
const subscription = await trpc.gym.subscriptions.create.mutate({
  gymId: "gym_123",
  memberProfileId: "member_456",
  planId: "plan_789",
  startDate: new Date()
});
```

### Extend Subscription

**Endpoint**: `gym.subscriptions.extend`

**Description**: Extends a subscription by a specified number of days.

**Input**:
```typescript
{
  subscriptionId: string;
  extensionDays: number;
  reason: string;
}
```

**Output**:
```typescript
{
  subscription: {
    id: string;
    currentPeriodEnd: Date;
  };
}
```

**Validation Rules**:
- Extension days must be > 0
- Extension days must be <= 365
- Only ACTIVE or EXPIRED subscriptions can be extended

**Example**:
```typescript
const result = await trpc.gym.subscriptions.extend.mutate({
  subscriptionId: "sub_123",
  extensionDays: 30,
  reason: "Loyalty reward"
});
```

### Schedule Plan Change

**Endpoint**: `gym.subscriptions.schedulePlanChange`

**Description**: Schedules a plan change to take effect at the next billing cycle.

**Input**:
```typescript
{
  subscriptionId: string;
  newPlanId: string;
}
```

**Output**:
```typescript
{
  subscription: {
    id: string;
    scheduledPlanChange: {
      newPlanId: string;
      effectiveDate: Date;
    };
  };
}
```

**Example**:
```typescript
const result = await trpc.gym.subscriptions.schedulePlanChange.mutate({
  subscriptionId: "sub_123",
  newPlanId: "plan_premium"
});
```

### Generate Reconciliation Report

**Endpoint**: `gym.reports.reconciliation`

**Description**: Generates a financial reconciliation report for all subscriptions.

**Input**:
```typescript
{
  gymId: string;
}
```

**Output**:
```typescript
{
  report: Array<{
    subscriptionId: string;
    memberName: string;
    planPrice: number;
    totalPaid: number;
    outstandingAmount: number;
    paymentCount: number;
    lastPaymentDate: Date | null;
  }>;
}
```

**Example**:
```typescript
const report = await trpc.gym.reports.reconciliation.query({
  gymId: "gym_123"
});
```

## Services

### FinancialCalculationService

**Location**: `src/server/services/gym/financial/FinancialCalculationService.ts`

**Methods**:

#### calculateFinancials()
Calculates financial totals for a subscription.

```typescript
calculateFinancials(input: {
  planPrice: number;
  payments: Payment[];
}): {
  totalPaid: number;
  totalDiscounts: number;
  outstandingAmount: number;
  isFullyPaid: boolean;
}
```

#### validatePayment()
Validates payment amount against business rules.

```typescript
validatePayment(input: {
  amount: number;
  planPrice: number;
  discount?: {
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
  };
}): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}
```

#### calculateDiscountAmount()
Calculates discount amount based on type.

```typescript
calculateDiscountAmount(
  amount: number,
  discount: {
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
  }
): number
```

#### calculateFinalAmount()
Calculates final amount after discount.

```typescript
calculateFinalAmount(
  amount: number,
  discountAmount: number
): number
```

### DashboardAnalyticsService

**Location**: `src/server/services/gym/analytics/DashboardAnalyticsService.ts`

**Methods**:

#### calculateDashboardFinancials()
Calculates aggregated financial metrics for a gym.

```typescript
calculateDashboardFinancials(gymId: string): Promise<{
  totalRevenue: number;
  totalOutstanding: number;
  totalDiscounts: number;
  paymentCollectionRate: number;
  averageRevenuePerMember: number;
}>
```

### ReconciliationService

**Location**: `src/server/services/gym/financial/ReconciliationService.ts`

**Methods**:

#### generateReport()
Generates a reconciliation report for all subscriptions.

```typescript
generateReport(gymId: string): Promise<ReconciliationReport[]>
```

### AuditTrailService

**Location**: `src/server/services/gym/financial/AuditTrailService.ts`

**Methods**:

#### logPaymentCreation()
Logs payment creation to audit trail.

```typescript
logPaymentCreation(
  paymentId: string,
  userId: string,
  details: object
): Promise<void>
```

#### logPaymentStatusChange()
Logs payment status change to audit trail.

```typescript
logPaymentStatusChange(
  paymentId: string,
  oldStatus: PaymentStatus,
  newStatus: PaymentStatus,
  userId: string,
  reason?: string
): Promise<void>
```

#### logSubscriptionStatusChange()
Logs subscription status change to audit trail.

```typescript
logSubscriptionStatusChange(
  subscriptionId: string,
  oldStatus: SubscriptionStatus,
  newStatus: SubscriptionStatus,
  userId: string,
  reason?: string
): Promise<void>
```

## Error Handling

All API endpoints return standardized error responses:

```typescript
{
  error: {
    code: string;
    message: string;
    details?: object;
  };
}
```

### Common Error Codes

- `VALIDATION_ERROR`: Input validation failed
- `PAYMENT_VALIDATION_FAILED`: Payment amount validation failed
- `SUBSCRIPTION_NOT_FOUND`: Subscription does not exist
- `UNAUTHORIZED`: User lacks permission
- `INTERNAL_ERROR`: Unexpected server error

## Best Practices

1. **Always use FinancialCalculationService**: Never calculate financial values manually
2. **Validate before creating payments**: Use `validatePayment()` before recording payments
3. **Use transactions**: Wrap payment and subscription updates in database transactions
4. **Log all financial operations**: Use AuditTrailService for compliance
5. **Handle refunds correctly**: Subtract refunded amounts from revenue calculations
6. **Check subscription status**: Verify subscription is in valid state before operations

## Migration Notes

If migrating from the old system:
1. Remove any code that reads `totalPaid` or `outstandingAmount` from database
2. Replace with calls to `FinancialCalculationService.calculateFinancials()`
3. Remove any manual calculation logic
4. Ensure all payment operations use validation
5. Run the database migration to remove deprecated fields

## Support

For questions or issues, refer to:
- Design Document: `.kiro/specs/gym-financial-consistency/design.md`
- Requirements Document: `.kiro/specs/gym-financial-consistency/requirements.md`
- Migration Guide: `docs/FINANCIAL_SYSTEM_MIGRATION_GUIDE.md`
