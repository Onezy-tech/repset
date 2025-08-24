# Implementation Plan

- [x] 1. Update database schema for enhanced member invites

  - Add new fields to MemberInvite model to track pre-created records (createdUserId, createdMemberProfileId, createdSubscriptionId, createdPaymentId)
  - Create database migration script for schema changes
  - Update Prisma client generation
  - _Requirements: 5.1, 5.2_

-

- [x] 2. Create temporary Clerk ID utility functions

  - [x] 2.1 Implement temporary Clerk ID generator

    - Write function to generate unique temporary Clerk IDs with `temp_` prefix
    - Add validation to ensure uniqueness and proper format
    - Create unit tests for ID generation and uniqueness
    - _Requirements: 5.3_

  - [ ] 2.2 Create Clerk ID validation utilities
    - Write function to identify temporary vs real Clerk IDs
    - Add validation for Clerk ID format and conflicts
    - Create unit tests for validation logic
    - _Requirements: 5.4_

- [x] 3. Enhance CreateMemberInvite service for pre-population

  - [x] 3.1 Update service input interface

    - Extend CreateMemberInviteData interface with payment and subscription details
    - Add optional member profile details to interface
    - Update input validation for new fields
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 3.2 Implement pre-population transaction logic

    - Create database transaction that creates User, MemberProfile, GymSubscription, Payment, and UserRole records
    - Generate temporary Clerk ID for User record
    - Set GymSubscription status to ACTIVE immediately
    - Create Payment record with CAPTURED status

    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.5_

  - [x] 3.3 Add comprehensive error handling and rollback

    - Implement transaction rollback on any failure
    - Add validation for duplicate users and invites
    - Handle payment validation errors
    - Create error messages for various failure scenarios
    - _Requirements: 5.1, 5.2, 6.1, 6.2, 6.4, 6.5_

  - [x] 3.4 Update email notification with enhanced data

    - Modify invitation email to include subscription and payment information
    - Update email templates with pre-configured membership details
    - Ensure email sending failures don't rollback the transaction
    - _Requirements: 1.5_

- [x] 4. Enhance AcceptMemberInvite service for Clerk ID linking


  - [x] 4.1 Update invite acceptance validation

    - Modify service to handle pre-created User records
    - Add validation for temporary Clerk ID identification
    - Ensure email matching between invite and authenticated user
    - _Requirements: 3.1, 3.2_

  - [x] 4.2 Implement Clerk ID update logic

    - Update User record from temporary to real Clerk ID
    - Validate that real Clerk ID is not already in use
    - Ensure atomic update of User record
    - _Requirements: 3.2, 5.4_

  - [x] 4.3 Grant immediate gym access

    - Verify UserRole is properly configured for gym access
    - Ensure GymSubscription is active and accessible
    - Update invite status to ACCEPTED
    - Return appropriate redirect URL for member dashboard
    - _Requirements: 3.3, 3.4, 3.5_



- [-] 5. Create comprehensive unit tests




  - [x] 5.1 Test CreateMemberInvite service



    - Test successful pre-population flow with all record creation
    - Test transaction rollback scenarios for each failure point
    - Test duplicate prevention for users and invites
    - Test payment validation and error handling
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5_




  - [x] 5.2 Test AcceptMemberInvite service






    - Test successful invite acceptance with Clerk ID update
    - Test error scenarios (expired invite, email mismatch, Clerk ID conflict)
    - Test access granting with pre-created subscription

    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 5.3 Test utility functions

    - Test temporary Clerk ID generation and uniqueness
    - Test Clerk ID validation and format checking
    - Test edge cases and error conditions
    - _Requirements: 5.3, 5.4_

- [x] 6. Update API routes and input validation

  - [x] 6.1 Enhance member invite API endpoints

    - Update createInvite endpoint to accept new payment and subscription fields
    - Add input validation for enhanced member invite data
    - Update response format to include pre-created record references
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 6.2 Update invite acceptance API endpoint

    - Modify acceptInvite endpoint to handle pre-created user linking
    - Update error responses for new failure scenarios
    - Ensure proper authentication flow integration
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 7. Implement invite status tracking and management

  - [x] 7.1 Create enhanced invite listing functionality

    - Update getMemberInvites to include associated subscription and payment data
    - Add filtering and sorting options for invite status
    - Include pre-created record details in invite responses
    - _Requirements: 4.1, 4.2_

  - [x] 7.2 Implement invite expiration handling

    - Create background job or service to handle invite expiration
    - Mark associated records as inactive when invites expire
    - Send reminder emails for pending invites after 7 days
    - _Requirements: 4.3, 4.5_

- [ ] 8. Create integration tests

  - [ ] 8.1 Test end-to-end invite flow

    - Test complete flow from admin invite creation to member acceptance
    - Verify all records are created correctly and linked properly
    - Test data consistency throughout the entire process
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ] 8.2 Test error scenarios and edge cases
    - Test various failure points and recovery mechanisms
    - Test concurrent invite creation and acceptance
    - Test database transaction rollback scenarios
    - _Requirements: 5.1, 5.2, 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 9. Update frontend components for enhanced invite creation


  - [x] 9.1 Enhance member invite form

    - Add payment details fields to invite creation form
    - Add subscription configuration options
    - Add optional member profile detail fields
    - Implement form validation for new fields
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 9.2 Update invite management interface

    - Display associated subscription and payment information in invite lists
    - Show pre-created record status and details
    - Add actions for managing pre-populated invites
    - _Requirements: 4.1, 4.2_

- [x] 10. Implement data cleanup and maintenance




  - [x] 10.1 Create cleanup procedures for expired invites



    - Implement soft-delete functionality for expired invite records
    - Create maintenance scripts for cleaning up orphaned pre-created records
    - Add logging and monitoring for cleanup operations
    - _Requirements: 4.3_

  - [x] 10.2 Add monitoring and alerting


    - Implement logging for pre-population transaction success/failure
    - Add metrics tracking for invite acceptance rates
    - Create alerts for failed pre-population attempts
    - _Requirements: 5.1, 5.2_
