# Requirements Document

## Introduction

This feature addresses a critical issue where users with active subscriptions are incorrectly receiving "pending approval" status when registering gyms, instead of getting immediate approval. The system should automatically approve gym registrations for users who have valid, active subscriptions, streamlining the onboarding process and improving user experience.

## Requirements

### Requirement 1

**User Story:** As a user with an active subscription, I want my gym registration to be automatically approved, so that I can immediately start using the platform without waiting for manual approval.

#### Acceptance Criteria

1. WHEN a user with an active subscription submits a gym registration THEN the system SHALL automatically set the gym status to "approved"
2. WHEN a user with an active subscription registers a gym THEN the system SHALL bypass the manual approval workflow
3. WHEN a gym is auto-approved due to active subscription THEN the system SHALL send appropriate confirmation notifications to the user
4. WHEN checking subscription status for gym approval THEN the system SHALL verify the subscription is both valid and currently active

### Requirement 2

**User Story:** As a user without an active subscription, I want my gym registration to follow the standard approval process, so that the platform maintains proper quality control for non-paying users.

#### Acceptance Criteria

1. WHEN a user without an active subscription submits a gym registration THEN the system SHALL set the gym status to "pending approval"
2. WHEN a user with an expired subscription registers a gym THEN the system SHALL require manual approval
3. WHEN a user with an invalid subscription registers a gym THEN the system SHALL require manual approval
4. WHEN a gym requires manual approval THEN the system SHALL notify administrators for review

### Requirement 3

**User Story:** As an administrator, I want to see clear indicators of why a gym was auto-approved or requires manual review, so that I can understand the approval workflow and audit decisions.

#### Acceptance Criteria

1. WHEN a gym is auto-approved due to subscription status THEN the system SHALL log the approval reason with subscription details
2. WHEN viewing gym registration details THEN the system SHALL display the approval method (auto vs manual)
3. WHEN a gym is auto-approved THEN the system SHALL record the subscription ID that triggered the approval
4. WHEN auditing gym approvals THEN the system SHALL provide filterable views by approval method

### Requirement 4

**User Story:** As a system administrator, I want the approval logic to handle edge cases gracefully, so that the system remains reliable under various subscription scenarios.

#### Acceptance Criteria

1. WHEN subscription status cannot be determined THEN the system SHALL default to requiring manual approval
2. WHEN a subscription expires during gym registration THEN the system SHALL require manual approval
3. WHEN there are multiple subscriptions for a user THEN the system SHALL approve if any subscription is active and valid
4. WHEN subscription service is unavailable THEN the system SHALL queue the registration for retry and notify administrators