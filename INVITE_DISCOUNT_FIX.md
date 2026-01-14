# Member Invite Discount Calculation Fix

## Issue
When inviting a member with a discount and collecting payment immediately, the outstanding amount was showing the discount amount instead of ₹0.

**Example:**
- Plan price: ₹2,499
- Discount: ₹499
- Expected outstanding: ₹0
- Actual outstanding: ₹402 (or similar incorrect value)

## Root Cause
The frontend was sending the **final amount after discount** as the `amount` field in `paymentDetails`, instead of the **original plan price**.

This caused the backend to apply the discount calculation again on an already-discounted amount, resulting in incorrect outstanding calculation.

### Incorrect Flow (Before Fix)
1. Frontend calculates: finalAmount = ₹2,499 - ₹499 = ₹2,000
2. Frontend sends: `amount: ₹2,000`, `discount: { value: 499 }`
3. Backend calculates: discountAmount = ₹499, finalAmount = ₹2,000 - ₹499 = ₹1,501
4. Backend records: amount = ₹2,000, discountAmount = ₹499, finalAmount = ₹1,501
5. Outstanding = ₹2,499 - ₹1,501 - ₹499 = ₹499 ❌

### Correct Flow (After Fix)
1. Frontend sends: `amount: ₹2,499`, `discount: { value: 499 }`
2. Backend calculates: discountAmount = ₹499, finalAmount = ₹2,499 - ₹499 = ₹2,000
3. Backend records: amount = ₹2,499, discountAmount = ₹499, finalAmount = ₹2,000
4. Outstanding = ₹2,499 - ₹2,000 - ₹499 = ₹0 ✓

## Solution
Changed `InviteMemberModal.tsx` to send the original plan price in the `amount` field:

```typescript
// Before (WRONG)
inviteData.paymentDetails = {
  amount: finalAmount, // Already discounted amount
  discount: { ... }
};

// After (CORRECT)
inviteData.paymentDetails = {
  amount: formData.paymentAmount, // Original plan price
  discount: { ... }
};
```

## Outstanding Calculation Formula
The correct formula in `FinancialCalculationService`:

```
Outstanding = Plan Price - Total Paid - Total Discounts
```

Where:
- **Total Paid** = Sum of `finalAmount` (actual money received)
- **Total Discounts** = Sum of `discountAmount` (discount given)
- Together they should equal the plan price for full payment

**Example:**
- Plan: ₹2,499
- Paid: ₹2,000 (finalAmount)
- Discount: ₹499 (discountAmount)
- Outstanding: ₹2,499 - ₹2,000 - ₹499 = ₹0 ✓

## Files Changed
1. `src/components/admin/dashboard/modals/InviteMemberModal.tsx`
   - Fixed `paymentDetails.amount` to send original plan price instead of final amount

2. `src/server/services/gym/financial/FinancialCalculationService.ts`
   - Added clarifying comments to explain the outstanding calculation formula

## Testing
1. Create a new member invite with a plan (e.g., ₹2,499)
2. Enable "Collect Payment Now"
3. Enable "Apply Discount" with ₹499 discount
4. Submit the invitation
5. Check the member table - outstanding should be ₹0

## Related Tasks
- Task 12: Member Invite Payment Logic Implementation
- Task 6: Discount Outstanding Amount Calculation Fix
