# Pause Membership Feature Implementation

## Overview
Added a comprehensive pause membership feature that allows gym admins to temporarily pause member subscriptions with optional automatic resumption dates.

## Changes Made

### 1. Database Schema Updates (`prisma/schema.prisma`)

#### Added to `GymSubscription` model:
- `pausedAt: DateTime?` - Timestamp when membership was paused
- `pauseReason: String?` - Reason for pausing the membership
- `pauseEndDate: DateTime?` - Optional date for automatic resumption

#### Updated `SubscriptionStatus` enum:
- Added `PAUSED` status to existing statuses (ACTIVE, INACTIVE, CANCELLED, EXPIRED)

### 2. Backend Service Layer

#### `subscriptionManagementService.ts`
Added two new methods:

**`pauseSubscription(subscriptionId, reason, pauseEndDate?)`**
- Validates subscription is ACTIVE before pausing
- Validates pauseEndDate is in the future if provided
- Updates subscription to PAUSED status
- Records pause timestamp, reason, and optional end date
- Creates audit log entry

**`resumeSubscription(subscriptionId, extendByPausedDays)`**
- Validates subscription is PAUSED before resuming
- Calculates days paused
- Optionally extends subscription end date by paused duration
- Updates subscription to ACTIVE status
- Creates audit log entry

**Updated `validateStatusTransition()`**
- Added PAUSED to valid status transitions:
  - ACTIVE → PAUSED
  - PAUSED → ACTIVE, CANCELLED, EXPIRED

### 3. API Routes (`subscriptionManagement.ts`)

Added two new tRPC endpoints:

**`pauseSubscription`**
- Input: `gymId`, `subscriptionId`, `reason`, `pauseEndDate` (optional)
- Admin-only access
- Verifies admin has access to the subscription
- Returns success message and updated subscription

**`resumeSubscription`**
- Input: `gymId`, `subscriptionId`, `extendByPausedDays` (default: true)
- Admin-only access
- Verifies admin has access to the subscription
- Returns success message and updated subscription

### 4. UI Components

#### New Components Created:

**`PauseMembershipModal.tsx`**
- Modal for pausing memberships
- Fields:
  - Reason for pause (required)
  - Resume date (optional)
- Shows informational message about pausing
- Orange/yellow gradient theme

**`ResumeMembershipModal.tsx`**
- Modal for resuming paused memberships
- Displays paused duration in days
- Checkbox option to extend subscription by paused days
- Shows informational message about resuming
- Green/emerald gradient theme

#### Updated Components:

**`MembersDirectory.tsx`**
- Added state management for pause/resume modals
- Added handler functions: `handlePauseMembership`, `handleResumeMembership`
- Imported and rendered new modals
- Passed handlers to `MemberTableRow` component

**`MemberTableRow.tsx`**
- Added `onPauseMembership` and `onResumeMembership` props
- Added pause/resume buttons in action dropdown menu
- Pause button: Shows for ACTIVE subscriptions
- Resume button: Shows for PAUSED subscriptions
- Updated status color and icon functions to support PAUSED status
- Added `pausedAt` field to subscription type

**`SubscriptionManagementModal.tsx`**
- Added PAUSED option to status dropdown

## Features

### Pause Membership
1. Admin selects "Pause Membership" from member actions
2. Modal opens with:
   - Required reason field
   - Optional resume date picker
3. On submit:
   - Subscription status changes to PAUSED
   - Member loses gym access
   - Pause details recorded with audit trail

### Resume Membership
1. Admin selects "Resume Membership" from member actions
2. Modal shows:
   - Days paused calculation
   - Option to extend subscription by paused duration (checked by default)
3. On submit:
   - Subscription status changes to ACTIVE
   - Member regains gym access
   - If extension enabled: subscription end date extended by paused days
   - Resume details recorded with audit trail

## Business Logic

### Pause Rules
- Only ACTIVE subscriptions can be paused
- Pause end date must be in the future (if provided)
- Pause reason is required

### Resume Rules
- Only PAUSED subscriptions can be resumed
- Calculates paused duration automatically
- Option to compensate member by extending subscription
- Default behavior: extend subscription by paused days

### Status Transitions
Valid transitions involving PAUSED:
- ACTIVE → PAUSED (pause membership)
- PAUSED → ACTIVE (resume membership)
- PAUSED → CANCELLED (cancel while paused)
- PAUSED → EXPIRED (expire while paused)

## UI/UX Details

### Visual Indicators
- PAUSED status badge: Orange background with pause icon
- Pause button: Orange gradient with pause icon
- Resume button: Green gradient with play icon

### Action Menu
- Pause option appears only for ACTIVE members
- Resume option appears only for PAUSED members
- Both options require valid subscription ID

## Database Migration

To apply the schema changes, run:
```bash
npx prisma migrate dev --name add_pause_membership_feature
```

This will:
1. Add new fields to GymSubscription table
2. Add PAUSED to SubscriptionStatus enum
3. Generate migration SQL file

## Testing Checklist

- [ ] Pause an active membership
- [ ] Verify member loses access when paused
- [ ] Resume a paused membership without extension
- [ ] Resume a paused membership with extension
- [ ] Verify subscription end date extends correctly
- [ ] Check audit logs are created for pause/resume
- [ ] Test pause with future end date
- [ ] Test pause without end date
- [ ] Verify status badge displays correctly
- [ ] Test validation (can't pause non-active, can't resume non-paused)

## Future Enhancements

1. **Automatic Resumption**: Background job to auto-resume memberships when pauseEndDate is reached
2. **Pause Limits**: Configure maximum pause duration per gym
3. **Pause History**: Show pause/resume history in member profile
4. **Notifications**: Email/SMS notifications when membership is paused/resumed
5. **Bulk Pause**: Pause multiple memberships at once
6. **Pause Reasons Dropdown**: Pre-defined pause reasons for consistency
