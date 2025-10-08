# Requirements Document

## Introduction

This feature addresses a critical data loss issue in the invitation acceptance process. Currently, when admins send invitations to members and staff, they include phone numbers in the invitation data. However, during the invitation acceptance process, phone numbers are being lost (set to null) in the database in multiple scenarios:

1. **Staff Invitations**: Phone numbers are lost in both traditional and pre-populated invitation flows
2. **Member Invitations**: Phone numbers are lost in pre-populated invitation flows (traditional flow works correctly)

This causes admins to lose important contact information they had previously saved. The goal is to ensure that phone numbers provided during invitation creation are properly preserved and transferred to the user record when invitations are accepted, maintaining data consistency across all invitation types and flows.

## Requirements

### Requirement 1

**User Story:** As a gym administrator, I want phone numbers I provide during invitation creation to be preserved when invitations are accepted, so that I don't lose important contact information regardless of invitation type or flow.

#### Acceptance Criteria

1. WHEN any invitation (member or staff) is accepted THEN the phone number from the invitation SHALL be transferred to the user record
2. WHEN an invitation contains a phone number THEN the user's phone field SHALL be updated with that phone number during acceptance
3. WHEN a staff invitation is accepted through any flow THEN the phone number SHALL be preserved
4. WHEN a member invitation is accepted through any flow THEN the phone number SHALL be preserved

### Requirement 2

**User Story:** As a gym administrator, I want phone number preservation to work consistently across all invitation types and flows, so that the system behavior is predictable and reliable.

#### Acceptance Criteria

1. WHEN any invitation type is accepted THEN phone number preservation SHALL follow the same logic pattern
2. WHEN comparing member and staff invitation acceptance THEN both SHALL preserve phone numbers in the same manner
3. WHEN comparing traditional and pre-populated flows THEN both SHALL preserve phone numbers consistently
4. WHEN phone numbers are provided in invitations THEN they SHALL never be lost during the acceptance process

### Requirement 3

**User Story:** As a member or staff accepting an invitation, I want my phone number to be properly set in my profile, so that the gym can contact me and my profile is complete.

#### Acceptance Criteria

1. WHEN I accept any invitation THEN my phone number from the invitation SHALL appear in my user profile
2. WHEN I access my profile after accepting an invitation THEN the phone number SHALL be visible and accurate
3. WHEN the invitation contained a phone number THEN it SHALL be accessible for gym communications and notifications
4. WHEN the invitation phone number is provided THEN it SHALL be set in my profile regardless of existing phone data

### Requirement 4

**User Story:** As a developer maintaining the invitation system, I want phone number preservation logic to be consistent and well-documented, so that future changes don't introduce similar data loss issues.

#### Acceptance Criteria

1. WHEN reviewing invitation acceptance code THEN phone number preservation SHALL be clearly implemented in both flows
2. WHEN adding new invitation types THEN phone number preservation SHALL be included by default
3. WHEN phone number preservation fails THEN appropriate error handling SHALL be in place
4. WHEN testing invitation acceptance THEN phone number preservation SHALL be verified in automated tests