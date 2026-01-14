# Manual Platform Payment Processing

This document explains how to manually record platform subscription payments (when gym owners pay outside of Razorpay).

## Overview

The system now supports recording manual payments for platform subscriptions while maintaining all subscription logic including:
- ✅ Subscription activation
- ✅ Gym status updates
- ✅ Payment history tracking
- ✅ Invoice generation
- ✅ Audit logging
- ✅ Analytics integration

## Use Cases

- Gym owner pays via bank transfer
- Gym owner pays with cash
- Gym owner pays with cheque
- Payment gateway is temporarily unavailable
- Special payment arrangements

## API Endpoint

### Record Manual Payment

**Endpoint:** `superAdmin.subscriptions.recordManualPayment`

**Access:** Super Admin only

**Input Schema:**
```typescript
{
  subscriptionId: string;        // CUID of the platform subscription
  amount: number;                // Payment amount (must be positive)
  paymentType?: "CASH" | "BANK_TRANSFER" | "CHEQUE" | "UPI" | "OTHER";
  notes?: string;                // Optional payment notes
  paymentDate?: Date;            // Optional custom payment date (defaults to now)
  activateSubscription?: boolean; // Auto-activate subscription (default: true)
}
```

**Response:**
```typescript
{
  success: true;
  data: {
    payment: {
      id: string;
      amount: number;
      receiptNumber: string;
      status: "CAPTURED";
      createdAt: Date;
    };
    subscription: {
      id: string;
      status: "ACTIVE" | "INACTIVE";
      currentPeriodEnd: Date;
    } | null;
  };
  message: string;
}
```

## How It Works

### 1. Payment Recording
- Creates a payment record with `isManual: true`
- Generates a unique receipt number (format: `PLAT-MAN-{timestamp}`)
- Sets payment status to `CAPTURED` immediately
- Records the admin who processed the payment
- Links payment to the platform subscription

### 2. Subscription Activation (Optional)
If `activateSubscription: true`:
- Updates subscription status to `ACTIVE`
- Sets trial status to `CONVERTED`
- Calculates billing period based on plan duration
- Updates all associated gym statuses to `ACTIVE`
- Invalidates subscription cache

### 3. Invoice Generation
- Automatically generates an invoice for the payment
- Sends invoice notification to gym owner
- Records invoice in payment history

### 4. Audit Trail
All manual payments are tracked with:
- Who recorded the payment (`recordedByAdminId`)
- When it was recorded
- Payment method used
- Any notes added

## Example Usage

### Using tRPC Client

```typescript
// Record manual payment and activate subscription
const result = await trpc.superAdmin.subscriptions.recordManualPayment.mutate({
  subscriptionId: "clx123abc...",
  amount: 5000,
  paymentType: "BANK_TRANSFER",
  notes: "Bank transfer received on 2024-01-15. Reference: TXN123456",
  activateSubscription: true,
});

console.log(result.data.payment.receiptNumber); // PLAT-MAN-1705334400000
console.log(result.data.subscription?.status);  // ACTIVE
```

### Record Payment Without Activation

```typescript
// Record payment but don't activate yet (for verification)
const result = await trpc.superAdmin.subscriptions.recordManualPayment.mutate({
  subscriptionId: "clx123abc...",
  amount: 5000,
  paymentType: "CHEQUE",
  notes: "Cheque #123456 - pending clearance",
  activateSubscription: false,
});

// Later, manually activate using existing endpoint
await trpc.superAdmin.subscriptions.updateSubscription.mutate({
  subscriptionId: "clx123abc...",
  status: "ACTIVE",
});
```

## Payment Types

| Type | Description | Use Case |
|------|-------------|----------|
| `CASH` | Cash payment | In-person payment |
| `BANK_TRANSFER` | Direct bank transfer | Online banking, NEFT, RTGS, IMPS |
| `CHEQUE` | Cheque payment | Traditional payment method |
| `UPI` | UPI payment | PhonePe, Google Pay, Paytm |
| `OTHER` | Other payment methods | Custom arrangements |

## Important Notes

### Payment Amount
- Must match the plan price (no validation enforced, but recommended)
- Amount is recorded in INR
- No automatic discount calculation for manual payments

### Receipt Numbers
- Format: `PLAT-MAN-{timestamp}`
- Unique and sequential
- Used for tracking and reconciliation

### Subscription Logic
All standard subscription logic applies:
- Gym limit enforcement
- Billing period calculation
- Status transitions
- Notification sending

### Razorpay Integration
- Manual payments bypass Razorpay completely
- No `razorpaySubscriptionId` is created
- Recurring billing will NOT work for manual payments
- Renewals must also be processed manually

## Workflow Example

### Scenario: Gym Owner Pays via Bank Transfer

1. **Gym owner contacts support** requesting bank transfer payment
2. **Support provides bank details** and subscription amount
3. **Gym owner transfers money** and sends proof
4. **Super admin verifies payment** in bank account
5. **Super admin records payment:**
   ```typescript
   await trpc.superAdmin.subscriptions.recordManualPayment.mutate({
     subscriptionId: gymOwner.subscriptionId,
     amount: 5000,
     paymentType: "BANK_TRANSFER",
     notes: "Bank transfer verified. Ref: TXN789012. Date: 2024-01-15",
     activateSubscription: true,
   });
   ```
6. **System automatically:**
   - Records payment
   - Activates subscription
   - Updates gym status to ACTIVE
   - Generates and sends invoice
   - Updates analytics

## Security Considerations

- ✅ Only super admins can record manual payments
- ✅ All payments are audited with admin ID
- ✅ Receipt numbers are unique and traceable
- ✅ Payment history is immutable
- ⚠️ No automatic refund support for manual payments
- ⚠️ Manual payments require manual renewal tracking

## Limitations

1. **No Recurring Billing**: Manual payments don't create Razorpay subscriptions, so automatic renewals won't work
2. **Manual Renewals**: Each renewal must be processed manually
3. **No Refunds**: Refund processing must be handled outside the system
4. **Limited Gateway Integration**: No payment gateway webhooks or status updates

## Monitoring & Analytics

Manual payments are included in:
- ✅ Payment history reports
- ✅ Revenue analytics
- ✅ Subscription analytics
- ✅ Invoice records
- ✅ Audit logs

Filter by `isManual: true` to separate manual from automated payments.

## Troubleshooting

### Payment Recorded but Subscription Not Activated
- Check if `activateSubscription` was set to `false`
- Manually activate using `updateSubscription` endpoint
- Verify gym limit hasn't been exceeded

### Invoice Not Generated
- Check server logs for invoice generation errors
- Invoice generation failure doesn't block payment recording
- Manually generate invoice if needed

### Gym Status Not Updated
- Verify subscription was activated
- Check gym status management service logs
- Manually update gym status if needed

## Related Documentation

- [Platform Subscription Service](../src/server/services/platform/subscriptionService.ts)
- [Super Admin Subscriptions Router](../src/server/api/routers/superAdmin/subscriptions.ts)
- [Invoice Notification Service](../src/server/services/platform/invoiceNotificationService.ts)
