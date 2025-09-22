# Requirements Document

## Introduction

This feature implements a comprehensive gym registration and approval workflow based on platform plans. The system should handle first-time users (no plan) by registering gyms with pending approval and offering trial options with payment flexibility, while existing plan holders should have their registrations validated against plan limits before approval. This creates a professional onboarding flow that accommodates both trial users and paying customers.

## Requirements

### Requirement 1

**User Story:** As a gym platform creator with no platform plan, I want to register my gym and be guided through plan selection with trial options, so that I can evaluate the platform before committing to payment.

#### Acceptance Criteria

1. WHEN a user with no platform plan submits a gym registration THEN the system SHALL set the gym status to "pending approval"
2. WHEN a gym is registered with pending status THEN the system SHALL redirect the user to pending page
3. WHEN on the pending page THEN the system SHALL display available platform plans
4. WHEN selecting a plan THEN the system SHALL offer options to "Pay Now" or "Pay at End of Trial"
5. WHEN choosing "Pay at End of Trial" THEN the system SHALL activate the trial period and approve the gym as "ontrial"
6. WHEN choosing "Pay Now" THEN the system SHALL process payment and immediately approve the gym upon successful payment
7. WHEN either payment option is selected THEN the system SHALL ensure both users receive the same effective plan duration regardless of payment timing

### Requirement 2

**User Story:** As a gym platform creator with an existing platform plan, I want my gym registration to inherit my current plan status and be validated against plan limits, so that I can register additional gyms within my subscription allowance.

#### Acceptance Criteria

1. WHEN a user with a trial plan submits a gym registration THEN the system SHALL set the gym status to "trial" if within plan limits
2. WHEN a user with an active plan submits a gym registration THEN the system SHALL set the gym status to "active" if within plan limits
3. WHEN the user has reached their plan's gym limit THEN the system SHALL reject the registration with an upgrade prompt
4. WHEN plan limit is exceeded THEN the system SHALL display available upgrade options
5. WHEN checking plan limits THEN the system SHALL count all gyms with statuses (trial, active, pending) against the limit
6. WHEN a user registers multiple gyms THEN each gym SHALL inherit the current plan status at time of registration

### Requirement 3

**User Story:** As a gym platform creator on a trial period, I want clear visibility of my trial status and automatic status updates for all my gyms, so that I understand the impact of subscription changes on my gym access.

#### Acceptance Criteria

1. WHEN a user is on a trial THEN the system SHALL display trial remaining days prominently
2. WHEN trial is nearing expiration THEN the system SHALL send reminder notifications
3. WHEN trial expires without payment THEN the system SHALL change all user's gym statuses to "suspended" and prompt for payment
4. WHEN subscription expires THEN the system SHALL change all user's gym statuses to "expired" and restrict access
5. WHEN a trial user completes payment THEN the system SHALL convert all trial gyms to "active" status and maintain the original plan duration
6. WHEN subscription is renewed THEN the system SHALL reactivate all user's gyms to "active" status
7. WHEN converting from trial to paid THEN the system SHALL preserve the remaining plan duration so trial and immediate payment users have equivalent subscription periods

### Requirement 4

**User Story:** As a gym platform creator (admin role), I want to manage my platform subscriptions and monitor my gym registrations through the subscription interface, so that I can efficiently oversee my subscription system.

#### Acceptance Criteria

1. WHEN accessing the "/subscription" route THEN the system SHALL display comprehensive subscription management for the gym creator
2. WHEN viewing subscription management THEN the system SHALL show the user's current plan, trial status, and gym counts
3. WHEN a gym registration occurs THEN the system SHALL log the user's plan status and approval decision
4. WHEN viewing gym management dashboard THEN the system SHALL show registration status breakdown by plan type for the user's gyms
5. WHEN managing subscriptions THEN the system SHALL allow gym creators to view and upgrade their plan statuses
6. WHEN subscription changes are made THEN the system SHALL automatically update related gym statuses for that user

### Requirement 5

**User Story:** As a gym platform creator, I want the registration flow to handle edge cases and errors gracefully, so that I have a smooth experience regardless of system conditions.

#### Acceptance Criteria

1. WHEN plan service is unavailable THEN the system SHALL default to pending approval and notify administrators
2. WHEN payment processing fails THEN the system SHALL maintain pending status and allow retry
3. WHEN plan limits cannot be determined THEN the system SHALL allow registration with manual review flag
4. WHEN trial activation fails THEN the system SHALL maintain pending status and provide alternative options
5. WHEN validating user plans THEN the system SHALL enforce that gym creators can have at most one active plan at a time