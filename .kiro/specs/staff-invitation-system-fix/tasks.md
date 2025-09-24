# Implementation Plan

- [x] 1. Investigate and fix database schema issues







  - [x] 1.1 Verify staff_invites table exists and has correct structure



    - Check if staff_invites table exists in database
    - Verify all required columns are present (id, gym_id, name, email, phone, role_type, department, employment_details, token, status, etc.)
    - Create missing table or add missing columns if needed
    - _Requirements: 1.1, 1.3, 1.5_


  - [x] 1.2 Verify staff_profiles table supports temporary Clerk IDs

    - Check if staff_profiles table has temp_clerk_id column
    - Verify staff_invite_id foreign key relationship exists
    - Add missing columns for temporary ID support
    - Update existing records to support new structure
    - _Requirements: 3.1, 3.2, 3.3_

  - [x] 1.3 Create database indexes for performance


    - Add indexes on frequently queried columns (gym_id, email, token, temp_clerk_id)
    - Create composite indexes for staff list queries
    - Optimize query performance for large datasets
    - _Requirements: 4.1, 4.5_

- [x] 2. Fix staff invitation API implementation





  - [x] 2.1 Implement or fix createStaffInvite tRPC endpoint


    - Create api.gym.staffInvites.createStaffInvite mutation if missing
    - Implement proper data validation and sanitization
    - Add comprehensive error handling with specific error codes
    - Ensure proper request/response type definitions
    - _Requirements: 1.1, 1.4, 5.1, 5.4_

  - [x] 2.2 Implement staff invitation database operations


    - Create transaction-based invitation creation logic
    - Implement proper data mapping from API request to database
    - Add rollback mechanisms for failed operations
    - Include proper error logging and monitoring
    - _Requirements: 1.2, 1.5, 6.2_

  - [x] 2.3 Add employment details processing


    - Implement proper JSONB storage for employment details
    - Add validation for working hours, salary, and contract information
    - Ensure department mapping from role types works correctly
    - Handle complex employment data structures properly
    - _Requirements: 5.2, 5.3_

- [x] 3. Implement temporary Clerk ID system (mirroring member invitations)





  - [x] 3.1 Create temporary Clerk ID generation function


    - Implement generateTempClerkId() function matching member invitation pattern
    - Use timestamp and random string combination for uniqueness
    - Add collision detection and retry logic
    - _Requirements: 3.1, 3.2_

  - [x] 3.2 Implement staff profile creation with temp IDs


    - Create staff profile during invitation creation (not acceptance)
    - Store all employment details in the profile immediately
    - Link staff profile to invitation record via foreign key
    - Set initial status as 'pending' for temp profiles
    - _Requirements: 3.3, 3.4_


  - [x] 3.3 Implement Clerk ID update mechanism for acceptance (mirroring member invite flow)

    - Create invitation acceptance endpoint that updates temp ID to real Clerk ID
    - When staff accepts invite and signs up/logs in for first time, capture their actual Clerk user ID
    - Update staff profile: replace temp_clerk_id with actual userId from Clerk authentication
    - Remove temporary ID and update status from 'pending' to 'active'
    - Follow exact same pattern as member invitation acceptance flow
    - _Requirements: 3.5, 7.3, 7.4_

- [x] 4. Fix email service integration





  - [x] 4.1 Implement staff invitation email template


    - Create email template specifically for staff invitations
    - Include gym details, role information, and invitation link
    - Add proper styling and branding consistent with member emails
    - _Requirements: 2.1, 2.2_

  - [x] 4.2 Implement email sending logic


    - Integrate with existing email service (matching member invitation pattern)
    - Add proper error handling for email delivery failures
    - Implement retry logic for failed email sends
    - Update invitation status based on email delivery success
    - _Requirements: 2.3, 2.4, 2.5_

  - [x] 4.3 Add email delivery tracking


    - Log email send attempts and results
    - Update invitation status to 'sent' when email succeeds
    - Maintain 'pending' status when email fails for retry
    - Add email delivery timestamps to invitation records
    - _Requirements: 2.4, 2.5, 6.3_

- [x] 5. Fix frontend staff invitation modal integration





  - [x] 5.1 Update API call in InviteStaffModal component


    - Fix the mutation call to use correct API endpoint
    - Ensure proper data mapping from form to API request
    - Add proper loading states during API calls
    - Handle API responses correctly (success and error cases)
    - _Requirements: 1.1, 1.4_

  - [x] 5.2 Fix form data validation and submission


    - Ensure all form fields are properly validated before submission
    - Map employment details correctly to API request format
    - Add client-side validation that matches backend requirements
    - Display proper error messages for validation failures
    - _Requirements: 1.4, 5.1_

  - [x] 5.3 Implement proper success handling


    - Display success message when invitation is created
    - Generate and display invitation link correctly
    - Trigger parent component refresh to show new pending invitation
    - Reset form state properly after successful submission
    - _Requirements: 1.5, 4.5_

- [x] 6. Fix staff list and profile data display





  - [x] 6.1 Implement proper staff data fetching


    - Create or fix API endpoint for fetching staff list with complete data
    - Include both active staff and pending invitations in results
    - Fetch employment details, working hours, and department information
    - Add proper error handling for data fetching failures
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 6.2 Update staff list component to display complete information


    - Show department, working hours, contract type, and employment status
    - Display pending invitations with appropriate status indicators
    - Add proper loading states and error handling
    - Implement real-time data refresh capabilities
    - _Requirements: 4.1, 4.2, 4.5_


  - [x] 6.3 Fix staff profile detail view

    - Ensure staff profile drawer shows complete employment information
    - Display working hours, salary, department, and contract details
    - Handle both active staff and pending invitation profiles
    - Add proper error states for missing or incomplete data
    - _Requirements: 4.3, 4.4_

- [x] 7. Implement invitation acceptance flow






  - [x] 7.1 Create staff invitation acceptance page

    - Implement invitation validation by token
    - Create user-friendly acceptance interface
    - Handle expired or invalid invitations gracefully
    - _Requirements: 7.1, 7.2_

  - [x] 7.2 Implement Clerk authentication integration


    - Allow users to sign up or log in during acceptance
    - Capture Clerk user ID after successful authentication
    - Handle authentication errors and edge cases
    - _Requirements: 7.2, 7.3_

  - [x] 7.3 Implement profile activation logic (same as member invite)


    - When staff completes Clerk signup/login, capture their actual Clerk user ID
    - Update staff_profiles table: set userId = actual_clerk_id, set temp_clerk_id = null
    - Change profile status from 'pending' to 'active'
    - Assign proper staff permissions and roles based on roleType
    - Mirror the exact same flow used in member invitation acceptance
    - Redirect to appropriate staff dashboard after activation
    - _Requirements: 7.3, 7.4, 7.5_

- [ ] 8. Add comprehensive error handling and logging
  - [ ] 8.1 Implement detailed error logging
    - Add structured logging for all API operations
    - Log database transaction failures with context
    - Track email delivery failures and retry attempts
    - Monitor invitation acceptance success rates
    - _Requirements: 6.1, 6.5_

  - [ ] 8.2 Implement user-friendly error messages
    - Create specific error messages for different failure scenarios
    - Add retry mechanisms for transient failures
    - Provide clear guidance for resolving common issues
    - _Requirements: 6.4, 6.5_

  - [ ] 8.3 Add data consistency checks
    - Implement validation to ensure data integrity
    - Add checks for orphaned records and inconsistent states
    - Create cleanup procedures for failed invitation attempts
    - _Requirements: 6.2_

- [ ] 9. Test complete staff invitation flow
  - [ ] 9.1 Test invitation creation and data persistence
    - Verify all form data is saved correctly to database
    - Test employment details are stored and retrievable
    - Validate temporary Clerk ID generation and storage
    - Confirm invitation tokens are generated and valid
    - _Requirements: 1.1, 1.2, 1.3, 3.1, 3.2, 3.3_

  - [ ] 9.2 Test email delivery and invitation links
    - Verify invitation emails are sent successfully
    - Test invitation links are generated correctly and work
    - Validate email content includes all required information
    - Test email delivery failure handling and retry logic
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [ ] 9.3 Test staff profile creation and display
    - Verify staff profiles are created with temporary IDs
    - Test staff list displays pending invitations correctly
    - Validate employment details are shown properly
    - Confirm department and working hours are displayed
    - _Requirements: 3.3, 4.1, 4.2, 4.3, 4.4_

  - [ ] 9.4 Test invitation acceptance and profile activation
    - Test invitation acceptance flow end-to-end
    - Verify Clerk ID update mechanism works correctly
    - Validate profile activation and permission assignment
    - Test redirect to staff dashboard after acceptance
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [ ] 9.5 Test error scenarios and edge cases
    - Test duplicate email handling
    - Verify expired invitation handling
    - Test database failure recovery
    - Validate email delivery failure scenarios
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_