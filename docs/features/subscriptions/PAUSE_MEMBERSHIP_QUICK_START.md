# Pause Membership Feature - Quick Start Guide

## ✅ Migration Applied Successfully

The database has been updated with:
- New `PAUSED` status in SubscriptionStatus enum
- New fields: `pausedAt`, `pauseReason`, `pauseEndDate` in GymSubscription table

## How to Use

### Pausing a Membership

1. Navigate to **Members** page
2. Find the member with an **ACTIVE** subscription
3. Click the **three-dot menu** (⋮) on the member row
4. Select **"Pause Membership"**
5. In the modal:
   - Enter a **reason** (required) - e.g., "Medical leave", "Travel", "Personal reasons"
   - Optionally set a **Resume Date** for automatic resumption
6. Click **"Pause Membership"**

**Result:**
- Member's subscription status changes to PAUSED
- Member loses gym access
- Pause details are recorded with audit trail
- Status badge shows orange "PAUSED" indicator

### Resuming a Membership

1. Navigate to **Members** page
2. Find the member with a **PAUSED** subscription
3. Click the **three-dot menu** (⋮) on the member row
4. Select **"Resume Membership"**
5. In the modal:
   - Review the **paused duration** (calculated automatically)
   - Choose whether to **extend subscription by paused days** (checked by default)
     - ✅ Checked: Subscription end date extends by paused duration
     - ❌ Unchecked: Subscription end date remains unchanged
6. Click **"Resume Membership"**

**Result:**
- Member's subscription status changes to ACTIVE
- Member regains gym access
- If extension enabled: subscription end date is extended
- Resume details are recorded with audit trail

## Visual Indicators

### Status Badges
- 🟢 **ACTIVE** - Green badge with checkmark
- 🟠 **PAUSED** - Orange badge with pause icon
- 🟡 **INACTIVE** - Yellow badge with pause icon
- 🔴 **EXPIRED** - Red badge with X icon
- ⚫ **CANCELLED** - Gray badge with X icon

### Action Buttons
- **Pause Membership** - Orange gradient, only visible for ACTIVE members
- **Resume Membership** - Green gradient, only visible for PAUSED members

## Business Rules

### Pause Constraints
- ✅ Can only pause ACTIVE subscriptions
- ✅ Reason is required
- ✅ Resume date must be in the future (if provided)
- ❌ Cannot pause INACTIVE, EXPIRED, or CANCELLED subscriptions

### Resume Constraints
- ✅ Can only resume PAUSED subscriptions
- ✅ Automatically calculates paused duration
- ✅ Option to extend subscription by paused days
- ❌ Cannot resume ACTIVE, INACTIVE, EXPIRED, or CANCELLED subscriptions

## Example Scenarios

### Scenario 1: Medical Leave with Auto-Resume
**Situation:** Member needs 30 days off for surgery

1. Pause membership with reason: "Medical leave - surgery recovery"
2. Set resume date: 30 days from today
3. Member's subscription is paused immediately
4. After 30 days, manually resume (or implement auto-resume feature)
5. Choose to extend subscription by 30 days to compensate

**Outcome:** Member doesn't lose any paid days

### Scenario 2: Indefinite Pause
**Situation:** Member traveling with uncertain return date

1. Pause membership with reason: "International travel"
2. Leave resume date empty
3. Member's subscription is paused immediately
4. When member returns, admin manually resumes
5. Choose to extend subscription by actual paused days

**Outcome:** Fair compensation based on actual pause duration

### Scenario 3: Pause Without Extension
**Situation:** Member requests pause but doesn't want extension

1. Pause membership with reason: "Personal reasons"
2. When resuming, uncheck "Extend subscription by paused days"
3. Subscription resumes with original end date

**Outcome:** Subscription end date unchanged

## API Endpoints

### Pause Subscription
```typescript
api.gym.subscriptionManagement.pauseSubscription.useMutation({
  gymId: string,
  subscriptionId: string,
  reason: string,
  pauseEndDate?: Date
})
```

### Resume Subscription
```typescript
api.gym.subscriptionManagement.resumeSubscription.useMutation({
  gymId: string,
  subscriptionId: string,
  extendByPausedDays: boolean // default: true
})
```

## Audit Trail

All pause and resume actions are logged with:
- Timestamp
- Admin who performed the action
- Reason provided
- Old and new status
- Duration calculations (for resume)

View audit logs in the subscription history section.

## Troubleshooting

### "Can only pause ACTIVE subscriptions"
- Check that the subscription status is ACTIVE
- Inactive or expired subscriptions cannot be paused

### "Can only resume PAUSED subscriptions"
- Check that the subscription status is PAUSED
- Only paused subscriptions can be resumed

### "Pause end date must be in the future"
- Ensure the resume date is set to a future date
- Or leave it empty for indefinite pause

### Status not updating in UI
- Refresh the page
- Check browser console for errors
- Verify database migration was applied

## Future Enhancements

Consider implementing:
1. **Auto-Resume Job**: Background task to automatically resume when pauseEndDate is reached
2. **Pause Limits**: Maximum pause duration per gym policy
3. **Bulk Pause**: Pause multiple memberships at once
4. **Email Notifications**: Notify members when paused/resumed
5. **Pause History Widget**: Show pause/resume timeline in member profile
