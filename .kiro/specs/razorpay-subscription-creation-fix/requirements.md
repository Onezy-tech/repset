# Requirements Document

## Introduction

This feature addresses critical issues in the platform subscription flow where payments are being processed prematurely during trial periods and gym registration flow is not following the correct business logic. The current implementation creates payment orders and processes payments immediately when users should be in trial periods, and doesn't properly handle multi-gym plans. This fix will establish the correct subscription lifecycle: trial period first, payment only after trial expires, and proper gym status management based on subscription capabilities.

## Requirements

### Requirement 1: Trial Period Initialization

**User Story:** As a user with platform role "admin" (gym creator), I want to start with a trial period without any payment, so that I can evaluate the platform before being charged.

#### Acceptance Criteria

1. WHEN a user subscribes to a platform plan THEN the system SHALL start a trial period immediately with `ACTIVE` subscription status and `ACTIVE` trial status
2. WHEN trial period starts THEN the system SHALL set `trialEndDate` based on plan's `trialDuration` and gym status to "on_trial"
3. WHEN trial period is active THEN the system SHALL allow payment processing to enable early conversion from trial to active
4. IF user already has an active subscription with multi-gym capability THEN new gyms SHALL inherit current subscription status without new trials

### Requirement 2: Payment Processing During Trial

**User Story:** As a user with platform role "admin" (gym creator), I want payment processing to only occur when my trial period expires, so that I'm not charged prematurely.

#### Acceptance Criteria

1. WHEN trial period is active THEN the system SHALL allow creation of Razorpay payment orders to enable early conversion
2. WHEN payment is successfully processed during trial period THEN the system SHALL create a Razorpay subscription but start date should be after the trial ends and update local status to active
3. WHEN trial period expires without payment THEN the system SHALL set gym status to "expired" and subscription status to "trial_expired"
4. WHEN payment fails during or after trial period THEN the system SHALL maintain trial status or set to "expired" based on trial expiry
5. IF user doesn't complete payment within grace period after trial expiry THEN the system SHALL suspend gym access

### Requirement 3: Multi-Gym Subscription Management

**User Story:** As a user with platform role "admin" who has a multi-gym subscription plan, I want to register additional gyms without going through trial or payment processes, so that I can quickly expand my gym network.

#### Acceptance Criteria

1. WHEN user has an active subscription with multi-gym capability THEN new gym registration SHALL inherit the current subscription status (trial gyms get "on_trial" status, active subscriptions get "active" status)
2. WHEN registering additional gyms under active multi-gym plan THEN gym status SHALL be set directly to "active"
3. WHEN multi-gym plan limit is reached THEN the system SHALL prevent new gym registrations and suggest plan upgrade
4. IF multi-gym subscription expires THEN all associated gyms SHALL be set to "expired" status

### Requirement 4: Trial Period Management

**User Story:** As a platform administrator, I want proper trial period management, so that users have a clear evaluation period before billing begins.

#### Acceptance Criteria

1. WHEN trial period is about to expire THEN the system SHALL notify users 3 days and 1 day before expiry
2. WHEN trial expires without payment method THEN the system SHALL prompt user to add payment details
3. WHEN trial expires with payment method THEN the system SHALL automatically attempt to charge and create subscription
4. IF automatic payment succeeds THEN gym status SHALL change from "on_trial" to "active"

### Requirement 5: Gym Status Management

**User Story:** As a user with platform role "admin" (gym creator), I want proper gym status management based on my subscription state, so that I have appropriate access to gym features.

#### Acceptance Criteria

1. WHEN subscription is in trial period THEN gym status SHALL be "on_trial" with full feature access
2. WHEN subscription becomes active after payment THEN gym status SHALL be "active" 
3. WHEN subscription expires or is cancelled THEN gym status SHALL be "expired" with limited access
4. IF subscription is suspended for non-payment THEN gym status SHALL be "suspended" with no access

### Requirement 6: Admin Subscription Status Propagation

**User Story:** As a user with platform role "admin" who has a platform subscription, I want all my gyms to reflect my subscription status, so that my gym network operates consistently based on my subscription state.

#### Acceptance Criteria

1. WHEN admin's subscription is in trial period THEN all gyms owned by that admin SHALL have "on_trial" status
2. WHEN admin's subscription becomes active THEN all gyms owned by that admin SHALL have "active" status
3. WHEN admin's subscription expires or is cancelled THEN all gyms owned by that admin SHALL have "expired" status
4. IF admin creates new gyms within plan limits THEN new gyms SHALL inherit the current subscription status

### Requirement 7: Error Handling and Logging

**User Story:** As a developer, I want proper error handling and logging throughout the subscription lifecycle, so that issues can be quickly identified and resolved.

#### Acceptance Criteria

1. WHEN trial period operations occur THEN the system SHALL log all status changes with timestamps and reasons
2. WHEN payment processing occurs during trial periods THEN the system SHALL log payment processing events for audit purposes
3. WHEN trial-to-active conversion occurs THEN the system SHALL log detailed conversion events during trial periods
4. IF any subscription operation fails THEN the system SHALL provide clear error messages and recovery options

### Requirement 8: Demo Payment Logic Removal

**User Story:** As a user with platform role "admin" (gym creator), I want to remove demo payment logic from platform subscriptions, so that all payments use real Razorpay integration.

#### Acceptance Criteria

1. WHEN platform subscription payments are processed THEN the system SHALL use real Razorpay order creation and payment verification
2. WHEN legacy `processPayment` method exists THEN the system SHALL remove it and replace with proper Razorpay flow
3. WHEN gym-level payments are processed THEN the system SHALL remain unchanged (only platform payments affected)
4. IF payment processing occurs THEN the system SHALL only modify `PlanScope.PLATFORM` flows, not `PlanScope.GYM` payments

### Requirement 9: Platform Admin Subscription Management Routes

**User Story:** As a user with platform role "admin" (gym creator/owner), I want access to subscription management routes under `/subscription`, so that I can manage my platform subscription effectively.

#### Acceptance Criteria

1. WHEN user with platform role "admin" accesses `/subscription` routes THEN the system SHALL provide subscription management interface
2. WHEN users without platform role "admin" attempt to access subscription routes THEN the system SHALL redirect or deny access appropriately
3. WHEN platform admin views subscription page THEN the system SHALL display current subscription status, trial information, and payment options
4. IF platform admin has multiple gyms THEN the system SHALL show how the subscription affects all owned gyms