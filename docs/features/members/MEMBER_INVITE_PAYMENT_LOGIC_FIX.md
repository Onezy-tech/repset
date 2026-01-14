# Member Invite Payment Logic Fix

## Issue Description

The member invite flow was creating subscriptions with `INACTIVE` status, which was inconsistent with the new payment logic where subscriptions should be `ACTIVE` immediately with outstanding tracked separately.

## Changes Made

### 1. Accept Member Invite (`acceptMemberInvite.ts`)

**Before**:
```typescript
await tx.gymSubscription.create({
  data: {
    // ...
    status: "INACTIVE", // Will activate after payment (Requirement 5.7)
    // ...
  },
});
```

**After**:
```typescript
await tx.gymSubscription.create({
  data: {
    // ...
    status: "ACTIVE", // Member gets immediate access, outstanding tracked separately
    // ...
  },
});
```

### 2. Create Member Invite (`createMemberInvite.ts`)

**Before**:
```typescript
const gymSubscription = await tx.gymSubscription.create({
  data: {
    // ...
    status: "INACTIVE", // Set to INACTIVE since no payment collected yet (Requirement 5.7)
    // ...
  }
});
```

**After**:
```typescript
const gymSubscription = await tx.gymSubscription.create({
  data: {
    // ...
    status: "ACTIVE", // Member gets immediate access, outstanding tracked separately
    // ...
  }
});
```

## Consistency Across All Flows

Now all subscription creation flows use the same logic:

### 1. Direct Subscription Creation
- Status: **ACTIVE**
- Outstanding: Plan Price
- Member has immediate access

### 2. Subscription Renewal
- Status: **ACTIVE**
- Outstanding: Plan Price (added to existing outstanding)
- Member has immediate access

### 3. Member Invite (Traditional)
- Status: **ACTIVE**
- Outstanding: Plan Price
- Member has immediate access upon accepting invite

### 4. Member Invite (Pre-populated)
- Status: **ACTIVE**
- Outstanding: Plan Price
- Member has immediate access upon accepting invite

## Business Logic

All subscription creation now follows the same pattern:

```
Create Subscription
  ↓
Status: ACTIVE (immediate access)
  ↓
Outstanding: Plan Price
  ↓
Member can access gym
  ↓
Payment collected later (optional)
  ↓
Outstanding reduces
  ↓
Status remains ACTIVE
```

## Benefits

1. **Consistency**: All flows use the same logic
2. **Simplicity**: No special cases for invites
3. **Better UX**: Members get immediate access
4. **Flexible Payment**: Payment can be collected anytime
5. **Clear Tracking**: Outstanding amount always visible

## Impact on Member Invite Flow

### Traditional Invite Flow
```
1. Admin creates invite with plan
2. Member accepts invite
3. Subscription created with ACTIVE status
4. Outstanding = Plan Price
5. Member can access gym immediately
6. Admin collects payment later
7. Outstanding reduces
```

### Pre-populated Invite Flow
```
1. Admin creates invite with plan and payment
2. Subscription pre-created with ACTIVE status
3. Payment pre-recorded
4. Outstanding = Plan Price - Payment - Discount
5. Member accepts invite
6. Member can access gym immediately
7. Admin collects remaining payment if needed
```

## Files Modified

1. `src/server/services/gym/member/invites/acceptMemberInvite.ts`
   - Changed subscription status from INACTIVE to ACTIVE

2. `src/server/services/gym/member/invites/createMemberInvite.ts`
   - Changed subscription status from INACTIVE to ACTIVE

## Related Documentation

- `ACTIVE_SUBSCRIPTION_WITH_OUTSTANDING_FIX.md`: Active subscription behavior
- `CUMULATIVE_OUTSTANDING_FIX.md`: Cumulative outstanding calculation
- `DISCOUNT_OUTSTANDING_CALCULATION_FIX.md`: Discount calculation

## Testing Scenarios

### Test 1: Traditional Invite
1. Admin creates invite with plan
2. Member accepts invite
3. **Verify**: Subscription status is ACTIVE
4. **Verify**: Outstanding shows plan price
5. **Verify**: Member can access gym

### Test 2: Pre-populated Invite with Payment
1. Admin creates invite with plan and payment
2. **Verify**: Subscription created with ACTIVE status
3. Member accepts invite
4. **Verify**: Member can access gym
5. **Verify**: Outstanding reduced by payment

### Test 3: Invite Without Payment
1. Admin creates invite with plan, no payment
2. Member accepts invite
3. **Verify**: Subscription status is ACTIVE
4. **Verify**: Outstanding = full plan price
5. **Verify**: Member can access gym
6. Admin collects payment later
7. **Verify**: Outstanding reduces

---

**Fixed**: January 7, 2026
**Version**: 1.0
