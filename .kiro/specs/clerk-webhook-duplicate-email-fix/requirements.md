# Requirements Document

## Introduction

The Clerk webhook handler is experiencing database constraint violations when trying to create or update users. The issue occurs when a user is pre-created through a member invite (with email but no clerkId) and later signs up through Clerk authentication. The current upsert logic fails because it violates the unique email constraint in the database.

## Requirements

### Requirement 1

**User Story:** As a system administrator, I want the Clerk webhook to handle user creation/updates without database constraint violations, so that user authentication flows work seamlessly.

#### Acceptance Criteria

1. WHEN a Clerk webhook is received for a user that already exists by email THEN the system SHALL update the existing user record with the clerkId instead of creating a new record
2. WHEN a Clerk webhook is received for a user that doesn't exist THEN the system SHALL create a new user record normally
3. WHEN a user exists by clerkId but with a different email THEN the system SHALL update the email on the existing record
4. WHEN the webhook processing encounters any database constraint violation THEN the system SHALL log detailed error information and return appropriate error responses

### Requirement 2

**User Story:** As a gym admin who has sent member invites, I want invited users to be able to sign up through Clerk without errors, so that the onboarding process is smooth.

#### Acceptance Criteria

1. WHEN a user who was invited via email signs up through Clerk THEN their existing User record SHALL be updated with Clerk authentication details
2. WHEN updating an invited user's record THEN the system SHALL preserve any existing member profile and subscription data
3. WHEN linking a Clerk account to an invited user THEN the system SHALL maintain referential integrity with related records
4. WHEN the linking process completes THEN the system SHALL return success with appropriate metadata about the linking operation

### Requirement 3

**User Story:** As a developer debugging authentication issues, I want comprehensive logging of webhook processing, so that I can quickly identify and resolve problems.

#### Acceptance Criteria

1. WHEN webhook processing begins THEN the system SHALL log the event type and key user identifiers
2. WHEN database operations are performed THEN the system SHALL log the operation type and affected records
3. WHEN errors occur THEN the system SHALL log detailed error information including context and stack traces
4. WHEN webhook processing completes THEN the system SHALL log the final outcome and any important state changes