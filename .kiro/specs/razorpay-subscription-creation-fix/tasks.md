# Implementation Plan

- [x] 1. Set up enhanced trial management infrastructure




  - Create enhanced trial management service with proper trial-first logic
  - Implement trial subscription creation without immediate payment processing
  - Add multi-gym eligibility checking functionality
  - Write comprehensive unit tests for trial management service
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Implement trial period initialization and status management





- [x] 2.1 Create trial subscription without payment processing


  - Modify createTrialSubscription to start trial immediately with ACTIVE trial status
  - Set trialEndDate based on plan's trialDuration
  - Update gym status to "on_trial" when trial starts
  - Ensure proper inheritance for users with existing multi-gym subscriptions
  - _Requirements: 1.1, 1.2, 1.4_

- [x] 2.2 Implement early conversion payment processing during trial


  - Create createTrialPaymentOrder method to allow payment during active trial
  - Implement verifyTrialPayment for early trial-to-active conversion
  - Ensure Razorpay subscription creation with start date after trial ends
  - Update local subscription status to active while maintaining trial period
  - _Requirements: 2.1, 2.2_

- [x] 2.3 Handle trial expiry without payment


  - Implement automatic trial expiry detection and status updates
  - Set gym status to "expired" and subscription status to "trial_expired" when trial ends
  - Add grace period handling for payment completion after trial expiry
  - Create notification system for trial expiry warnings
  - _Requirements: 2.3, 2.5, 4.1, 4.2_

- [x] 3. Implement multi-gym subscription management





- [x] 3.1 Create multi-gym management service


  - Implement checkGymRegistrationEligibility to verify subscription capabilities
  - Create registerGymUnderSubscription for seamless gym addition
  - Add plan limit enforcement before allowing new gym registrations
  - Implement status inheritance logic for new gyms under existing subscriptions
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 3.2 Implement subscription status propagation


  - Create propagateStatusToAllGyms method for bulk status updates
  - Ensure trial gyms get "on_trial" status and active subscriptions get "active" status
  - Handle subscription expiry by setting all associated gyms to "expired" status
  - Add proper audit logging for multi-gym status changes
  - _Requirements: 3.1, 3.2, 3.4, 6.1, 6.2, 6.3, 6.4_

- [x] 4. Enhance gym status management for trial periods




- [x] 4.1 Extend gym status management service with trial-specific handling


  - Add handleTrialStatusChange method for trial-specific status transitions
  - Implement proper mapping between trial status and gym status
  - Create syncMultiGymStatus for multi-gym scenario handling
  - Add comprehensive logging for all gym status changes during trial periods
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 7.1, 7.3_

- [x] 4.2 Implement automatic trial period management


  - Create trial expiry notification system (3 days and 1 day warnings)
  - Implement automatic payment attempt when trial expires with payment method
  - Add proper status transitions from "on_trial" to "active" after successful payment
  - Handle failed automatic payments with appropriate status updates
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 5. Remove demo payment logic and implement real Razorpay integration





- [x] 5.1 Remove legacy processPayment method for platform subscriptions


  - Identify and remove demo payment logic from platform subscription flows
  - Replace processPayment calls with proper Razorpay order creation and verification
  - Ensure gym-level payments remain unchanged (only modify PlanScope.PLATFORM flows)
  - Add proper error handling for Razorpay integration failures
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [x] 5.2 Implement real Razorpay payment processing for platform subscriptions


  - Create proper Razorpay order creation for subscription payments
  - Implement payment verification with signature validation
  - Add Razorpay subscription creation after successful payment verification
  - Ensure proper invoice generation and notification after payment success
  - _Requirements: 8.1, 2.1, 2.2_

- [x] 6. Implement platform admin subscription route access control





- [x] 6.1 Add platform role "admin" access control for subscription routes


  - Implement middleware to verify platform role "admin" for /subscription routes
  - Add proper redirect/denial for users without platform admin role
  - Create subscription management interface for platform admins
  - Display subscription status, trial information, and payment options for admins
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 6.2 Implement multi-gym subscription display for platform admins

  - Show how subscription affects all owned gyms in admin interface
  - Display current gym count and plan limits
  - Add gym management options within subscription interface
  - Implement proper error messaging for gym limit exceeded scenarios
  - _Requirements: 9.4, 3.3_

- [x] 7. Implement comprehensive error handling and logging




- [x] 7.1 Create trial-specific error handling


  - Implement TrialError class with proper error codes and recovery actions
  - Add error handling for duplicate trial creation attempts
  - Handle invalid trial state transitions with clear error messages
  - Implement proper logging for all trial period operations with timestamps
  - _Requirements: 7.1, 7.4_

- [x] 7.2 Implement payment processing error handling


  - Create PaymentProcessingError class for Razorpay integration failures
  - Add proper error handling for payment verification failures
  - Implement retry logic for transient payment processing errors
  - Add comprehensive logging for payment processing events during trial periods
  - _Requirements: 7.2, 7.4_

- [x] 7.3 Implement multi-gym error handling and audit logging


  - Create MultiGymError class for gym limit and propagation failures
  - Add error handling for status propagation failures across multiple gyms
  - Implement detailed logging for trial-to-active conversion events
  - Create audit trail for all subscription operation failures with recovery options
  - _Requirements: 7.3, 7.4_

- [x] 8. Create comprehensive test suite








- [x] 8.1 Write unit tests for trial management functionality


  - Test trial subscription creation without immediate payment
  - Test early conversion payment processing during trial periods
  - Test trial expiry handling with and without payment methods
  - Test multi-gym eligibility checking and status inheritance
  - _Requirements: All trial-related requirements_

- [x] 8.2 Write integration tests for payment processing


  - Test end-to-end trial subscription creation and payment flow
  - Test Razorpay order creation and payment verification during trials
  - Test subscription activation after successful payment verification
  - Test error handling with Razorpay service failures and network issues
  - _Requirements: All payment-related requirements_

- [x] 8.3 Write tests for multi-gym scenarios and status management






  - Test gym registration with existing active subscriptions
  - Test status propagation across multiple gyms during subscription changes
  - Test plan limit enforcement and error handling
  - Test admin subscription route access control and interface functionality
  - _Requirements: All multi-gym and admin interface requirements_

- [x] 9. Update API routes and integrate all components





- [x] 9.1 Update platform subscription router with new trial-aware methods


  - Integrate enhanced trial management service into subscription router
  - Update existing endpoints to use new trial-first payment logic
  - Add new endpoints for trial management and early conversion
  - Ensure proper error handling and response formatting for all endpoints
  - _Requirements: All requirements_

- [x] 9.2 Wire together all services and ensure proper integration


  - Integrate multi-gym management service with subscription creation flow
  - Connect enhanced gym status management with trial and subscription services
  - Ensure proper service dependencies and error propagation
  - Add comprehensive integration testing for complete subscription lifecycle
  - _Requirements: All requirements_