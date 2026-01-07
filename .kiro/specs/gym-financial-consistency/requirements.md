# Requirements Document

## Introduction

This specification addresses critical financial data consistency issues in the gym members management system. The current system has multiple conflicting calculation methods for outstanding amounts, creating financial discrepancies and incorrect billing. This feature will centralize all financial calculations into a single service, add basic validation, and ensure data consistency. The focus is on simplicity and accuracy, with billing aligned to subscription cycles.

## Glossary

- **Financial_Calculation_Service**: Centralized service responsible for all financial calculations including outstanding amounts, total paid, and discounts
- **Gym_Subscription**: A member's subscription to a gym plan with associated payment and status information
- **Outstanding_Amount**: The remaining balance a member owes on their subscription after accounting for payments and discounts
- **Total_Paid**: The sum of all captured payments made toward a subscription
- **Payment**: A financial transaction record with status (CAPTURED, PENDING, FAILED, REFUNDED)
- **Discount**: A reduction in price applied to a payment (percentage or fixed amount)
- **Plan_Price**: The base price of a gym subscription plan
- **Reconciliation**: The process of comparing calculated financial values against stored values to identify discrepancies
- **Audit_Trail**: A chronological record of all financial operations and changes
- **Subscription_Status**: The current state of a subscription (ACTIVE, INACTIVE, SUSPENDED, EXPIRED, CANCELLED, PENDING)
- **Billing_Cycle**: The subscription period for which payment is collected (monthly, quarterly, etc.)

## Requirements

### Requirement 1: Centralized Financial Calculation

**User Story:** As a system administrator, I want all financial calculations to use a single authoritative service, so that financial data is consistent across the entire application.

#### Acceptance Criteria

1. THE Financial_Calculation_Service SHALL be the sole authority for calculating outstanding amounts
2. WHEN any component needs to calculate outstanding amounts, THE System SHALL use the Financial_Calculation_Service
3. THE Financial_Calculation_Service SHALL calculate outstanding amounts using the formula: max(0, plan_price - total_discounts - total_paid)
4. THE Financial_Calculation_Service SHALL calculate total paid by summing all payments with status CAPTURED
5. THE Financial_Calculation_Service SHALL use finalAmount field from payments when available, otherwise use amount field
6. WHEN calculating total discounts, THE Financial_Calculation_Service SHALL sum discountAmount from all CAPTURED payments
7. THE System SHALL NOT store calculated outstanding amounts in the database
8. THE System SHALL compute outstanding amounts dynamically using the Financial_Calculation_Service

### Requirement 2: Payment Validation

**User Story:** As a gym administrator, I want payment amounts to be validated against plan prices and business rules, so that incorrect payments are prevented.

#### Acceptance Criteria

1. WHEN a payment is recorded, THE System SHALL validate that the amount is greater than zero
2. WHEN a payment is recorded, THE System SHALL validate that the amount does not exceed 150% of the plan price
3. IF a payment amount is negative, THEN THE System SHALL reject the payment with error message "Payment amount cannot be negative"
4. IF a payment amount exceeds 150% of plan price, THEN THE System SHALL reject the payment with error message "Payment amount exceeds acceptable range"
5. WHEN a discount is applied, THE System SHALL validate that the discount does not result in a negative final amount
6. IF a discount results in negative final amount, THEN THE System SHALL reject the payment with error message "Discount cannot exceed payment amount"
7. WHEN a discount exceeds 50% of plan price, THE System SHALL require approval before processing
8. THE System SHALL validate that payment date is not in the future
9. THE System SHALL validate that currency code is a valid 3-letter ISO code

### Requirement 3: Discount Calculation and Validation

**User Story:** As a gym administrator, I want discount calculations to be accurate and validated, so that revenue loss is prevented and pricing is fair.

#### Acceptance Criteria

1. WHEN a percentage discount is applied, THE System SHALL calculate discount amount as (payment_amount × discount_percentage) / 100
2. WHEN a fixed amount discount is applied, THE System SHALL use the discount value directly as discount amount
3. THE System SHALL calculate final amount as payment_amount - discount_amount
4. THE System SHALL enforce that final amount is always greater than or equal to zero
5. WHEN discount amount exceeds payment amount, THE System SHALL reject the discount
6. THE System SHALL store originalAmount, discountAmount, discountType, and finalAmount for all payments with discounts
7. WHEN no discount is applied, THE System SHALL set discountAmount to zero and finalAmount equal to amount

### Requirement 4: Financial Reconciliation

**User Story:** As a system administrator, I want to identify and report financial discrepancies, so that data integrity issues can be detected and resolved.

#### Acceptance Criteria

1. THE System SHALL provide a reconciliation service that compares calculated values against stored values
2. WHEN reconciliation runs, THE System SHALL calculate expected outstanding amount for each subscription
3. WHEN reconciliation runs, THE System SHALL compare expected outstanding against stored outstanding amount
4. IF the difference between expected and stored outstanding exceeds 0.01, THEN THE System SHALL flag the subscription as needing reconciliation
5. THE System SHALL generate a reconciliation report containing subscription ID, plan price, total paid, expected outstanding, actual outstanding, and discrepancy amount
6. THE System SHALL allow filtering reconciliation reports by gym and discrepancy threshold
7. WHEN a discrepancy is identified, THE System SHALL log the details for audit purposes

### Requirement 5: Subscription Status Management

**User Story:** As a gym administrator, I want subscription statuses to accurately reflect the current state, so that member access and billing are correct.

#### Acceptance Criteria

1. THE System SHALL support subscription statuses: ACTIVE, INACTIVE, SUSPENDED, EXPIRED, CANCELLED, PENDING
2. WHEN a subscription is fully paid and within the period, THE System SHALL set status to ACTIVE
3. WHEN a subscription has outstanding amount and is not expired, THE System SHALL set status to INACTIVE
4. WHEN a subscription is manually suspended by an administrator, THE System SHALL set status to SUSPENDED
5. WHEN a subscription period ends, THE System SHALL set status to EXPIRED
6. WHEN a subscription is cancelled, THE System SHALL set status to CANCELLED
7. WHEN a subscription is created without payment, THE System SHALL set status to PENDING
8. THE System SHALL allow status transitions from ACTIVE to INACTIVE, SUSPENDED, EXPIRED, or CANCELLED
9. THE System SHALL allow status transitions from INACTIVE to ACTIVE, EXPIRED, or CANCELLED
10. THE System SHALL allow status transitions from EXPIRED to ACTIVE
11. THE System SHALL NOT allow status transitions from CANCELLED to any other status

### Requirement 6: Automatic Status Updates

**User Story:** As a system administrator, I want subscription statuses to update automatically when they expire, so that manual intervention is not required.

#### Acceptance Criteria

1. THE System SHALL run a scheduled job daily to check for expired subscriptions
2. WHEN the scheduled job runs, THE System SHALL identify all subscriptions with status ACTIVE and currentPeriodEnd before current date
3. WHEN an expired subscription is identified, THE System SHALL update status to EXPIRED
4. WHEN status is updated to EXPIRED, THE System SHALL record the status change timestamp
5. WHEN status is updated to EXPIRED, THE System SHALL log the change with reason "Automatic expiration - period ended"
6. THE System SHALL send notifications to members when their subscription expires

### Requirement 7: Simple Billing Cycle Management

**User Story:** As a gym administrator, I want billing to happen at the end of each subscription cycle, so that payment collection is predictable and simple.

#### Acceptance Criteria

1. THE System SHALL collect payment at the start of each billing cycle
2. WHEN a subscription cycle ends, THE System SHALL mark the subscription as EXPIRED
3. WHEN a member renews, THE System SHALL create a new billing cycle starting from the renewal date
4. THE System SHALL send payment reminders 7 days before cycle end
5. THE System SHALL send payment reminders 3 days before cycle end
6. WHEN payment is not received by cycle end, THE System SHALL set subscription status to EXPIRED

### Requirement 8: Audit Trail for Financial Operations

**User Story:** As a compliance officer, I want a complete audit trail of all financial operations, so that changes can be tracked and compliance requirements are met.

#### Acceptance Criteria

1. THE System SHALL create an audit log entry for every payment creation
2. THE System SHALL create an audit log entry for every payment status change
3. THE System SHALL create an audit log entry for every subscription status change
4. THE System SHALL create an audit log entry for every outstanding amount adjustment
5. THE Audit_Log SHALL contain entity type, entity ID, action, old value, new value, performed by user ID, timestamp, and reason
6. THE System SHALL allow querying audit logs by entity type, entity ID, date range, and user
7. THE System SHALL retain audit logs for minimum 7 years

### Requirement 9: Payment Recording with Validation

**User Story:** As a gym administrator, I want to record manual payments with proper validation, so that payment data is accurate and complete.

#### Acceptance Criteria

1. WHEN recording a manual payment, THE System SHALL validate all payment fields using the validation rules from Requirement 2
2. WHEN recording a manual payment, THE System SHALL create a payment record with status CAPTURED
3. WHEN recording a manual payment, THE System SHALL set isManual flag to true
4. WHEN recording a manual payment, THE System SHALL record the administrator who recorded the payment
5. WHEN recording a manual payment, THE System SHALL use the provided payment date as createdAt timestamp
6. WHEN a manual payment is recorded, THE System SHALL recalculate subscription outstanding amount using Financial_Calculation_Service
7. WHEN a manual payment is recorded, THE System SHALL create an audit log entry

### Requirement 10: Subscription Financial Data Consistency

**User Story:** As a developer, I want subscription financial data to be calculated consistently, so that the codebase is maintainable and reliable.

#### Acceptance Criteria

1. THE System SHALL remove stored totalPaid field from Gym_Subscription table
2. THE System SHALL remove stored outstandingAmount field from Gym_Subscription table
3. WHEN subscription financial data is needed, THE System SHALL calculate it using Financial_Calculation_Service
4. THE System SHALL maintain lastPaymentDate field in Gym_Subscription table
5. WHEN a payment is captured, THE System SHALL update lastPaymentDate to the payment date
6. THE System SHALL provide a migration script to remove deprecated financial fields
7. THE System SHALL update all queries to use Financial_Calculation_Service instead of stored fields

### Requirement 11: Simple Plan Changes

**User Story:** As a gym administrator, I want plan changes to take effect at the next billing cycle, so that billing remains simple and clear.

#### Acceptance Criteria

1. WHEN a member requests a plan upgrade, THE System SHALL schedule the change for the next billing cycle
2. WHEN a member requests a plan downgrade, THE System SHALL schedule the change for the next billing cycle
3. THE System SHALL notify the member of the scheduled plan change
4. WHEN the billing cycle ends, THE System SHALL apply the plan change
5. WHEN the new cycle starts, THE System SHALL charge the new plan price
6. THE System SHALL NOT perform prorated calculations or mid-cycle adjustments

### Requirement 12: Financial Reporting Accuracy

**User Story:** As a gym owner, I want financial reports to be accurate and include all relevant transactions, so that business decisions are based on correct data.

#### Acceptance Criteria

1. WHEN calculating monthly revenue, THE System SHALL sum finalAmount from all CAPTURED payments in the period
2. WHEN calculating monthly revenue, THE System SHALL subtract finalAmount from all REFUNDED payments in the period
3. THE System SHALL filter revenue calculations by planScope GYM
4. THE System SHALL provide total discounts given in the reporting period
5. THE System SHALL provide average discount percentage in the reporting period
6. THE System SHALL calculate outstanding amounts across all active subscriptions
7. THE System SHALL provide member payment status distribution (fully paid, partial, outstanding)

### Requirement 13: Subscription Extension Validation

**User Story:** As a gym administrator, I want subscription extensions to be validated and properly recorded, so that extensions are fair and tracked.

#### Acceptance Criteria

1. WHEN extending a subscription, THE System SHALL validate that extension days is greater than zero
2. WHEN extending a subscription, THE System SHALL validate that extension days does not exceed 365 days
3. WHEN extending a subscription, THE System SHALL calculate new end date as current_period_end + extension_days
4. WHEN extending a subscription, THE System SHALL update currentPeriodEnd to the new end date
5. WHEN extending a subscription, THE System SHALL record the extension in audit log
6. WHEN extending a subscription, THE System SHALL record who performed the extension and the reason
7. THE System SHALL allow extensions only for ACTIVE or EXPIRED subscriptions

### Requirement 14: Simple Payment Collection

**User Story:** As a gym administrator, I want to collect one payment per billing cycle, so that payment tracking is straightforward.

#### Acceptance Criteria

1. THE System SHALL require full payment at the start of each billing cycle
2. WHEN a subscription is created, THE System SHALL require payment before activation
3. WHEN payment is received, THE System SHALL activate the subscription immediately
4. THE System SHALL NOT support partial payments or installments
5. THE System SHALL display payment due date clearly to members
6. WHEN payment is not received by due date, THE System SHALL expire the subscription

### Requirement 15: Simple Discount Management

**User Story:** As a gym administrator, I want to apply simple discounts without complex approval workflows, so that pricing adjustments are quick and easy.

#### Acceptance Criteria

1. WHEN a discount is applied, THE System SHALL validate that final amount is greater than zero
2. WHEN a discount exceeds 75% of plan price, THE System SHALL show a warning but allow the discount
3. THE System SHALL support percentage and fixed amount discounts
4. THE System SHALL record discount reason for reporting purposes
5. THE System SHALL display original price and discounted price clearly
6. THE System SHALL track total discounts given per month for reporting

### Requirement 16: Analytics and Dashboard Consistency

**User Story:** As a gym owner, I want all financial calculations to be reflected accurately in dashboards and analytics, so that business insights are based on correct data.

#### Acceptance Criteria

1. WHEN displaying dashboard revenue, THE System SHALL use Financial_Calculation_Service for all amounts
2. WHEN displaying member analytics, THE System SHALL use Financial_Calculation_Service to calculate outstanding amounts
3. THE System SHALL display total revenue using sum of all CAPTURED payments minus REFUNDED payments
4. THE System SHALL display outstanding revenue across all members using Financial_Calculation_Service
5. THE System SHALL display total discounts given using sum of discountAmount from all payments
6. WHEN displaying member payment status, THE System SHALL calculate it using Financial_Calculation_Service
7. THE System SHALL refresh analytics data when any payment or subscription changes occur
8. THE System SHALL display payment collection rate as (total_paid / total_expected) × 100
9. THE System SHALL display average revenue per member using consistent calculation methods
10. THE System SHALL ensure dashboard totals match individual member calculations
