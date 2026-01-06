# Task 10: Simple Plan Change Scheduling - Implementation Summary

## Overview
Implemented simple plan change scheduling functionality that allows gym administrators to schedule plan changes (upgrades or downgrades) to take effect at the next billing cycle, without prorated calculations or mid-cycle adjustments.

## Requirements Addressed
- **Requirement 11.1**: Schedule plan upgrades for next billing cycle
- **Requirement 11.2**: Schedule plan downgrades for next billing cycle
- **Requirement 11.3**: Notify member of scheduled plan change
- **Requirement 11.4**: Apply plan change when billing cycle ends
- **Requirement 11.5**: Charge new plan price when new cycle starts
- **Requirement 11.6**: No prorated calculations or mid-cycle adjustments

## Changes Made

### 1. Database Schema Changes
**File**: `prisma/schema.prisma`

Added `scheduledPlanChange` field to `GymSubscription` model:
```prisma
scheduledPlanChange    Json?
```

This JSON field stores:
- `newPlanId`: ID of the plan to change to
- `newPlanName`: Name of the new plan
- `newPlanPrice`: Price of the new plan
- `currentPlanId`: ID of the current plan
- `currentPlanName`: Name of the current plan
- `currentPlanPrice`: Price of the current plan
- `scheduledAt`: When the change was scheduled
- `scheduledBy`: User ID who scheduled the change
- `reason`: Reason for the change
- `effectiveDate`: When the change will take effect (cycle end date)

### 2. Subscription Management Service
**File**: `src/server/services/gym/subscription/subscriptionManagementService.ts`

#### Added Interface
```typescript
export interface SchedulePlanChangeInput {
    subscriptionId: string;
    newPlanId: string;
    reason?: string;
}
```

#### New Methods

**`schedulePlanChange(input: SchedulePlanChangeInput)`**
- Validates subscription and new plan exist
- Ensures new plan belongs to same gym
- Prevents scheduling change to same plan
- Stores scheduled change in `scheduledPlanChange` JSON field
- Creates audit log entry
- Sends notification to member (Requirement 11.3)

**`applyScheduledPlanChanges(gymId: string)`**
- Finds all subscriptions with scheduled changes that have reached cycle end
- Validates new plan still exists
- Applies plan change:
  - Updates `planId` to new plan
  - Clears `scheduledPlanChange` field
  - Calculates new period end based on new plan duration
  - Sets status to PENDING (awaiting payment for new plan)
  - Updates start date to current period end (new cycle starts)
- Creates audit log entry
- Sends notification about applied change (Requirement 11.4)
- Returns results with success/failure for each subscription

**`cancelScheduledPlanChange(subscriptionId: string, reason?: string)`**
- Allows canceling a scheduled plan change
- Clears `scheduledPlanChange` field
- Creates audit log entry

### 3. Email Notification Service
**File**: `src/server/services/email/emailNotificationService.ts`

#### New Methods

**`sendPlanChangeScheduledNotification(data)`**
- Sends email when plan change is scheduled
- Includes current plan, new plan, effective date, and gym name
- Requirement 11.3: Notify member of scheduled plan change

**`sendPlanChangeAppliedNotification(data)`**
- Sends email when plan change is applied
- Includes old plan, new plan, new price, and gym name
- Informs member that payment is required for new plan
- Requirement 11.4: Notify when plan change is applied

### 4. Email Templates
**File**: `src/lib/email-templates.ts`

#### New Templates

**`planChangeScheduledTemplate(data)`**
- Professional email template for scheduled plan changes
- Shows change details in formatted info box
- Explains when change will take effect
- Mentions payment will be required at new cycle

**`planChangeAppliedTemplate(data)`**
- Professional email template for applied plan changes
- Shows change summary with old and new plan details
- Highlights new plan price
- Reminds member to complete payment

### 5. Cron Job for Automatic Application
**File**: `src/server/cron/planChangeCron.ts`

Created new cron job `runPlanChangeCron()`:
- Runs daily at 11:00 AM
- Processes all active gyms
- Applies scheduled plan changes for subscriptions that reached cycle end
- Logs results (processed, successful, failed)
- Uses system user for automated operations

### 6. Cron Scheduler Integration
**File**: `src/server/cron/cronScheduler.ts`

Added plan change job to scheduler:
```typescript
{
    name: 'planChange',
    schedule: '0 11 * * *', // Daily at 11:00 AM
    handler: runPlanChangeCron,
    enabled: true,
    description: 'Apply scheduled plan changes at cycle end'
}
```

## How It Works

### Scheduling a Plan Change
1. Admin calls `schedulePlanChange()` with subscription ID and new plan ID
2. Service validates subscription and new plan
3. Scheduled change data is stored in `scheduledPlanChange` JSON field
4. Audit log entry is created
5. Member receives email notification about scheduled change

### Applying Plan Changes (Automated)
1. Cron job runs daily at 11:00 AM
2. For each active gym:
   - Finds subscriptions with scheduled changes where `currentPeriodEnd <= now`
   - Validates new plan still exists
   - Updates subscription:
     - Changes `planId` to new plan
     - Clears `scheduledPlanChange`
     - Sets new `currentPeriodEnd` based on new plan duration
     - Sets `startDate` to old `currentPeriodEnd` (new cycle starts)
     - Sets status to PENDING (requires payment)
   - Creates audit log
   - Sends notification to member
3. Logs results for monitoring

### Canceling a Scheduled Change
1. Admin calls `cancelScheduledPlanChange()` with subscription ID
2. Service clears `scheduledPlanChange` field
3. Audit log entry is created

## Key Design Decisions

1. **JSON Field for Scheduled Changes**: Used JSON instead of separate table for simplicity and to keep all subscription data together

2. **No Prorated Calculations**: Plan changes take effect at cycle end, avoiding complex prorated billing calculations (Requirement 11.6)

3. **PENDING Status After Change**: When plan changes, subscription goes to PENDING status requiring payment for new plan (Requirement 11.5)

4. **System User for Automation**: Cron job uses 'SYSTEM' as user ID for audit trail of automated operations

5. **Comprehensive Notifications**: Members are notified both when change is scheduled and when it's applied

6. **Audit Trail**: All plan change operations (schedule, apply, cancel) create audit log entries

## Testing Considerations

The optional sub-task 10.1 for unit tests was not implemented as it's marked optional. When implementing tests, consider:

1. **Unit Tests**:
   - Test `schedulePlanChange()` with valid and invalid inputs
   - Test plan change validation (same gym, different plan)
   - Test `applyScheduledPlanChanges()` with various scenarios
   - Test `cancelScheduledPlanChange()` functionality

2. **Integration Tests**:
   - Test complete flow: schedule → wait for cycle end → apply
   - Test notification sending
   - Test audit log creation
   - Test cron job execution

3. **Edge Cases**:
   - Plan deleted before change applied
   - Multiple scheduled changes
   - Subscription cancelled before change applied
   - Subscription expired before change applied

## Migration Notes

When deploying to production:

1. **Database Migration**: Run Prisma migration to add `scheduledPlanChange` field:
   ```bash
   npx prisma migrate deploy
   ```

2. **Cron Job**: The plan change cron job will automatically start with the application

3. **Existing Subscriptions**: No data migration needed - field is nullable and will be populated as plan changes are scheduled

## API Usage Examples

### Schedule a Plan Change
```typescript
const subscriptionService = new SubscriptionManagementService(prisma, userId);

const result = await subscriptionService.schedulePlanChange({
  subscriptionId: 'sub_123',
  newPlanId: 'plan_456',
  reason: 'Member requested upgrade to premium plan'
});
```

### Cancel a Scheduled Change
```typescript
const result = await subscriptionService.cancelScheduledPlanChange(
  'sub_123',
  'Member changed their mind'
);
```

### Manually Trigger Plan Change Application (for testing)
```typescript
const subscriptionService = new SubscriptionManagementService(prisma, 'SYSTEM');
const result = await subscriptionService.applyScheduledPlanChanges('gym_123');
```

## Files Modified
1. `prisma/schema.prisma` - Added scheduledPlanChange field
2. `src/server/services/gym/subscription/subscriptionManagementService.ts` - Added plan change methods
3. `src/server/services/email/emailNotificationService.ts` - Added notification methods
4. `src/lib/email-templates.ts` - Added email templates
5. `src/server/cron/planChangeCron.ts` - Created new cron job
6. `src/server/cron/cronScheduler.ts` - Integrated plan change cron job

## Completion Status
✅ Task 10 completed successfully
- All requirements (11.1-11.6) addressed
- Database schema updated
- Service methods implemented
- Notifications implemented
- Cron job created and integrated
- Comprehensive audit trail maintained
