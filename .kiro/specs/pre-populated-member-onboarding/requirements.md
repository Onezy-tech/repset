# Requirements Document

## Introduction

This feature enhances the current member invitation system by pre-creating all necessary user data when an admin sends a member invite. Instead of just creating an invite record, the system will create a complete user profile, member profile, gym subscription, and payment records upfront, leaving only the Clerk authentication ID as temporary until the user accepts the invite and completes their authentication setup.

## Requirements

### Requirement 1

**User Story:** As a gym admin, I want to create a complete member setup when sending an invite, so that the member's subscription and payment status are immediately established without waiting for them to accept the invite.

#### Acceptance Criteria

1. WHEN an admin creates a member invite THEN the system SHALL create a User record with a temporary Clerk ID
2. WHEN a User record is created for an invite THEN the system SHALL create an associated MemberProfile with all provided details
3. WHEN a MemberProfile is created THEN the system SHALL create an ACTIVE GymSubscription record linked to the selected plan
4. WHEN a GymSubscription is created THEN the system SHALL create a Payment record reflecting the payment made by the admin
5. WHEN all records are created THEN the system SHALL send the invitation email to the member

### Requirement 2

**User Story:** As a gym admin, I want to provide comprehensive member information during invite creation, so that the member's profile is complete from day one.

#### Acceptance Criteria

1. WHEN creating a member invite THEN the admin SHALL be able to provide member's personal details (name, phone, email)
2. WHEN creating a member invite THEN the admin SHALL be able to select a gym plan for the member
3. WHEN creating a member invite THEN the admin SHALL be able to provide payment information (amount, payment method, transaction details)
4. WHEN creating a member invite THEN the admin SHALL be able to set the subscription start date
5. IF payment details are provided THEN the system SHALL create a Payment record with CAPTURED status

### Requirement 3

**User Story:** As an invited member, I want to accept my invite and link it to my authentication account, so that I can access my pre-configured gym membership immediately.

#### Acceptance Criteria

1. WHEN a member clicks the invite acceptance link THEN the system SHALL authenticate them through Clerk
2. WHEN authentication is successful THEN the system SHALL update the temporary User record with the real Clerk ID
3. WHEN the User record is updated THEN the system SHALL grant the member access to the gym with their existing active subscription
4. WHEN the invite is accepted THEN the system SHALL update the invite status to ACCEPTED

### Requirement 4

**User Story:** As a gym admin, I want to track the status of pre-populated member invites, so that I can follow up on pending invitations and manage member onboarding.

#### Acceptance Criteria

1. WHEN viewing member invites THEN the admin SHALL see the invite status (PENDING, ACCEPTED, EXPIRED)
2. WHEN viewing member invites THEN the admin SHALL see associated subscription and payment information
3. WHEN a member invite expires THEN the system SHALL mark associated records as inactive
4. IF an invite has been pending for more than 7 days THEN the system SHALL send a reminder email

### Requirement 5

**User Story:** As a system administrator, I want to ensure data consistency during the pre-population process, so that incomplete or corrupted member records are prevented.

#### Acceptance Criteria

1. WHEN creating pre-populated member records THEN the system SHALL use database transactions to ensure atomicity
2. IF any step in the pre-population process fails THEN the system SHALL rollback all created records
3. WHEN creating a temporary User record THEN the system SHALL generate a unique temporary Clerk ID that won't conflict with real Clerk IDs
4. WHEN updating a User record with real Clerk ID THEN the system SHALL validate that the Clerk ID is not already in use
5. WHEN creating payment records THEN the system SHALL validate that all required payment information is provided

### Requirement 6

**User Story:** As a gym admin, I want to handle edge cases in the pre-population flow, so that the system remains robust and user-friendly.

#### Acceptance Criteria

1. IF a user with the invite email already exists THEN the system SHALL prevent creating duplicate records and show an appropriate error
2. IF a member invite already exists for the same email and gym THEN the system SHALL prevent creating a duplicate invite
3. WHEN a member tries to accept an expired invite THEN the system SHALL show an appropriate error message
4. IF the selected gym plan is no longer available THEN the system SHALL prevent creating the subscription and show an error
5. WHEN payment information is invalid or incomplete THEN the system SHALL prevent creating the payment record and show validation errors