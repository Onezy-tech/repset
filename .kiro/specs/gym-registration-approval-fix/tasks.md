# Implementation Plan

- [x] 1. Create subscription validation service for gym creation permissions





  - Create `src/server/services/platform/subscriptionValidationService.ts` with validation logic
  - Implement `validateGymCreation` function to check user's subscription status and plan limits
  - Implement `checkPlanLimits` function to validate current gym count against plan limits
  - Write unit tests for subscription validation logic
  - _Requirements: 2.3, 2.4, 2.5_

- [x] 2. Enhance gym creation service with subscription integration








  - Modify `src/server/services/gym/createGym.ts` to integrate subscription validation
  - Add subscription status checking before gym creation in `createMinimalGym` function
  - Implement logic to set appropriate gym status based on user's plan (PENDING_APPROVAL, ON_TRIAL, ACTIVE)
  - Add plan limit enforcement with clear error messages for limit exceeded scenarios
  - Write unit tests for enhanced gym creation logic
  - _Requirements: 1.1, 2.1, 2.2, 2.3_

- [x] 3. Create subscription synchronization service for status management







  - Create `src/server/services/platform/subscriptionSyncService.ts` for gym status synchronization
  - Implement `syncGymStatuses` function to update all user's gyms when subscription changes
  - Implement `handleTrialExpiration` function to suspend gyms when trial expires
  - Implement `handleSubscriptionRenewal` function to reactivate gyms on subscription renewal
  - Write unit tests for synchronization service
  - _Requirements: 3.3, 3.4, 3.5, 3.6_

- [x] 4. Enhance platform subscription tRPC router with gym creation integration





  - Modify `src/server/api/routers/platform/subscription.ts` to include gym status updates
  - Add gym status synchronization calls in subscription lifecycle methods (create, verify, cancel)
  - Ensure trial conversion updates all related gym statuses to active
  - Add error handling for gym status update failures
  - Write integration tests for subscription-gym status coordination
  - _Requirements: 1.6, 1.7, 3.5, 3.7_

- [x] 5. Update gym pending page with plan selection and payment options





  - Modify `src/components/admin/pending/gym-pending-client.tsx` to show platform plans
  - Add plan selection interface with trial options display
  - Implement "Pay Now" vs "Pay at End of Trial" option buttons
  - Add logic to ensure equivalent plan durations regardless of payment timing
  - Integrate with existing subscription payment flow
  - Write component tests for pending page functionality
  - _Requirements: 1.3, 1.4, 1.5, 1.7_

- [x] 6. Enhance subscription dashboard with gym registration status









  - Modify subscription dashboard component to show gym registration status
  - Add gym count display with plan limit information
  - Show trial status and remaining days prominently for trial users
  - Add upgrade prompts when approaching or exceeding gym limits
  - Display registration status breakdown by plan type
  - Write component tests for dashboard enhancements
  - _Requirements: 4.1, 4.2, 4.4, 3.1_

- [x] 7. Implement trial management enhancements for gym status updates





  - Extend existing trial management service to handle gym status updates
  - Add automatic gym status changes when trial expires (convert to suspended)
  - Add automatic gym status changes when trial converts to paid (convert to active)
  - Implement trial expiration notifications with gym impact warnings
  - Add batch status update functionality for multiple gyms
  - Write unit tests for trial-gym status integration
  - _Requirements: 3.1, 3.2, 3.3, 3.5, 3.7_

- [x] 8. Add gym creation permission validation to gym creation tRPC router





  - Modify `src/server/api/routers/gym/createGym.ts` to use subscription validation service
  - Add pre-creation validation calls before gym creation attempts
  - Implement clear error responses for plan limit violations
  - Add upgrade suggestion logic when limits are exceeded
  - Return appropriate redirect URLs based on user's subscription status
  - Write integration tests for gym creation permission enforcement
  - _Requirements: 2.3, 2.4, 5.3, 5.5_

- [x] 9. Create automated status synchronization cron job





  - Create new cron job in `src/server/cron/` for subscription-gym status synchronization
  - Implement periodic checks for trial expiration and subscription status changes
  - Add batch processing for gym status updates based on subscription changes
  - Add logging and monitoring for synchronization operations
  - Integrate with existing cron job infrastructure
  - Write tests for cron job functionality
  - _Requirements: 3.3, 3.4, 3.6_

- [x] 10. Implement error handling and edge case management





  - Add comprehensive error handling for subscription service unavailability
  - Implement fallback logic when plan limits cannot be determined
  - Add retry mechanisms for failed payment processing
  - Handle concurrent gym creation scenarios with proper locking
  - Add validation for subscription changes during gym registration process
  - Write tests for error scenarios and edge cases
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 11. Add audit logging and monitoring for subscription-gym operations




  - Enhance existing audit logging to include gym creation with subscription context
  - Add logging for plan limit checks and enforcement actions
  - Implement monitoring for trial conversion rates and gym approval workflows
  - Add alerts for payment processing failures and subscription issues
  - Create dashboard metrics for gym registration success rates by plan type
  - Write tests for audit logging functionality
  - _Requirements: 4.3, 4.6_

- [ ] 12. Write comprehensive integration tests for end-to-end workflow




  - Create integration tests for complete gym registration flow (no plan → trial → active)
  - Test gym registration flow for existing plan holders with limit validation
  - Test subscription lifecycle integration with gym status updates
  - Test payment processing integration with both immediate and trial payment options
  - Test error scenarios and recovery mechanisms
  - Test concurrent registration scenarios and plan limit enforcement
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_