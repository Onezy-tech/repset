# Design Document

## Overview

This design implements a comprehensive gym registration and approval workflow that integrates platform subscription management with gym creation. The system handles both first-time users (no plan) and existing plan holders, providing trial options and payment flexibility while enforcing plan limits and managing gym statuses based on subscription states.

The design builds upon the existing architecture including:
- Current gym creation flow (`createMinimalGym`, `createGym`)
- Platform subscription system with trial management
- Existing `/subscription` route for gym creators (admin role)
- Current gym status management (`PENDING_APPROVAL`, `ON_TRIAL`, `ACTIVE`, `SUSPENDED`, `EXPIRED`)

## Architecture

### High-Level Flow

```mermaid
graph TD
    A[Gym Creator Registers Gym] --> B{Has Platform Plan?}
    B -->|No| C[Set Status: PENDING_APPROVAL]
    B -->|Yes| D{Within Plan Limits?}
    D -->|No| E[Reject with Upgrade Prompt]
    D -->|Yes| F{Plan Type?}
    F -->|Trial| G[Set Status: ON_TRIAL]
    F -->|Active| H[Set Status: ACTIVE]
    C --> I[Redirect to Pending Page]
    I --> J[Show Plan Selection with Trial Options]
    J --> K{Payment Choice?}
    K -->|Pay Now| L[Process Payment → ACTIVE]
    K -->|Pay Later| M[Start Trial → ON_TRIAL]
    G --> N[Trial Management]
    M --> N
    N --> O{Trial Status?}
    O -->|Active| P[Continue Trial]
    O -->|Expiring| Q[Send Reminders]
    O -->|Expired| R[Suspend All Gyms]
```

### Component Integration

The design integrates with existing components:

1. **Gym Creation Service** - Enhanced to check platform subscriptions and set appropriate status
2. **Platform Subscription Service** - Extended to handle trial-first logic and gym status updates
3. **Subscription Dashboard** - Enhanced to show gym registration status and trial management
4. **Pending Page** - Updated to offer plan selection with payment options
5. **Status Management** - Automated status updates based on subscription changes

## Components and Interfaces

### 1. Enhanced Gym Creation Service

**Location**: `src/server/services/gym/createGym.ts`

**Enhancements**:
- Add platform subscription validation before gym creation
- Implement plan limit checking
- Set appropriate gym status based on user's current plan
- Handle trial vs active subscription logic

```typescript
interface GymCreationContext {
  hasActivePlan: boolean;
  planType: 'trial' | 'active' | null;
  gymCount: number;
  gymLimit: number;
  canCreateGym: boolean;
}

interface EnhancedGymCreationResult {
  gym: Gym;
  requiresPayment: boolean;
  redirectTo: '/subscription' | '/gym/pending' | `/gym/${gymId}`;
  message: string;
}
```

### 2. Platform Subscription Validation Service

**Location**: `src/server/services/platform/subscriptionValidationService.ts` (new)

**Purpose**: Centralized validation logic for gym creation permissions

```typescript
interface SubscriptionValidationService {
  validateGymCreation(userId: string): Promise<GymCreationPermission>;
  checkPlanLimits(adminProfileId: string): Promise<PlanLimitStatus>;
  updateGymStatusesOnSubscriptionChange(adminProfileId: string, newStatus: SubscriptionStatus): Promise<void>;
}

interface GymCreationPermission {
  canCreate: boolean;
  reason?: string;
  suggestedAction?: 'upgrade' | 'payment' | 'trial';
  currentGymCount: number;
  gymLimit: number;
}
```

### 3. Enhanced Pending Page Component

**Location**: `src/components/admin/pending/gym-pending-client.tsx`

**Enhancements**:
- Display available platform plans with trial options
- Show "Pay Now" vs "Pay at End of Trial" options
- Handle plan selection and payment initiation
- Ensure equivalent plan durations regardless of payment timing

### 4. Trial Management Service Extensions

**Location**: `src/server/services/platform/trialManagementService.ts`

**Enhancements**:
- Handle gym status updates during trial lifecycle
- Manage trial expiration notifications
- Convert trial gyms to active on payment
- Suspend gyms on trial expiration

### 5. Subscription Status Synchronization Service

**Location**: `src/server/services/platform/subscriptionSyncService.ts` (new)

**Purpose**: Keep gym statuses in sync with subscription changes

```typescript
interface SubscriptionSyncService {
  syncGymStatuses(adminProfileId: string): Promise<void>;
  handleTrialExpiration(subscriptionId: string): Promise<void>;
  handleSubscriptionRenewal(subscriptionId: string): Promise<void>;
  handleSubscriptionCancellation(subscriptionId: string): Promise<void>;
}
```

## Data Models

### Enhanced Gym Status Flow

```mermaid
stateDiagram-v2
    [*] --> PENDING_APPROVAL : No Plan
    [*] --> ON_TRIAL : Has Trial Plan
    [*] --> ACTIVE : Has Active Plan
    
    PENDING_APPROVAL --> ON_TRIAL : Choose Trial
    PENDING_APPROVAL --> ACTIVE : Pay Now
    
    ON_TRIAL --> ACTIVE : Complete Payment
    ON_TRIAL --> SUSPENDED : Trial Expires
    
    ACTIVE --> SUSPENDED : Subscription Expires
    ACTIVE --> EXPIRED : Subscription Cancelled
    
    SUSPENDED --> ACTIVE : Renew Subscription
    EXPIRED --> ACTIVE : Reactivate Subscription
```

### Database Schema Considerations

No new tables required. The design leverages existing schema:

- `Gym.status` - Enhanced usage of existing enum values
- `PlatformSubscription.trialStatus` - Existing trial management
- `PlatformSubscription.status` - Existing subscription states
- `AdminProfile` - Links users to their platform subscriptions

### Key Data Relationships

```mermaid
erDiagram
    User ||--|| AdminProfile : has
    AdminProfile ||--o| PlatformSubscription : has
    PlatformSubscription ||--|| PlatformPlan : references
    AdminProfile ||--o{ Gym : creates
    Gym {
        enum status "PENDING_APPROVAL, ON_TRIAL, ACTIVE, SUSPENDED, EXPIRED"
    }
    PlatformSubscription {
        enum status "ACTIVE, INACTIVE, CANCELLED, EXPIRED"
        enum trialStatus "ACTIVE, EXPIRING_SOON, EXPIRED, CONVERTED"
    }
```

## Error Handling

### Validation Errors

1. **Plan Limit Exceeded**
   - Response: Clear error message with upgrade options
   - Action: Redirect to subscription upgrade flow

2. **Payment Processing Failures**
   - Response: Maintain pending status, allow retry
   - Action: Show payment retry options

3. **Service Unavailability**
   - Response: Default to pending approval with admin notification
   - Action: Manual review process

### Edge Cases

1. **Concurrent Gym Creation**
   - Use database transactions to prevent race conditions
   - Implement optimistic locking for plan limit checks

2. **Subscription Changes During Registration**
   - Re-validate subscription status before finalizing gym creation
   - Handle mid-process subscription updates gracefully

3. **Trial Expiration During Registration**
   - Check trial status at each step
   - Provide clear messaging about trial state changes

## Testing Strategy

### Unit Tests

1. **Subscription Validation Service**
   - Test plan limit calculations
   - Test various subscription states
   - Test edge cases (expired trials, cancelled subscriptions)

2. **Gym Creation Service**
   - Test status assignment logic
   - Test plan validation integration
   - Test error handling scenarios

3. **Trial Management Service**
   - Test trial conversion logic
   - Test status synchronization
   - Test notification triggers

### Integration Tests

1. **End-to-End Registration Flow**
   - Test complete flow from registration to approval
   - Test both payment options (immediate vs trial)
   - Test plan limit enforcement

2. **Subscription Lifecycle Integration**
   - Test gym status updates on subscription changes
   - Test trial expiration handling
   - Test subscription renewal effects

3. **Payment Integration**
   - Test Razorpay integration with trial logic
   - Test payment verification and status updates
   - Test payment failure handling

### Performance Tests

1. **Concurrent Registration Load**
   - Test multiple simultaneous gym registrations
   - Verify plan limit enforcement under load
   - Test database transaction performance

2. **Subscription Query Performance**
   - Test cached subscription lookups
   - Verify Redis fallback behavior
   - Test subscription validation performance

## Implementation Considerations

### Backward Compatibility

- Existing gyms maintain their current status
- Existing subscription flows continue to work
- New logic only applies to new gym registrations

### Caching Strategy

- Cache subscription validation results (5-minute TTL)
- Cache plan limit calculations
- Invalidate cache on subscription changes

### Monitoring and Observability

- Log all gym creation attempts with subscription context
- Track trial conversion rates
- Monitor plan limit enforcement effectiveness
- Alert on payment processing failures

### Security Considerations

- Validate user permissions at each step
- Prevent subscription manipulation
- Secure payment processing integration
- Audit all subscription and gym status changes

This design provides a comprehensive solution that enhances the existing gym registration flow with intelligent subscription management while maintaining system reliability and user experience.