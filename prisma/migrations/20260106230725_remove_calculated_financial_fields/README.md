# Migration: Remove Calculated Financial Fields

## Overview
This migration removes the `totalPaid` and `outstandingAmount` fields from the `GymSubscription` table. These fields were previously stored in the database but caused data consistency issues due to multiple conflicting calculation methods across the codebase.

## Changes
- **Removed**: `totalPaid` field from `GymSubscription`
- **Removed**: `outstandingAmount` field from `GymSubscription`
- **Kept**: `lastPaymentDate` field (not a calculated field, stores actual payment date)

## Rationale
According to Requirements 10.1, 10.2, and 10.6, these calculated fields should be removed from the database and computed dynamically using the `FinancialCalculationService`. This ensures:
1. Single source of truth for financial calculations
2. No data inconsistencies between stored and calculated values
3. Simplified data model with fewer redundant fields

## Impact
After this migration:
- All financial calculations must use `FinancialCalculationService.calculateFinancials()`
- The service calculates `totalPaid` and `outstandingAmount` dynamically from payment records
- No code should attempt to read or write these fields on `GymSubscription`

## Testing
Before applying this migration in production:
1. Ensure all services use `FinancialCalculationService` for financial calculations
2. Verify no code attempts to read `subscription.totalPaid` or `subscription.outstandingAmount`
3. Verify no code attempts to update these fields in the database
4. Test all financial reporting and dashboard features
5. Run reconciliation reports to verify calculated values match expectations

## Rollback
If rollback is needed:
```sql
ALTER TABLE "GymSubscription" ADD COLUMN "totalPaid" DOUBLE PRECISION DEFAULT 0;
ALTER TABLE "GymSubscription" ADD COLUMN "outstandingAmount" DOUBLE PRECISION DEFAULT 0;
```

Then recalculate and populate these fields for all subscriptions.

## Related Tasks
- Task 1: Create FinancialCalculationService
- Task 2: Update getMembers service
- Task 5: Update createMemberInvite service
- Task 7: Update subscriptionManagementService
- Task 17: Update all TRPC endpoints
