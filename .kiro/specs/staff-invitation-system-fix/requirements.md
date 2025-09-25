# Requirements Document

## Introduction

This feature addresses critical issues in the staff invitation system where data is not being saved, emails are not being sent, staff profiles are not being created in the database, and temporary Clerk IDs are not being generated properly. The system needs to mirror the working member invitation flow to ensure proper staff onboarding and data persistence.

## Requirements

### Requirement 1

**User Story:** As a gym admin, I want staff invitation data to be properly saved to the database, so that invited staff information is persisted and can be tracked throughout the invitation process.

#### Acceptance Criteria

1. WHEN an admin submits a staff invitation THEN the system SHALL save all form data to the staff_invites table
2. WHEN saving invitation data THEN the system SHALL include name, email, phone, gym ID, role type, department, employment details, and start date
3. WHEN the invitation is created THEN the system SHALL generate a unique invitation ID and token
4. WHEN data validation fails THEN the system SHALL prevent saving and display specific error messages
5. WHEN the invitation is saved successfully THEN the system SHALL return the invitation ID for link generation

### Requirement 2

**User Story:** As a gym admin, I want staff invitation emails to be sent automatically, so that invited staff members receive proper notification and invitation links.

#### Acceptance Criteria

1. WHEN a staff invitation is successfully created THEN the system SHALL send an email to the specified email address
2. WHEN sending the email THEN the system SHALL include the invitation link, gym details, and role information
3. WHEN the email service fails THEN the system SHALL log the error and notify the admin
4. WHEN the email is sent successfully THEN the system SHALL update the invitation status to "sent"
5. WHEN email delivery fails THEN the system SHALL maintain invitation status as "pending" for retry

### Requirement 3

**User Story:** As a gym admin, I want staff profiles to be created in the database with temporary Clerk IDs, so that the system can track staff members before they accept invitations (mirroring member invitation flow).

#### Acceptance Criteria

1. WHEN a staff invitation is created THEN the system SHALL create a staff profile with a temporary Clerk ID
2. WHEN creating the staff profile THEN the system SHALL use the same temp ID pattern as member invitations (temp_clerk_[timestamp]_[random])
3. WHEN the staff profile is created THEN the system SHALL include all employment details, working hours, and department information
4. WHEN the invitation is accepted THEN the system SHALL update the staff profile with the actual Clerk user ID
5. WHEN the profile update occurs THEN the system SHALL remove the temporary ID and activate the staff account

### Requirement 4

**User Story:** As a gym admin, I want to see accurate staff data in the staff list and profiles, so that I can properly manage my team with complete information including department and working hours.

#### Acceptance Criteria

1. WHEN viewing the staff list THEN the system SHALL display all staff members with their department, working hours, and employment status
2. WHEN displaying staff data THEN the system SHALL show both active staff and pending invitations
3. WHEN clicking on a staff member THEN the system SHALL open their complete profile with all employment details
4. WHEN viewing staff profiles THEN the system SHALL display working hours, department, contract type, and salary information
5. WHEN staff data is updated THEN the system SHALL refresh the display in real-time

### Requirement 5

**User Story:** As a gym admin, I want the staff invitation API to properly handle all employment details, so that comprehensive staff information is stored and retrievable.

#### Acceptance Criteria

1. WHEN the API receives staff invitation data THEN the system SHALL validate all required employment fields
2. WHEN processing employment details THEN the system SHALL save salary, working hours, shift patterns, and leave entitlements
3. WHEN creating the staff record THEN the system SHALL properly map role types to departments
4. WHEN the API call fails THEN the system SHALL return specific error messages for debugging
5. WHEN the invitation is processed THEN the system SHALL return complete invitation details including the generated ID

### Requirement 6

**User Story:** As a gym admin, I want proper error handling and logging for staff invitations, so that I can troubleshoot issues and ensure reliable operation.

#### Acceptance Criteria

1. WHEN API calls fail THEN the system SHALL log detailed error information for debugging
2. WHEN database operations fail THEN the system SHALL rollback transactions and maintain data consistency
3. WHEN email delivery fails THEN the system SHALL log the failure and allow for retry
4. WHEN validation errors occur THEN the system SHALL provide specific field-level error messages
5. WHEN system errors occur THEN the system SHALL display user-friendly messages while logging technical details

### Requirement 7

**User Story:** As a gym admin, I want the staff invitation acceptance flow to work properly, so that invited staff can successfully join and their profiles are activated correctly.

#### Acceptance Criteria

1. WHEN a staff member clicks the invitation link THEN the system SHALL validate the invitation token
2. WHEN the invitation is valid THEN the system SHALL allow the user to sign up or log in with Clerk
3. WHEN the user completes authentication THEN the system SHALL update their staff profile with the real Clerk ID
4. WHEN the profile is updated THEN the system SHALL activate the staff account and assign proper permissions
5. WHEN the acceptance is complete THEN the system SHALL redirect the user to the appropriate staff dashboard