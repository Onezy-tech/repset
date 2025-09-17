# Implementation Plan

- [x] 1. Set up Razorpay SDK and configuration









  - Install Razorpay Node.js SDK and configure environment variables
  - Create Razorpay client initialization with proper error handling
  - Add Razorpay configuration validation on application startup
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 2. Enhance database schema for trial periods and Razorpay integration





  - Add trialDuration field to PlatformPlan model
  - Add trialEndDate, trialStatus, and razorpaySubscriptionId fields to PlatformSubscription model
  - Add ON_TRIAL and EXPIRED values to GymStatus enum
  - Create database migration for new fields
  - _Requirements: 8.1, 9.1, 9.2_

- [x] 3. Implement core Razorpay service





  - Create RazorpayService class with plan management methods
  - Implement subscription creation and management methods
  - Add payment order creation and verification methods
  - Write webhook signature verification functionality
  - _Requirements: 1.1, 2.1, 2.2, 5.1_

- [x] 4. Create trial period management service





  - Implement trial subscription creation logic
  - Add trial expiry checking and notification system
  - Create automatic billing transition when trial expires
  - Write gym status update logic based on trial state
  - _Requirements: 8.1, 8.2, 8.3, 9.2, 9.3, 9.4, 9.5_

- [x] 5. Implement webhook handler for Razorpay events





  - Create webhook endpoint for receiving Razorpay notifications
  - Add event processing for subscription status changes
  - Implement payment success and failure event handlers
  - Create audit logging for all webhook events
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 6. Update subscription service with Razorpay integration





  - Replace dummy payment logic with actual Razorpay API calls
  - Implement subscription activation after successful payment
  - Add subscription cancellation through Razorpay
  - Create plan upgrade and downgrade functionality with proration
  - _Requirements: 1.2, 3.3, 4.1, 4.2, 7.1, 7.2, 7.3_

- [x] 7. Enhance tRPC routers for trial and payment management





  - Add trial subscription creation endpoint
  - Create payment order generation endpoint
  - Implement payment verification endpoint
  - Add subscription management endpoints (upgrade, cancel)
  - _Requirements: 1.1, 1.2, 3.1, 3.2, 7.1, 7.2_

- [x] 8. Implement automatic gym status management








  - Create service to update gym status based on subscription changes
  - Add real-time status updates when subscription events occur
  - Implement status change logging and audit trail
  - Write background job to check and update expired subscriptions
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [x] 9. Create invoice generation and notification system






  - Implement invoice generation for successful payments
  - Add email notification service for payment confirmations
  - Create renewal and failure notification templates
  - Add invoice history and download functionality
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 10. Add comprehensive error handling and retry logic






  - Implement exponential backoff for failed API calls
  - Create error logging and monitoring for payment failures
  - Add graceful degradation for Razorpay service outages
  - Write retry mechanisms for webhook processing failures
  - _Requirements: 1.3, 4.3, 5.4, 7.4_

- [x] 11. Write unit tests for Razorpay integration





  - Create tests for RazorpayService methods with mocked API responses
  - Write tests for trial period calculations and status transitions
  - Add tests for webhook signature verification and event processing
  - Create tests for payment verification and order creation
  - _Requirements: 1.1, 1.2, 5.1, 9.2_

- [x] 12. Write integration tests for subscription flow





  - Create end-to-end tests for trial subscription creation
  - Write tests for payment processing and subscription activation
  - Add tests for subscription cancellation and status updates
  - Create tests for plan upgrades with proration calculations
  - _Requirements: 1.2, 3.3, 4.1, 7.1, 7.3_

- [x] 13. Implement frontend payment forms with Razorpay





  - Create Razorpay payment form components using secure payment interface
  - Add payment method selection and management UI
  - Implement payment success and failure handling
  - Create subscription dashboard with billing history
  - _Requirements: 1.1, 3.1, 3.2, 6.4, 10.1_

- [x] 14. Add subscription management dashboard






  - Create admin interface for viewing subscription details
  - Add plan configuration and management interface
  - Implement subscription analytics and reporting
  - Create manual subscription management tools for admins
  - _Requirements: 2.1, 2.2, 2.3, 3.1_

- [x] 15. Implement security measures and compliance





  - Add API rate limiting for payment endpoints
  - Implement secure webhook endpoint with signature verification
  - Create audit logging for all subscription and payment operations
  - Add data encryption for sensitive subscription metadata
  - _Requirements: 5.1, 10.1, 10.2, 10.3, 10.4_