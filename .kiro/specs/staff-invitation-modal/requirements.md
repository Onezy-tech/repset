# Requirements Document

## Introduction

This feature implements a fully functional staff invitation modal that integrates with the existing backend API to send email invitations to potential staff members. The modal should follow the same architecture and patterns as the existing InviteMemberModal, providing a consistent user experience while handling staff-specific data and workflows.

## Requirements

### Requirement 1

**User Story:** As a gym admin, I want to invite staff members through a multi-step modal form, so that I can efficiently onboard new team members with proper role assignments and employment details.

#### Acceptance Criteria

1. WHEN the admin opens the staff invitation modal THEN the system SHALL display a 5-step wizard interface
2. WHEN the admin completes each step THEN the system SHALL validate the form data before allowing progression
3. WHEN the admin submits the invitation THEN the system SHALL send an email invitation to the specified email address
4. WHEN the invitation is sent successfully THEN the system SHALL display a success screen with the invitation link

### Requirement 2

**User Story:** As a gym admin, I want to fetch real gym data and role definitions from the API, so that I can assign staff members to the correct locations and roles.

#### Acceptance Criteria

1. WHEN the modal opens THEN the system SHALL fetch the user's gyms from the API
2. WHEN a gym is selected THEN the system SHALL display available role definitions for staff assignment
3. WHEN the admin profile is loaded THEN the system SHALL use the admin's profile ID for the invitation
4. IF the API calls fail THEN the system SHALL display appropriate error messages

### Requirement 3

**User Story:** As a gym admin, I want to validate staff member information before sending invitations, so that I can ensure data quality and prevent duplicate invitations.

#### Acceptance Criteria

1. WHEN the admin enters contact details THEN the system SHALL validate name, email format, and phone number format
2. WHEN the admin selects assignment details THEN the system SHALL require gym selection and role assignment
3. WHEN the admin chooses employment details THEN the system SHALL validate salary if employment details are included
4. WHEN validation fails THEN the system SHALL display specific error messages for each field

### Requirement 4

**User Story:** As a gym admin, I want to send staff invitations through the backend API, so that the system can handle email delivery and invitation tracking.

#### Acceptance Criteria

1. WHEN the admin submits a valid invitation THEN the system SHALL call the staff invite API endpoint
2. WHEN the API call succeeds THEN the system SHALL display the invitation link and success message
3. WHEN the API call fails THEN the system SHALL display appropriate error messages with toast notifications
4. WHEN the invitation is created THEN the system SHALL generate a unique invitation URL

### Requirement 5

**User Story:** As a gym admin, I want to manage the invitation process with proper loading states and error handling, so that I have clear feedback on the invitation status.

#### Acceptance Criteria

1. WHEN the invitation is being sent THEN the system SHALL display loading indicators and disable form interactions
2. WHEN errors occur THEN the system SHALL display toast notifications with descriptive error messages
3. WHEN the invitation succeeds THEN the system SHALL show a success toast and update the modal state
4. WHEN the admin closes the modal THEN the system SHALL reset all form data and states

### Requirement 6

**User Story:** As a gym admin, I want to copy invitation links and resend invitations, so that I can easily share invitation details with staff members.

#### Acceptance Criteria

1. WHEN the invitation is successful THEN the system SHALL provide a copy-to-clipboard function for the invitation link
2. WHEN the admin clicks copy THEN the system SHALL copy the link and show a success toast
3. WHEN the admin clicks resend THEN the system SHALL trigger the resend functionality (to be implemented)
4. WHEN clipboard operations fail THEN the system SHALL display appropriate error messages

### Requirement 7

**User Story:** As a gym admin, I want to view real staff data on the admin dashboard, so that I can see actual staff members and pending invitations instead of dummy data.

#### Acceptance Criteria

1. WHEN the admin views the staff section THEN the system SHALL fetch real staff data from the API
2. WHEN staff data is loaded THEN the system SHALL display active staff members with their roles and details
3. WHEN there are pending staff invitations THEN the system SHALL display them separately with pending status
4. WHEN the API calls fail THEN the system SHALL display appropriate error states and retry options