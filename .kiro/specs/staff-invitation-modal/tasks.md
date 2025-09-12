# Implementation Plan

- [x] 1. Analyze existing member invitation system





  - Study member invitation modal implementation patterns
  - Review member invitation backend services and API structure
  - Understand member profile creation with temp Clerk ID logic
  - Analyze member invitation acceptance flow and Clerk ID update mechanism
  - _Requirements: 1.1, 2.1, 4.1, 7.1_

- [x] 2. Update InviteStaffModal with API integration





  - [x] 2.1 Replace mock gym data with real API calls


    - Import and implement `api.gym.my.getMyGyms.useQuery` hook
    - Add proper loading states for gym data fetching
    - Handle gym data loading errors with appropriate UI feedback
    - _Requirements: 2.1, 2.2_

  - [x] 2.2 Implement admin profile fetching


    - Add `api.user.getAdminProfile.useQuery` hook integration
    - Set admin profile ID state when data is available
    - Handle admin profile loading errors
    - _Requirements: 2.3_

  - [x] 2.3 Replace mock staff role definitions with real data


    - Remove hardcoded staffRoleDefinitions array
    - Implement API call to fetch available staff roles/definitions
    - Update role selection UI to use real role data
    - _Requirements: 2.2_

- [x] 3. Implement staff invitation submission





  - [x] 3.1 Create staff invite mutation hook


    - Implement `api.gym.staffInvites.createStaffInvite.useMutation`
    - Add success handler to set invitation link and success state
    - Add error handler with toast notifications for different error types
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 3.2 Update handleSubmit function


    - Replace mock API call with real staff invite mutation
    - Map form data to correct API request format
    - Handle employment details conditionally (only when includeEmploymentDetails is true)
    - Add proper error handling and loading states
    - _Requirements: 4.1, 4.4_

  - [x] 3.3 Implement invitation link generation


    - Update success handler to generate proper invitation URL
    - Use returned invitation ID to create acceptance link
    - Match member invitation URL pattern for consistency
    - _Requirements: 4.4_

- [x] 4. Enhance form validation and error handling





  - [x] 4.1 Update validation logic


    - Review and align validation rules with backend requirements
    - Add proper email format validation
    - Implement phone number validation
    - Add salary validation when employment details are included
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 4.2 Implement comprehensive error handling


    - Add toast notifications for API errors using sonner
    - Handle duplicate email errors specifically
    - Add network error handling with retry suggestions
    - Implement proper error state management
    - _Requirements: 5.2, 5.3_


  - [x] 4.3 Add loading states and UI feedback

    - Implement proper loading indicators during API calls
    - Disable form interactions while submitting
    - Add loading spinners and disabled states to buttons
    - Show progress indicators during multi-step form submission
    - _Requirements: 5.1_

- [x] 5. Implement success state and invitation management





  - [x] 5.1 Update success screen functionality


    - Implement proper clipboard copy functionality for invitation links
    - Add success toast notifications when link is copied
    - Handle clipboard API errors gracefully
    - _Requirements: 6.1, 6.2, 6.4_

  - [x] 5.2 Add invitation resend functionality placeholder


    - Create resend function structure (to be implemented later)
    - Add proper UI feedback for resend action
    - Implement basic error handling for resend failures
    - _Requirements: 6.3_

  - [x] 5.3 Implement modal state management


    - Add proper form reset on modal close
    - Implement onSuccess callback to refresh parent data
    - Add proper cleanup of API subscriptions
    - Handle modal state persistence during API calls
    - _Requirements: 5.4_

- [x] 6. Update staff dashboard with real data integration





  - [x] 6.1 Implement staff data fetching in dashboard


    - Add `api.gym.staff.getStaff.useQuery` hook to staff dashboard component
    - Replace mock staff data with real API data
    - Implement proper loading states for staff data
    - _Requirements: 7.1, 7.2_

  - [x] 6.2 Display pending staff invitations


    - Fetch and display pending staff invitations separately
    - Show invitation status and details
    - Add proper styling for pending vs active staff
    - _Requirements: 7.3_

  - [x] 6.3 Add data refresh after invitation


    - Implement data refetch when staff invitation is successful
    - Update staff list to show new pending invitation
    - Add optimistic updates where appropriate
    - _Requirements: 7.2_

  - [x] 6.4 Implement error handling for staff dashboard


    - Add error states for failed staff data loading
    - Implement retry mechanisms for failed API calls
    - Show appropriate error messages to users
    - _Requirements: 7.4_

- [ ] 7. Test and validate complete invitation flow
  - [ ] 7.1 Test staff invitation creation
    - Verify form validation works correctly
    - Test successful invitation creation and email sending
    - Validate invitation link generation and format
    - Test error scenarios and proper error handling
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ] 7.2 Test dashboard integration
    - Verify staff data loads correctly from API
    - Test pending invitations display properly
    - Validate data refresh after new invitations
    - Test error states and retry functionality
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [ ] 7.3 Test invitation acceptance flow
    - Verify staff invitation acceptance works end-to-end
    - Test Clerk ID update mechanism during acceptance
    - Validate staff profile activation after acceptance
    - Test permission assignment for new staff members
    - _Requirements: 4.4_

  - [ ] 7.4 Perform comprehensive testing
    - Test complete user journey from invitation to acceptance
    - Validate email delivery and invitation link functionality
    - Test edge cases and error scenarios
    - Verify UI/UX consistency with member invitation modal
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 5.1, 5.2, 5.3_