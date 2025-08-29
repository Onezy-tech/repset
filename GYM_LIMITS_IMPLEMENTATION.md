# Gym Limits Implementation

This document explains how gym limits are implemented in the platform to restrict the number of gyms that can be registered based on the subscribed plan.

## Overview

The gym limits feature allows the platform to control how many gyms an admin can register based on their subscription plan:

- **Starter Plan**: 1 gym (₹2,999/month)
- **Professional Plan**: 4 gyms (₹4,999/month)  
- **Enterprise Plan**: Unlimited gyms (₹9,999/month)

## Database Schema Changes

### PlatformPlan Model
Added `gymLimit` field to the `PlatformPlan` model:

```prisma
model PlatformPlan {
  // ... existing fields
  gymLimit      Int                    @default(1) // Maximum number of gyms allowed
  // ... rest of fields
}
```

- `gymLimit`: Integer field representing the maximum number of gyms allowed
- `-1` represents unlimited gyms (for Enterprise plan)
- Default value is `1` for backward compatibility

## Implementation Details

### 1. Service Layer (`subscriptionService.ts`)

#### `checkGymLimit()` Function
```typescript
export async function checkGymLimit(
  ctx: { prisma: PrismaClient },
  adminProfileId: string
): Promise<{ canCreateGym: boolean; currentCount: number; limit: number; planName: string }>
```

This function:
- Retrieves the admin's active platform subscription
- Counts current non-deleted gyms created by the admin
- Compares against the plan's gym limit
- Returns whether a new gym can be created

### 2. API Layer (`gymLimit.ts`)

#### `checkLimit` Query
- Protected procedure that requires authentication
- Returns gym limit information for the current user
- Used by frontend components to display limit status

### 3. Gym Creation Validation (`createGym.ts`)

The gym creation service now includes limit validation:
```typescript
// Check gym limit before creating
const gymLimitCheck = await checkGymLimit({ prisma: tx }, adminProfile.id);
if (!gymLimitCheck.canCreateGym) {
  throw new TRPCError({
    code: "FORBIDDEN",
    message: `You have reached your gym limit...`,
  });
}
```

### 4. Frontend Components

#### `useGymLimit` Hook
Custom hook that provides gym limit information:
```typescript
const { 
  gymLimitInfo, 
  canCreateGym, 
  isAtLimit, 
  isNearLimit 
} = useGymLimit();
```

#### `GymLimitBadge` & `GymLimitInfo` Components
Reusable UI components for displaying gym limit status with appropriate styling based on usage.

#### Updated Registration Form
- Shows current gym count vs limit
- Disables form when limit is reached
- Provides clear messaging about plan limitations

## Plan Configuration

### Seed Data (`seed-platform-plans.ts`)
Updated to include gym limits:

```typescript
// Starter Plan
gymLimit: 1, // Allow 1 gym

// Professional Plan  
gymLimit: 4, // Allow 4 gyms

// Enterprise Plan
gymLimit: -1, // Unlimited gyms (-1 represents unlimited)
```

## Usage Examples

### Checking Gym Limits in Components
```typescript
import { useGymLimit } from "@/hooks/useGymLimit";

function MyComponent() {
  const { canCreateGym, currentCount, limit, planName } = useGymLimit();
  
  if (!canCreateGym) {
    return <div>Upgrade your {planName} plan to create more gyms</div>;
  }
  
  return <CreateGymButton />;
}
```

### Server-side Validation
```typescript
import { checkGymLimit } from "@/server/services/platform/subscriptionService";

// In any server function
const limitCheck = await checkGymLimit({ prisma }, adminProfileId);
if (!limitCheck.canCreateGym) {
  throw new Error("Gym limit reached");
}
```

## Testing

A test script (`scripts/test-gym-limits.ts`) is provided to verify the functionality:

```bash
npx tsx scripts/test-gym-limits.ts
```

This script:
1. Creates test data for all plan types
2. Tests gym limit validation at different usage levels
3. Verifies plan upgrades work correctly
4. Confirms unlimited plans work as expected

## Error Handling

### Frontend
- Form is disabled when limit is reached
- Clear visual indicators show limit status
- Upgrade messaging guides users to higher plans

### Backend
- Throws `FORBIDDEN` error when limit exceeded
- Provides descriptive error messages
- Validates limits before any gym creation

## Migration

To apply the schema changes:

```bash
npx prisma migrate dev --name add-gym-limit-to-platform-plan
npx tsx prisma/seed-platform-plans.ts
```

## Future Enhancements

Potential improvements:
1. **Soft Limits**: Warning when approaching limit
2. **Grace Period**: Allow temporary limit exceeding
3. **Plan-specific Features**: Different features per plan beyond just gym count
4. **Usage Analytics**: Track gym creation patterns
5. **Auto-upgrade Suggestions**: Recommend plan upgrades based on usage

## Files Modified/Created

### Modified Files
- `prisma/schema.prisma` - Added gymLimit field
- `prisma/seed-platform-plans.ts` - Added gym limits to seed data
- `src/server/services/platform/subscriptionService.ts` - Added checkGymLimit function
- `src/server/services/platform/planService.ts` - Updated interface to include gymLimit
- `src/server/services/gym/createGym.ts` - Added gym limit validation
- `src/server/api/routers/platform/index.ts` - Added gymLimit router
- `src/components/register/GymRegistrationForm.tsx` - Added limit checking and UI

### New Files
- `src/server/api/routers/platform/gymLimit.ts` - API endpoint for checking limits
- `src/components/ui/gym-limit-badge.tsx` - Reusable UI components
- `src/hooks/useGymLimit.ts` - Custom hook for gym limit data
- `scripts/test-gym-limits.ts` - Test script for validation
- `GYM_LIMITS_IMPLEMENTATION.md` - This documentation

## Conclusion

The gym limits implementation provides a robust way to control gym registration based on subscription plans. It includes proper validation, user-friendly UI feedback, and comprehensive error handling to ensure a smooth user experience while enforcing business rules.