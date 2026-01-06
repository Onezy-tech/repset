# Implementation Plan: Gym Financial Consistency

## Overview

This implementation plan transforms the gym financial system from having three conflicting calculation methods to a single, authoritative source of truth. The approach is incremental: first create the new service, then update read operations, then write operations, and finally clean up the database schema.

## Tasks

- [x] 1. Create FinancialCalculationService
  - Create new service file with core calculation methods
  - Implement calculateFinancials() method
  - Implement validatePayment() method
  - Implement calculateDiscountAmount() method
  - Implement calculateFinalAmount() method
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3_

- [ ]* 1.1 Write property test for financial calculation consistency
  - **Property 1: Financial Calculation Consistency**
  - **Validates: Requirements 1.1, 1.2, 1.3**

- [ ]* 1.2 Write property test for outstanding amount non-negative
  - **Property 2: Outstanding Amount Non-Negative**
  - **Validates: Requirements 1.4**

- [ ]* 1.3 Write property test for total paid calculation
  - **Property 3: Total Paid Equals Sum of Captured Payments**
  - **Validates: Requirements 1.5**

- [ ]* 1.4 Write property test for payment validation
  - **Property 4: Payment Validation Rejects Invalid Amounts**
  - **Property 5: Payment Validation Rejects Excessive Amounts**
  - **Validates: Requirements 2.1, 2.2, 2.3, 2.4**

- [ ]* 1.5 Write property test for discount validation
  - **Property 6: Discount Cannot Exceed Payment Amount**
  - **Property 7: Percentage Discount Calculation**
  - **Property 8: Fixed Discount Calculation**
  - **Property 9: Final Amount Calculation**
  - **Validates: Requirements 2.5, 3.1, 3.2, 3.3, 3.4**

- [x] 2. Update getMembers service to use FinancialCalculationService
  - Remove complex financial calculation logic (lines 150-250)
  - Replace with call to FinancialCalculationService
  - Remove fallback to stored totalPaid and outstandingAmount
  - Update financial information section to use service results
  - Remove try-catch blocks around financial calculations
  - _Requirements: 1.1, 1.2, 1.3, 10.3_

- [ ]* 2.1 Write integration test for getMembers with financial calculations
  - Test member list returns correct financial data
  - Test with various payment scenarios
  - _Requirements: 1.1, 10.3_

- [x] 3. Create ReconciliationService
  - Create new service file
  - Implement generateReport() method
  - Use FinancialCalculationService for all calculations
  - Return report with subscription ID, member name, financials
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

- [ ]* 3.1 Write unit test for reconciliation report generation
  - Test report includes all required fields
  - Test calculations match FinancialCalculationService
  - _Requirements: 4.5_

- [x] 4. Create DashboardAnalyticsService
  - Create new service file
  - Implement calculateDashboardFinancials() method
  - Use FinancialCalculationService for all calculations
  - Calculate total revenue, outstanding, discounts
  - Calculate payment collection rate and average revenue per member
  - Handle refunded payments correctly
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 16.1, 16.2, 16.3, 16.4, 16.5, 16.8, 16.9_

- [ ]* 4.1 Write property test for dashboard totals consistency
  - **Property 12: Dashboard Totals Match Individual Calculations**
  - **Validates: Requirements 16.4, 16.10**

- [ ]* 4.2 Write property test for revenue calculation with refunds
  - **Property 13: Revenue Includes Refunds**
  - **Validates: Requirements 12.1, 12.2**

- [ ]* 4.3 Write property test for analytics consistency
  - **Property 14: Analytics Use Same Calculation Service**
  - **Validates: Requirements 16.1, 16.2, 16.6**

- [x] 5. Update createMemberInvite service to use FinancialCalculationService
  - Add payment validation before creating payment
  - Use FinancialCalculationService for discount calculation
  - Remove manual totalPaid and outstandingAmount updates
  - Keep only lastPaymentDate update in subscription
  - Update both pre-population and subscription creation flows
  - _Requirements: 1.1, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

- [ ]* 5.1 Write integration test for payment recording with validation
  - Test payment creation with valid amounts
  - Test payment rejection with invalid amounts
  - Test discount calculation and validation
  - _Requirements: 9.1, 9.2, 9.6_

- [x] 6. Checkpoint - Ensure all tests pass
  - Run all unit tests
  - Run all property tests
  - Run all integration tests
  - Verify no regressions in existing functionality
  - Ask the user if questions arise

- [x] 7. Update subscriptionManagementService
  - Remove updateOutstandingAmount() method
  - Remove recalculateSubscriptionTotals() method
  - Remove upgradeSubscription() method (plan changes at cycle end)
  - Update createSubscription() to not set totalPaid or outstandingAmount
  - Update status to PENDING for new subscriptions without payment
  - _Requirements: 5.2, 5.3, 5.7, 10.1, 10.2, 10.3, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

- [ ]* 7.1 Write unit test for subscription creation without payment
  - Test subscription created with PENDING status
  - Test no totalPaid or outstandingAmount fields set
  - _Requirements: 5.7, 10.3_

- [x] 8. Implement automatic subscription status updates
  - Create scheduled job to check for expired subscriptions
  - Update status to EXPIRED when currentPeriodEnd is past
  - Send notifications to members
  - Log status changes
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [ ]* 8.1 Write unit test for automatic expiration
  - Test subscriptions with past end dates are marked EXPIRED
  - Test ACTIVE subscriptions within period are not changed
  - _Requirements: 6.2, 6.3_

- [ ] 9. Implement simple billing cycle management
  - Add payment reminder notifications 7 days before cycle end
  - Add payment reminder notifications 3 days before cycle end
  - Update subscription to EXPIRED when payment not received by cycle end
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [ ]* 9.1 Write unit test for payment reminders
  - Test reminders sent at correct times
  - Test no reminders sent for fully paid subscriptions
  - _Requirements: 7.4, 7.5_

- [ ] 10. Implement simple plan change scheduling
  - Create scheduledPlanChange field in GymSubscription
  - Implement schedulePlanChange() method
  - Apply plan changes at cycle end
  - Notify member of scheduled change
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

- [ ]* 10.1 Write unit test for plan change scheduling
  - Test plan change scheduled for next cycle
  - Test plan change applied at cycle end
  - Test member notified of change
  - _Requirements: 11.1, 11.2, 11.3_

- [ ] 11. Update subscription status management
  - Implement proper status enum with PENDING state
  - Update status transitions to include PENDING
  - Update status determination logic
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11_

- [ ]* 11.1 Write property test for subscription status based on payment
  - **Property 10: Subscription Status Based on Payment**
  - **Property 11: Subscription Status Based on Outstanding**
  - **Validates: Requirements 5.2, 5.3, 5.7**

- [ ] 12. Implement simple discount management
  - Update discount validation to show warning at 75%
  - Remove approval workflow requirements
  - Track total discounts per month for reporting
  - Display original and discounted prices clearly
  - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

- [ ]* 12.1 Write unit test for discount warnings
  - Test warning shown for discounts > 75%
  - Test discount still allowed with warning
  - _Requirements: 15.2_

- [ ] 13. Implement audit trail for financial operations
  - Create audit log entry for every payment creation
  - Create audit log entry for every payment status change
  - Create audit log entry for every subscription status change
  - Include all required fields in audit log
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

- [ ]* 13.1 Write unit test for audit trail creation
  - Test audit log created for payment operations
  - Test audit log contains all required fields
  - _Requirements: 8.1, 8.5_

- [ ] 14. Implement simple payment collection
  - Require full payment at subscription creation
  - Activate subscription immediately upon payment
  - Display payment due date clearly
  - Expire subscription if payment not received
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6_

- [ ]* 14.1 Write integration test for payment collection flow
  - Test subscription created with PENDING status
  - Test subscription activated upon payment
  - Test subscription expired if no payment
  - _Requirements: 14.2, 14.3, 14.6_

- [ ] 15. Implement subscription extension validation
  - Validate extension days > 0
  - Validate extension days <= 365
  - Calculate new end date correctly
  - Record extension in audit log
  - Allow extensions only for ACTIVE or EXPIRED subscriptions
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7_

- [ ]* 15.1 Write unit test for extension validation
  - Test valid extensions accepted
  - Test invalid extensions rejected
  - Test extension only allowed for correct statuses
  - _Requirements: 13.1, 13.2, 13.7_

- [ ] 16. Create database migration to remove calculated fields
  - Create Prisma migration file
  - Remove totalPaid field from GymSubscription
  - Remove outstandingAmount field from GymSubscription
  - Keep lastPaymentDate field
  - Test migration in development environment
  - _Requirements: 10.1, 10.2, 10.6_

- [ ]* 16.1 Write migration test
  - Test migration runs successfully
  - Test all queries work without removed fields
  - Test rollback works correctly
  - _Requirements: 10.6_

- [ ] 17. Update all TRPC endpoints to use new services
  - Update members.getMembers endpoint
  - Update dashboard.getFinancials endpoint
  - Update payments.recordPayment endpoint
  - Update subscriptions.create endpoint
  - Update subscriptions.extend endpoint
  - Ensure all endpoints use FinancialCalculationService
  - _Requirements: 1.1, 1.2, 10.3, 16.1, 16.2, 16.7_

- [ ]* 17.1 Write integration test for TRPC endpoints
  - Test all endpoints return consistent financial data
  - Test endpoints handle errors gracefully
  - _Requirements: 16.7, 16.10_

- [ ] 18. Update frontend components to display financial data
  - Update members list table to show calculated financials
  - Update member detail page to show financial breakdown
  - Update dashboard to show analytics from new service
  - Ensure all displays use consistent formatting
  - _Requirements: 16.1, 16.2, 16.3, 16.5, 16.9_

- [ ]* 18.1 Write E2E test for financial data display
  - Test member list shows correct financials
  - Test dashboard shows correct totals
  - Test financials update when payment recorded
  - _Requirements: 16.7, 16.10_

- [ ] 19. Final checkpoint - Ensure all tests pass
  - Run complete test suite
  - Verify all property tests pass (100+ iterations each)
  - Verify all integration tests pass
  - Verify all E2E tests pass
  - Check for any console errors or warnings
  - Ask the user if questions arise

- [ ] 20. Documentation and deployment
  - Update API documentation
  - Update developer documentation
  - Create migration guide for existing data
  - Deploy to staging environment
  - Perform smoke tests in staging
  - Deploy to production

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
- Integration tests validate component interactions
- E2E tests validate complete user flows
