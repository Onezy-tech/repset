-- Remove calculated financial fields from GymSubscription
-- These fields (totalPaid and outstandingAmount) will be calculated dynamically
-- using the FinancialCalculationService instead of being stored in the database

-- AlterTable: Remove totalPaid and outstandingAmount columns
ALTER TABLE "GymSubscription" DROP COLUMN IF EXISTS "totalPaid";
ALTER TABLE "GymSubscription" DROP COLUMN IF EXISTS "outstandingAmount";

-- Note: lastPaymentDate is kept as it's not a calculated field
-- It stores the actual date of the last payment and is used for business logic
