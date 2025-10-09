# Requirements Document

## Introduction

This feature standardizes the staff invitation URL structure to match the member invitation pattern. Currently, staff invitations use `/invitations/staff/accept/{token}` while member invitations use `/invitations/accept/{id}`. This inconsistency creates confusion and maintenance overhead. The goal is to unify both invitation types under the same URL pattern `/invitations/accept/{id}` while maintaining all existing functionality.

## Requirements

### Requirement 1

**User Story:** As a gym administrator, I want staff invitation URLs to follow the same pattern as member invitations, so that the system is consistent and easier to manage.

#### Acceptance Criteria

1. WHEN a staff invitation is created THEN the system SHALL generate a URL in the format `/invitations/accept/{id}`
2. WHEN a staff invitation email is sent THEN it SHALL contain the standardized URL format
3. WHEN the invitation URL is copied from the admin interface THEN it SHALL use the standardized format
4. WHEN staff invitations are created THEN they SHALL use the same ID-based system as member invitations

### Requirement 2

**User Story:** As a staff member receiving an invitation, I want to access my invitation through a consistent URL pattern, so that the experience is predictable and professional.

#### Acceptance Criteria

1. WHEN a staff member clicks an invitation link THEN they SHALL be directed to `/invitations/accept/{id}`
2. WHEN the invitation page loads THEN it SHALL correctly identify the invitation as a staff invitation
3. WHEN the staff member accepts the invitation THEN they SHALL be redirected to the staff attendance page
4. WHEN the invitation is invalid or expired THEN appropriate error messages SHALL be displayed

### Requirement 3

**User Story:** As a developer, I want the invitation acceptance logic to be unified, so that there is less code duplication and easier maintenance.

#### Acceptance Criteria

1. WHEN processing an invitation acceptance THEN the system SHALL use a single endpoint that handles both member and staff invitations
2. WHEN validating invitation details THEN the system SHALL automatically detect the invitation type
3. WHEN redirecting after acceptance THEN the system SHALL route staff users to the attendance page and member users to the member dashboard
4. WHEN handling errors THEN the system SHALL provide role-appropriate error messages

### Requirement 4

**User Story:** As a developer, I want to remove the old staff invitation flow completely, so that there is no confusion and the codebase is cleaner.

#### Acceptance Criteria

1. WHEN the old staff invitation route `/invitations/staff/accept/{token}` is accessed THEN it SHALL return a 404 or redirect to home
2. WHEN staff invitation URLs are generated THEN they SHALL only use the new unified format
3. WHEN the codebase is updated THEN all references to the old staff invitation flow SHALL be removed
4. WHEN the old staff invitation API endpoints exist THEN they SHALL be deprecated or removed