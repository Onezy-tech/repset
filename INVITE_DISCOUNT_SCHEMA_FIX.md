# Member Invite Discount Schema Fix

## Issue
When inviting members with discounts, the discount information was being stripped during tRPC transmission, causing:
- Payments to be created with full plan price instead of discounted amount
- `discountApplied: false` in payment metadata despite frontend sending discount correctly
- Revenue and outstanding amounts being calculated incorrectly

## Root Cause
The tRPC Zod schema for `createMemberInviteInput` in `src/server/api/routers/gym/gymSchema.ts` was missing the `discount` field definition in the `paymentDetails` object. This caused Zod to strip out the discount data during validation.

## Solution
Added the `discount` field to the `paymentDetails` schema:

```typescript
paymentDetails: z.object({
  amount: z.number().min(0, "Payment amount must be non-negative"),
  currency: z.string().regex(/^[A-Z]{3}$/, "Currency must be a valid 3-letter ISO code (e.g., USD, INR)"),
  paymentType: z.nativeEnum(PaymentType).describe("Payment method is required"),
  transactionId: z.string().min(5, "Transaction ID must be at least 5 characters long"),
  paymentDate: z.date().refine((date) => date <= new Date(), {
    message: "Payment date cannot be in the future",
  }),
  metadata: z.record(z.any()).optional(),
  // Discount information (NEW)
  discount: z.object({
    type: z.enum(["FIXED_AMOUNT", "PERCENTAGE"]),
    value: z.number().min(0, "Discount value must be non-negative"),
    reason: z.string().optional(),
  }).optional(),
}).optional(),
```

## Files Modified
1. **src/server/api/routers/gym/gymSchema.ts** - Added discount field to paymentDetails schema
2. **src/components/admin/dashboard/modals/InviteMemberModal.tsx** - Removed debug console.log statements
3. **src/server/services/gym/member/invites/createMemberInvite.ts** - Removed debug console.log statements

## Testing
After this fix:
1. Frontend sends discount data correctly ✓
2. tRPC schema validates and passes discount data to backend ✓
3. Backend receives discount and calculates discounted amount ✓
4. Payment is created with correct `finalAmount` (discounted) ✓
5. Revenue and outstanding amounts are calculated correctly ✓

## Status
✅ **FIXED** - Discount calculation now works correctly for member invites with payment collection.
