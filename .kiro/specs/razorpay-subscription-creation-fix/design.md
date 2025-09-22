# Design Document

## Overview

This design addresses critical issues in the platform subscription flow where payments are being processed prematurely during trial periods and gym registration flow is not following the correct business logic. The current implementation creates payment orders and processes payments immediately when users should be in trial periods, and doesn't properly handle multi-gym plans.

The solution establishes the correct subscription lifecycle: trial period first, payment only after trial expires or early conversion, and proper gym status management based on subscription capabilities. This design focuses specifically on platform-level subscriptions for users with platform role "admin" (gym creators/owners).

## Architecture

### Current System Analysis

The existing system has these key components:
- **PlatformSubscription**: Manages admin subscriptions with trial support
- **TrialManagementService**: Handles trial lifecycle and notifications  
- **GymStatusManagementService**: Updates gym statuses based on subscription changes
- **SubscriptionService**: Handles payment processing and Razorpay integration
- **Payment**: Records payment transactions with provider integration

### Proposed Architecture Changes

```mermaid
graph TB
    A[Admin Registration] --> B{Has Active Subscription?}
    B -->|No| C[Start Trial Period]
    B -->|Yes Multi-Gym| D[Inherit Subscription Status]
    
    C --> E[Set Gym Status: ON_TRIAL]
    C --> F[Set Trial End Date]
    
    G[Trial Period Active] --> H{Payment Initiated?}
    H -->|Yes| I[Create Razorpay Order]
    H -->|No| J[Continue Trial]
    
    I --> K[Process Payment]
    K --> L{Payment Success?}
    L -->|Yes| M[Create Razorpay Subscription]
    L -->|No| N[Maintain Trial Status]
    
    M --> O[Set Subscription: ACTIVE]
    M --> P[Set Gym Status: ACTIVE]
    M --> Q[Set Trial: CONVERTED]
    
    R[Trial Expires] --> S{Payment Method Available?}
    S -->|Yes| T[Auto-charge Attempt]
    S -->|No| U[Set Status: EXPIRED]
    
    T --> V{Auto-charge Success?}
    V -->|Yes| O
    V -->|No| U
    
    U --> W[Set Gym Status: EXPIRED]
```

## Components and Interfaces

### 1. Enhanced Trial Management Service

**Purpose**: Manage trial periods with proper payment timing

**Key Methods**:
```typescript
interface EnhancedTrialManagementService {
  // Create trial subscription (no immediate payment)
  createTrialSubscription(input: CreateTrialSubscriptionInput): Promise<TrialSubscriptionResult>
  
  // Allow early conversion during trial
  enableEarlyConversion(subscriptionId: string): Promise<PaymentOrderResult>
  
  // Handle trial expiry with payment attempt
  handleTrialExpiry(subscriptionId: string): Promise<ExpiryResult>
  
  // Check multi-gym eligibility
  checkMultiGymEligibility(adminProfileId: string): Promise<MultiGymEligibilityResult>
}
```

### 2. Modified Subscription Service

**Purpose**: Remove demo payment logic and ensure proper Razorpay integration

**Key Changes**:
- Remove `processPayment` method for platform subscriptions
- Ensure all platform payments use real Razorpay order creation
- Maintain gym-level payment methods unchanged
- Add proper trial-aware payment processing

**Updated Methods**:
```typescript
interface ModifiedSubscriptionService {
  // Create payment order during trial (for early conversion)
  createTrialPaymentOrder(subscriptionId: string): Promise<RazorpayOrderResult>
  
  // Verify payment and handle trial conversion
  verifyTrialPayment(input: TrialPaymentVerificationInput): Promise<VerificationResult>
  
  // Handle post-trial payment processing
  processPostTrialPayment(subscriptionId: string): Promise<PaymentResult>
}
```

### 3. Multi-Gym Management Service

**Purpose**: Handle gym registration for users with existing subscriptions

**Key Methods**:
```typescript
interface MultiGymManagementService {
  // Check if user can register additional gyms
  checkGymRegistrationEligibility(adminProfileId: string): Promise<EligibilityResult>
  
  // Register gym under existing subscription
  registerGymUnderSubscription(input: GymRegistrationInput): Promise<GymRegistrationResult>
  
  // Update all gyms when subscription status changes
  propagateStatusToAllGyms(adminProfileId: string, newStatus: GymStatus): Promise<PropagationResult>
}
```

### 4. Enhanced Gym Status Management Service

**Purpose**: Extend existing service with trial-specific status handling

**Additional Methods**:
```typescript
interface EnhancedGymStatusManagementService extends GymStatusManagementService {
  // Handle trial-specific status transitions
  handleTrialStatusChange(subscriptionId: string, trialStatus: TrialStatus): Promise<StatusUpdateResult>
  
  // Sync status for multi-gym scenarios
  syncMultiGymStatus(adminProfileId: string): Promise<SyncResult>
}
```

## Data Models

### Enhanced PlatformSubscription Model

The existing model already supports the required fields. Key fields for this implementation:

```typescript
model PlatformSubscription {
  // Existing fields remain unchanged
  id: string
  planId: string
  adminProfileId: string
  startDate: DateTime
  trialEndDate: DateTime?
  currentPeriodEnd: DateTime?
  status: SubscriptionStatus
  trialStatus: TrialStatus
  razorpaySubscriptionId: string?
  
  // Relationships remain unchanged
  plan: PlatformPlan
  adminProfile: AdminProfile
  payments: Payment[]
}
```

### Enhanced Payment Model

The existing Payment model supports the required functionality:

```typescript
model Payment {
  // Existing fields support both platform and gym payments
  planScope: PlanScope // PLATFORM | GYM
  platformSubscriptionId: string?
  gymSubscriptionId: string?
  
  // Razorpay integration fields
  providerOrderId: string
  providerPaymentId: string?
  providerSignature: string?
  
  // Status tracking
  status: PaymentStatus
}
```

### Gym Model Status Enhancement

The existing Gym model already supports the required status values:

```typescript
enum GymStatus {
  PENDING_APPROVAL
  ON_TRIAL      // Used during trial period
  ACTIVE        // Used for active subscriptions
  SUSPENDED     // Used for payment issues
  EXPIRED       // Used when subscription expires
  CLOSED
}
```

## Error Handling

### 1. Trial Period Error Handling

**Scenarios**:
- Trial creation when user already has active subscription
- Payment processing during invalid trial states
- Trial expiry with payment method failures

**Implementation**:
```typescript
class TrialError extends Error {
  constructor(
    public code: 'TRIAL_EXISTS' | 'TRIAL_EXPIRED' | 'TRIAL_INVALID',
    public message: string,
    public recoveryAction?: string
  ) {
    super(message)
  }
}
```

### 2. Payment Processing Error Handling

**Scenarios**:
- Razorpay service unavailability
- Payment verification failures
- Subscription activation failures

**Implementation**:
```typescript
class PaymentProcessingError extends Error {
  constructor(
    public code: 'RAZORPAY_ERROR' | 'VERIFICATION_FAILED' | 'ACTIVATION_FAILED',
    public message: string,
    public razorpayError?: any,
    public retryable: boolean = false
  ) {
    super(message)
  }
}
```

### 3. Multi-Gym Error Handling

**Scenarios**:
- Gym limit exceeded
- Invalid subscription for multi-gym
- Status propagation failures

**Implementation**:
```typescript
class MultiGymError extends Error {
  constructor(
    public code: 'LIMIT_EXCEEDED' | 'INVALID_SUBSCRIPTION' | 'PROPAGATION_FAILED',
    public message: string,
    public currentCount?: number,
    public limit?: number
  ) {
    super(message)
  }
}
```

## Testing Strategy

### 1. Unit Tests

**Trial Management Service Tests**:
- Trial creation with proper status setting
- Early conversion payment processing
- Trial expiry handling with and without payment methods
- Multi-gym eligibility checking

**Subscription Service Tests**:
- Razorpay order creation during trial periods
- Payment verification and subscription activation
- Demo payment logic removal verification
- Platform vs gym payment scope handling

**Gym Status Management Tests**:
- Status propagation to multiple gyms
- Trial status to gym status mapping
- Subscription status change handling

### 2. Integration Tests

**End-to-End Trial Flow**:
- Complete trial subscription creation
- Payment processing during trial
- Trial expiry and status updates
- Multi-gym registration scenarios

**Payment Integration Tests**:
- Real Razorpay order creation (sandbox)
- Payment verification workflows
- Error handling with Razorpay failures
- Subscription activation after payment

**Multi-Gym Scenarios**:
- Gym registration with existing subscriptions
- Status propagation across multiple gyms
- Plan limit enforcement

### 3. Error Scenario Tests

**Trial Error Handling**:
- Duplicate trial creation attempts
- Invalid trial state transitions
- Payment failures during trial

**Payment Error Handling**:
- Razorpay service failures
- Invalid payment signatures
- Network timeout scenarios

**Multi-Gym Error Handling**:
- Gym limit exceeded scenarios
- Invalid subscription states
- Partial status update failures

### 4. Performance Tests

**Bulk Operations**:
- Multiple gym status updates
- Trial expiry batch processing
- Payment processing under load

**Database Performance**:
- Subscription queries with complex joins
- Payment history retrieval
- Status update transaction performance

## Implementation Notes

### 1. Backward Compatibility

- Existing gym-level subscriptions remain unchanged
- Current payment processing for gym plans unaffected
- Existing subscription data preserved during migration

### 2. Razorpay Integration

- All platform subscription payments use real Razorpay APIs
- Sandbox mode for development and testing
- Proper webhook handling for subscription events
- Error handling for Razorpay service failures

### 3. Trial Period Management

- Trial periods start immediately upon subscription creation
- Payment orders can be created during trial for early conversion
- Automatic trial expiry handling with configurable grace periods
- Email notifications for trial expiry warnings

### 4. Multi-Gym Support

- Subscription status inheritance for additional gyms
- Plan limit enforcement before gym creation
- Bulk status updates for all gyms under a subscription
- Proper audit logging for multi-gym operations

### 5. Logging and Monitoring

- Comprehensive audit logging for all subscription operations
- Payment processing event tracking
- Trial lifecycle monitoring
- Error tracking and alerting for critical failures

### 6. Security Considerations

- Payment signature verification for all Razorpay transactions
- Secure handling of subscription IDs and payment tokens
- Rate limiting for payment-related endpoints
- Audit logging for all subscription modifications