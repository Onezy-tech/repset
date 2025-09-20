# WhatsApp Integration Database Query Fix

## Issue Description

The WhatsApp integration was failing with a Prisma validation error when trying to send messages to members:

```
Unknown argument `gymId`. Available options are marked with ?.
Invalid `prisma.memberProfile.findFirst()` invocation
```

## Root Cause

The `getMemberDetails` and `getBulkMemberDetails` functions in `src/server/api/routers/admin/whatsapp.ts` were incorrectly trying to query `MemberProfile` with a direct `gymId` field. However, according to the Prisma schema, `MemberProfile` doesn't have a direct `gymId` field.

The relationship between members and gyms is established through the `GymSubscription` model:
- `MemberProfile` → `gymSubscriptions` → `GymSubscription` → `plan` → `GymPlan` → `gymId`

## Solution

Updated both helper functions to use the correct relationship query pattern:

### Before (Incorrect)
```typescript
const member = await prisma.memberProfile.findFirst({
    where: {
        id: memberId,
        gymId, // ❌ This field doesn't exist
    },
    select: {
        id: true,
        name: true,
        phone: true,
    }
});
```

### After (Correct)
```typescript
const member = await prisma.memberProfile.findFirst({
    where: {
        id: memberId,
        gymSubscriptions: {
            some: {
                plan: {
                    gymId: gymId, // ✅ Correct relationship path
                },
            },
        },
    },
    include: {
        user: {
            select: {
                name: true,
                phone: true,
            }
        }
    }
});
```

## Changes Made

1. **Fixed `getMemberDetails` function**: Updated query to use `gymSubscriptions.some.plan.gymId` relationship
2. **Fixed `getBulkMemberDetails` function**: Applied same relationship pattern for bulk queries
3. **Updated data access**: Changed from direct `member.phone` to `member.user.phone` to match schema
4. **Improved name handling**: Added fallback logic for member names using both `user.name` and profile fields

## Files Modified

- `src/server/api/routers/admin/whatsapp.ts`

## Impact

This fix resolves the critical database query error that was preventing WhatsApp message sending functionality from working. The WhatsApp integration should now be able to:

- Send individual messages to gym members
- Send bulk messages to multiple members
- Properly validate member access within specific gyms

## Testing

The fix follows the same query pattern used successfully in other parts of the codebase, specifically in `src/server/api/routers/gym/member/gymMembers.ts`.