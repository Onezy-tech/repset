# Quick Start: Manual Platform Payments

## For Super Admins

### Recording a Manual Payment (UI)

1. **Navigate to Subscriptions**
   - Go to Super Admin Dashboard
   - Click "Subscription Management"

2. **Find the Subscription**
   - Search for the gym owner by name or email
   - Click on their subscription to view details

3. **Record Payment**
   - Go to the "Management" tab
   - Click "Record Manual Payment" button
   - Fill in the form:
     - **Amount**: Enter the payment amount (defaults to plan price)
     - **Payment Method**: Select how they paid
     - **Notes**: Add transaction reference, date, or verification details
     - **Activate Subscription**: Keep checked to activate immediately
   - Click "Record Payment"

4. **Verify**
   - Check the "Payment History" tab
   - Verify subscription status is "ACTIVE"
   - Confirm invoice was generated

### Common Scenarios

#### Scenario 1: Bank Transfer Received
```
Amount: ₹5,000
Payment Method: Bank Transfer
Notes: "NEFT transfer received. Ref: N123456789. Date: 15-Jan-2024. Verified in bank statement."
Activate: ✓ Yes
```

#### Scenario 2: Cash Payment
```
Amount: ₹5,000
Payment Method: Cash
Notes: "Cash received from gym owner on 15-Jan-2024. Receipt issued."
Activate: ✓ Yes
```

#### Scenario 3: Cheque (Pending Clearance)
```
Amount: ₹5,000
Payment Method: Cheque
Notes: "Cheque #123456 received. Bank: HDFC. Pending clearance."
Activate: ✗ No (activate after clearance)
```

### Using the API (Programmatic)

```typescript
import { api } from "@/trpc";

// Record payment
const result = await api.superAdmin.subscriptions.recordManualPayment.mutate({
  subscriptionId: "clx123abc...",
  amount: 5000,
  paymentType: "BANK_TRANSFER",
  notes: "Bank transfer verified. Ref: TXN123456",
  activateSubscription: true,
});

console.log(result.data.payment.receiptNumber); // PLAT-MAN-1705334400000
```

## For Developers

### Backend Service

```typescript
import { createManualPlatformPayment, activatePlatformSubscription } from "@/server/services/platform/subscriptionService";

// Create manual payment
const payment = await createManualPlatformPayment(ctx, {
  userId: "user_123",
  subscriptionId: "sub_123",
  amount: 5000,
  recordedByAdminId: "admin_123",
  paymentType: "BANK_TRANSFER",
  notes: "Payment verified",
});

// Activate subscription
const subscription = await activatePlatformSubscription(
  ctx,
  "sub_123",
  undefined, // no razorpay ID
  true // isManualActivation
);
```

### Key Functions

| Function | Purpose |
|----------|---------|
| `createManualPlatformPayment()` | Create manual payment record |
| `activatePlatformSubscription()` | Activate subscription |
| `createInvoiceNotificationService()` | Generate invoice |

## Troubleshooting

### Payment Recorded but Subscription Not Active
**Solution:** The "Activate Subscription" checkbox was unchecked. Manually activate:
1. Go to subscription details
2. Management tab
3. Update status to "ACTIVE"

### Invoice Not Generated
**Solution:** Check server logs. Invoice generation failure doesn't block payment. Manually generate if needed.

### Gym Status Not Updated
**Solution:** Verify subscription was activated. Check gym status management service logs.

## Important Notes

⚠️ **Manual Payments Don't Support Auto-Renewal**
- Each renewal must be processed manually
- Set reminders for renewal dates
- Consider migrating to Razorpay for auto-renewal

✅ **All Subscription Logic Works**
- Gym limits enforced
- Billing periods calculated
- Status transitions handled
- Notifications sent

📝 **Audit Trail**
- Every payment records who processed it
- Receipt numbers are unique
- Payment history is immutable

## Quick Reference

### Payment Types
- `BANK_TRANSFER` - Bank transfers (NEFT, RTGS, IMPS)
- `CASH` - Cash payments
- `CHEQUE` - Cheque payments
- `UPI` - UPI payments (PhonePe, GPay, etc.)
- `OTHER` - Other payment methods

### Receipt Number Format
`PLAT-MAN-{timestamp}`

Example: `PLAT-MAN-1705334400000`

### Required Permissions
- Super Admin role only
- Access to subscription management

## Need Help?

- **Detailed Guide**: See `docs/MANUAL_PLATFORM_PAYMENTS.md`
- **Implementation Summary**: See `docs/MANUAL_PLATFORM_PAYMENTS_SUMMARY.md`
- **Code**: Check `src/server/services/platform/subscriptionService.ts`
