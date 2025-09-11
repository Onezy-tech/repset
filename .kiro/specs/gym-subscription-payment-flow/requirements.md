# Requirements Document

## Introduction

This feature will implement a manual gym subscription and payment management system for gym admins. The system will provide comprehensive tools for admins to manually manage member subscriptions, record payments, and track financial records. It builds upon existing subscription plan management and member invite systems, focusing on admin-controlled subscription lifecycle management with future scalability for automated payment processing.

## Requirements

### Requirement 1: Admin Subscription Management Interface

**User Story:** As a gym admin, I want to manually manage member subscriptions through a comprehensive interface, so that I can control subscription lifecycle, handle payments, and maintain accurate records for current manual operations.

#### Acceptance Criteria

1. WHEN an admin views the members page THEN the system SHALL provide subscription management actions for each member
2. WHEN an admin creates a new subscription THEN the system SHALL allow selection of existing plans with manual payment recording
3. WHEN an admin updates subscription status THEN the system SHALL provide options for active, suspended, expired, and cancelled states
4. IF a member has multiple subscriptions THEN the system SHALL display subscription history and current active subscription
5. WHEN admin modifies subscription dates THEN the system SHALL validate date ranges and update billing cycles accordingly

### Requirement 2: Manual Payment Recording System

**User Story:** As a gym admin, I want to manually record payments with comprehensive details and payment types, so that I can handle cash payments, bank transfers, and other payment methods while maintaining accurate financial records.

#### Acceptance Criteria

1. WHEN an admin records a manual payment THEN the system SHALL create a payment record with payment type, amount, discount, and admin attribution
2. WHEN manual payment is recorded THEN the system SHALL automatically update subscription status and extend subscription period
3. WHEN admin applies discount THEN the system SHALL calculate final amount and record discount details with reason
4. WHEN admin selects payment type THEN the system SHALL support cash, bank transfer, UPI, card, and other payment methods
5. WHEN payment is recorded THEN the system SHALL generate a payment receipt with all transaction details

### Requirement 3: Subscription Status Automation

**User Story:** As a gym admin, I want the system to automatically manage subscription statuses based on payment records and dates, so that member access is properly controlled without manual intervention.

#### Acceptance Criteria

1. WHEN a payment is recorded THEN the system SHALL automatically activate subscription and calculate new expiry date
2. WHEN subscription expires THEN the system SHALL automatically update status to expired and restrict member access
3. WHEN subscription is manually suspended THEN the system SHALL preserve subscription data while restricting access
4. WHEN subscription is reactivated THEN the system SHALL restore member access and update status accordingly
5. WHEN viewing member list THEN the system SHALL display real-time subscription status with visual indicators

### Requirement 4: Payment History and Financial Tracking

**User Story:** As a gym admin, I want to view comprehensive payment history and financial records for each member and the gym overall, so that I can track revenue, resolve disputes, and maintain accurate financial records.

#### Acceptance Criteria

1. WHEN viewing member payment history THEN the system SHALL display all transactions with date, amount, payment type, discount, and status
2. WHEN generating financial reports THEN the system SHALL aggregate payment data by date ranges, payment types, and subscription plans
3. WHEN viewing gym revenue dashboard THEN the system SHALL show monthly revenue, payment breakdowns, and subscription metrics
4. WHEN exporting payment data THEN the system SHALL generate reports suitable for accounting and tax purposes
5. WHEN searching payment records THEN the system SHALL support filtering by member, date range, payment type, and amount

### Requirement 5: Future Payment Gateway Integration Preparation

**User Story:** As a system administrator, I want the database schema and system architecture to support future automated payment gateway integration, so that the system can scale from manual to automated payment processing without major restructuring.

#### Acceptance Criteria

1. WHEN designing payment records THEN the system SHALL include fields for payment gateway integration (provider IDs, transaction references)
2. WHEN storing payment data THEN the system SHALL support both manual and automated payment sources with proper flagging
3. WHEN building payment workflows THEN the system SHALL design interfaces that can accommodate future automation
4. WHEN creating subscription logic THEN the system SHALL support both manual and automated renewal processes
5. WHEN implementing payment status tracking THEN the system SHALL handle various payment states required by payment gateways

### Requirement 6: Member Subscription Viewing

**User Story:** As a gym member, I want to view my current subscription details and available plans, so that I can understand my membership status and see what other options are available.

#### Acceptance Criteria

1. WHEN member accesses their subscription page THEN the system SHALL display current subscription plan, status, and expiry date
2. WHEN member views available plans THEN the system SHALL show all gym plans with pricing, benefits, and duration
3. WHEN member views payment history THEN the system SHALL display their payment records with dates, amounts, and status
4. WHEN subscription is near expiry THEN the system SHALL display renewal reminders and contact information
5. WHEN member has no active subscription THEN the system SHALL show available plans and contact information for enrollment

### Requirement 7: Integration with Existing Member Management

**User Story:** As a gym admin, I want the subscription system to integrate seamlessly with existing member management features, so that subscription data is properly coordinated with member profiles and gym operations.

#### Acceptance Criteria

1. WHEN viewing member directory THEN the system SHALL display subscription status alongside member information
2. WHEN member subscription changes THEN the system SHALL update member access status and dashboard statistics
3. WHEN generating member reports THEN the system SHALL include subscription and payment data in member analytics
4. WHEN using member invite system THEN the system SHALL create subscription and payment records as configured
5. WHEN member subscription expires THEN the system SHALL update member status indicators throughout the system