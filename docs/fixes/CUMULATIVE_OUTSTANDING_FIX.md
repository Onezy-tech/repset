# Cumulative Outstanding Amount Fix

## Issue Description

**Problem**: When a member renews their subscription without paying the previous outstanding amount, the old outstanding was being overwritten instead of accumulated.

**Scenario**:
1. Renew with Premium Monthly (₹2,499) → Outstanding: ₹2,499
2. Mark as EXPIRED (member didn't pay) → Outstanding: ₹2,499
3. Renew with Basic Monthly (₹1,499) → Outstanding: ₹1,499 ❌ (WRONG!)

**Expected Behavior**:
- Old outstanding: ₹2,499
- New plan: ₹1,499
- **Total Outstanding: ₹3,998** ✅ (CORRECT!)

## Root Cause

The `getMembers` service was only calculating outstanding for the **active subscription**, not across all subscriptions for the member:

```typescript
// OLD CODE - Only looked at active subscription
const activeSubscription = profile.gymSubscriptions.find(
  (sub) => sub.status === SubscriptionStatus.ACTIVE
) || profile.gymSubscriptions[0];

const financials = financialService.calculateFinancials({
  planPrice: activeSubscription?.plan?.price ?? 0,
  payments: activeSubscription?.payments ?? [],
});
```

This meant:
- Only the active subscription's outstanding was shown
- Previous unpaid subscriptions were ignored
- Outstanding amounts didn't accumulate

## Solution

Changed the calculation to sum outstanding amounts across **ALL subscriptions** for the member:

```typescript
// NEW CODE - Calculates across all subscriptions
let totalOutstanding = 0;
let totalPaidAcrossAll = 0;
let totalDiscountsAcrossAll = 0;

// Calculate outstanding for each subscription and sum them up
profile.gymSubscriptions.forEach((subscription) => {
  const planPrice = subscription.plan?.price ?? 0;
  const financials = financialService.calculateFinancials({
    planPrice,
    payments: subscription.payments ?? [],
  });
  
  totalOutstanding += financials.outstandingAmount;
  totalPaidAcrossAll += financials.totalPaid;
  totalDiscountsAcrossAll += financials.totalDiscounts;
});
```

## How It Works Now

### Scenario 1: Single Subscription
```
Subscription 1: Premium Monthly (₹2,499)
  - Plan Price: ₹2,499
  - Paid: ₹0
  - Discounts: ₹0
  - Outstanding: ₹2,499

Total Outstanding: ₹2,499 ✅
```

### Scenario 2: Renewal Without Payment
```
Subscription 1: Premium Monthly (₹2,499) - EXPIRED
  - Plan Price: ₹2,499
  - Paid: ₹0
  - Discounts: ₹0
  - Outstanding: ₹2,499

Subscription 2: Basic Monthly (₹1,499) - ACTIVE
  - Plan Price: ₹1,499
  - Paid: ₹0
  - Discounts: ₹0
  - Outstanding: ₹1,499

Total Outstanding: ₹2,499 + ₹1,499 = ₹3,998 ✅
```

### Scenario 3: Partial Payment on Old Subscription
```
Subscription 1: Premium Monthly (₹2,499) - EXPIRED
  - Plan Price: ₹2,499
  - Paid: ₹1,000
  - Discounts: ₹500
  - Outstanding: ₹2,499 - ₹1,000 - ₹500 = ₹999

Subscription 2: Basic Monthly (₹1,499) - ACTIVE
  - Plan Price: ₹1,499
  - Paid: ₹0
  - Discounts: ₹0
  - Outstanding: ₹1,499

Total Outstanding: ₹999 + ₹1,499 = ₹2,498 ✅
```

### Scenario 4: Multiple Renewals
```
Subscription 1: Premium Monthly (₹2,499) - EXPIRED
  - Outstanding: ₹2,499

Subscription 2: Basic Monthly (₹1,499) - EXPIRED
  - Outstanding: ₹1,499

Subscription 3: Premium Monthly (₹2,499) - ACTIVE
  - Outstanding: ₹2,499

Total Outstanding: ₹2,499 + ₹1,499 + ₹2,499 = ₹6,497 ✅
```

## Business Logic

### Outstanding Accumulation Rules

1. **Per-Subscription Calculation**:
   ```
   Subscription Outstanding = Plan Price - Total Paid - Total Discounts
   ```

2. **Member Total Outstanding**:
   ```
   Member Outstanding = Sum of all subscription outstandings
   ```

3. **Payment Application**:
   - Payments are linked to specific subscriptions
   - Each payment reduces that subscription's outstanding
   - Total outstanding is recalculated across all subscriptions

4. **Discount Application**:
   - Discounts are linked to specific subscriptions
   - Each discount reduces that subscription's outstanding
   - Total outstanding is recalculated across all subscriptions

### Why This Makes Sense

1. **Debt Tracking**: Members owe money for each subscription they've had
2. **Historical Accuracy**: Past unpaid subscriptions don't disappear
3. **Financial Integrity**: Total outstanding reflects actual debt
4. **Payment Flexibility**: Members can pay off old or new subscriptions

## Impact on UI

### Member Table
- **Outstanding column** now shows cumulative outstanding across all subscriptions
- Members with multiple unpaid subscriptions show higher outstanding
- Accurate representation of total debt

### Subscription Management Modal
- Shows individual subscription outstanding
- Payment reduces specific subscription's outstanding
- Total member outstanding updates automatically

### Payment Collection
- Payments are applied to specific subscriptions
- Each payment reduces that subscription's outstanding
- Member's total outstanding recalculates automatically

## Example User Flow

### Flow 1: Accumulating Outstanding
```
1. Member joins with Premium Monthly (₹2,499)
   → Outstanding: ₹2,499

2. Member doesn't pay, subscription expires
   → Outstanding: ₹2,499 (still owed)

3. Admin renews with Basic Monthly (₹1,499)
   → Outstanding: ₹3,998 (₹2,499 + ₹1,499)

4. Member pays ₹2,000 on Basic Monthly subscription
   → Basic Monthly Outstanding: ₹0 (₹1,499 - ₹2,000 = -₹501, clamped to ₹0)
   → Premium Monthly Outstanding: ₹2,499 (unchanged)
   → Total Outstanding: ₹2,499

5. Member pays ₹2,499 on Premium Monthly subscription
   → Premium Monthly Outstanding: ₹0
   → Total Outstanding: ₹0 ✅
```

### Flow 2: Paying Off Old Debt
```
1. Member has 3 expired subscriptions
   → Subscription 1: ₹2,499 outstanding
   → Subscription 2: ₹1,499 outstanding
   → Subscription 3: ₹2,499 outstanding
   → Total: ₹6,497 outstanding

2. Admin collects ₹2,499 for Subscription 1
   → Subscription 1: ₹0 outstanding
   → Total: ₹3,998 outstanding

3. Admin collects ₹3,998 for remaining subscriptions
   → All subscriptions: ₹0 outstanding
   → Total: ₹0 outstanding ✅
```

## Technical Details

### Calculation Flow
```
For each member:
  1. Get all subscriptions for this member
  2. For each subscription:
     a. Get plan price
     b. Get all payments for this subscription
     c. Calculate: Outstanding = Price - Paid - Discounts
  3. Sum all subscription outstandings
  4. Return total outstanding for member
```

### Performance Considerations
- Calculation done in-memory (no extra DB queries)
- Efficient loop through subscriptions
- Uses existing payment data
- No impact on query performance

### Data Integrity
- Each subscription maintains its own financial state
- Payments are always linked to specific subscriptions
- No cross-subscription payment application
- Clear audit trail per subscription

## Edge Cases Handled

### Case 1: Overpayment on One Subscription
```
Subscription 1: ₹2,499 plan, paid ₹3,000
  → Outstanding: ₹0 (clamped, no negative)
Subscription 2: ₹1,499 plan, paid ₹0
  → Outstanding: ₹1,499
Total Outstanding: ₹1,499 ✅
```

### Case 2: All Subscriptions Fully Paid
```
Subscription 1: ₹2,499 plan, paid ₹2,499
  → Outstanding: ₹0
Subscription 2: ₹1,499 plan, paid ₹1,499
  → Outstanding: ₹0
Total Outstanding: ₹0 ✅
```

### Case 3: Mix of Paid and Unpaid
```
Subscription 1: ₹2,499 plan, paid ₹2,499
  → Outstanding: ₹0
Subscription 2: ₹1,499 plan, paid ₹500
  → Outstanding: ₹999
Subscription 3: ₹2,499 plan, paid ₹0
  → Outstanding: ₹2,499
Total Outstanding: ₹3,498 ✅
```

## Testing Scenarios

### Test 1: Basic Accumulation
1. Create subscription with ₹2,499 plan
2. Don't pay, mark as EXPIRED
3. Renew with ₹1,499 plan
4. **Verify**: Outstanding shows ₹3,998

### Test 2: Payment Reduces Correct Subscription
1. Member has 2 subscriptions with outstanding
2. Pay ₹1,000 on Subscription 1
3. **Verify**: Subscription 1 outstanding reduced
4. **Verify**: Subscription 2 outstanding unchanged
5. **Verify**: Total outstanding reduced by ₹1,000

### Test 3: Discount Reduces Correct Subscription
1. Member has 2 subscriptions with outstanding
2. Apply ₹500 discount on Subscription 1
3. **Verify**: Subscription 1 outstanding reduced by ₹500
4. **Verify**: Subscription 2 outstanding unchanged
5. **Verify**: Total outstanding reduced by ₹500

### Test 4: Multiple Renewals
1. Create subscription, don't pay
2. Renew, don't pay
3. Renew again, don't pay
4. **Verify**: Outstanding = Sum of all 3 plan prices

## Files Modified

1. `src/server/services/gym/member/getMembers.ts`
   - Changed outstanding calculation to sum across all subscriptions
   - Added loop to calculate per-subscription financials
   - Accumulates total outstanding, paid, and discounts

## Related Documentation

- `ACTIVE_SUBSCRIPTION_WITH_OUTSTANDING_FIX.md`: Active subscription behavior
- `DISCOUNT_OUTSTANDING_CALCULATION_FIX.md`: Discount calculation
- `AUTO_REFRESH_MEMBER_TABLE_FIX.md`: Auto-refresh functionality

---

**Fixed**: January 7, 2026
**Version**: 1.0
