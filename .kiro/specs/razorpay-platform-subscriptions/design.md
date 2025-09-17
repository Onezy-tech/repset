# Design Document: Razorpay Platform Subscriptions

## Overview

This design document outlines the integration of Razorpay payment gateway for platform-level subscriptions in the Repset gym management platform. The integration will replace the current dummy payment system with a production-ready Razorpay implementation, including automatic gym status management based on subscription states and trial period functionality.

### Key Design Principles

- **Separation of Concerns**: Platform subscriptions are distinct from gym-specific subscriptions
- **Automatic Status Management**: Gym status changes automatically based on subscription lifecycle
- **Trial-First Approach**: New subscriptions start with trial periods before billing
- **Webhook-Driven Updates**: Real-time status updates via Razorpay webhooks
- **Backward Compatibility**: Existing subscription data structure remains intact

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[Subscription UI] --> B[Payment Forms]
        B --> C[Status Dashboard]
    end
    
    subgraph "API Layer"
        D[tRPC Routers] --> E[Subscription Service]
        E --> F[Payment Service]
        F --> G[Razorpay Service]
        G --> H[Webhook Handler]
    end
    
    subgraph "Data Layer"
        I[PostgreSQL] --> J[PlatformSubscription]
        J --> K[Payment Records]
        K --> L[Gym Status Updates]
    end
    
    subgraph "External Services"
        M[Razorpay API] --> N[Webhook Events]
        N --> O[Email Notifications]
    end
    
    A --> D
    H --> E
    G --> M
    H --> O
```

### Data Flow

1. **Subscription Creation**: User selects plan → Trial period starts → Gym status set to "on_trial"
2. **Trial Management**: System tracks trial expiry → Notifies user → Attempts payment
3. **Payment Processing**: Razorpay handles payment → Webhook confirms → Status updated
4. **Status Management**: Subscription changes → Gym status automatically updated

## Components and Interfaces

### 1. Razorpay Integration Service

**Purpose**: Core service for interacting with Razorpay APIs

```typescript
interface RazorpayService {
  // Plan Management
  createPlan(planData: PlatformPlan): Promise<RazorpayPlan>
  updatePlan(planId: string, updates: Partial<PlatformPlan>): Promise<RazorpayPlan>
  
  // Subscription Management
  createSubscription(subscriptionData: SubscriptionCreateInput): Promise<RazorpaySubscription>
  cancelSubscription(subscriptionId: string): Promise<void>
  
  // Payment Processing
  createOrder(orderData: OrderCreateInput): Promise<RazorpayOrder>
  verifyPayment(paymentData: PaymentVerificationInput): Promise<boolean>
  
  // Webhook Verification
  verifyWebhookSignature(payload: string, signature: string): boolean
}
```

### 2. Enhanced Subscription Service

**Purpose**: Business logic for platform subscriptions with trial management

```typescript
interface SubscriptionService {
  // Trial Management
  startTrialSubscription(adminId: string, planId: string): Promise<PlatformSubscription>
  checkTrialExpiry(): Promise<void>
  notifyTrialExpiry(subscriptionId: string, daysRemaining: number): Promise<void>
  
  // Subscription Lifecycle
  activateSubscription(subscriptionId: string): Promise<PlatformSubscription>
  cancelSubscription(subscriptionId: string, reason?: string): Promise<void>
  upgradeSubscription(subscriptionId: string, newPlanId: string): Promise<PlatformSubscription>
  
  // Status Management
  updateGymStatus(adminId: string, status: GymStatus): Promise<void>
  syncSubscriptionStatus(subscriptionId: string): Promise<void>
}
```

### 3. Webhook Handler Service

**Purpose**: Process Razorpay webhook events for real-time updates

```typescript
interface WebhookHandler {
  handleSubscriptionActivated(event: RazorpayWebhookEvent): Promise<void>
  handleSubscriptionCancelled(event: RazorpayWebhookEvent): Promise<void>
  handlePaymentFailed(event: RazorpayWebhookEvent): Promise<void>
  handlePaymentSuccess(event: RazorpayWebhookEvent): Promise<void>
  
  // Audit and Logging
  logWebhookEvent(event: RazorpayWebhookEvent, result: ProcessingResult): Promise<void>
}
```

### 4. Enhanced tRPC Routers

**Purpose**: API endpoints for subscription management

```typescript
interface SubscriptionRouter {
  // Trial Management
  startTrial: (planId: string) => Promise<ApiResponse<PlatformSubscription>>
  checkTrialStatus: () => Promise<ApiResponse<TrialStatus>>
  
  // Payment Processing
  createPaymentOrder: (subscriptionId: string) => Promise<ApiResponse<RazorpayOrder>>
  verifyPayment: (paymentData: PaymentVerificationInput) => Promise<ApiResponse<Payment>>
  
  // Subscription Management
  upgradeSubscription: (newPlanId: string) => Promise<ApiResponse<PlatformSubscription>>
  cancelSubscription: (reason?: string) => Promise<ApiResponse<void>>
  
  // Dashboard Data
  getSubscriptionDetails: () => Promise<ApiResponse<SubscriptionDetails>>
  getBillingHistory: () => Promise<ApiResponse<Payment[]>>
}
```

## Data Models

### Enhanced Platform Plan Model

```typescript
interface PlatformPlan {
  id: string
  name: string
  description?: string
  price: Decimal
  duration: number // days
  trialDuration: number // trial period in days
  gymLimit: number
  features: string[]
  razorpayPlanId?: string // Razorpay plan ID
  status: PlatformPlanStatus
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Enhanced Platform Subscription Model

```typescript
interface PlatformSubscription {
  id: string
  planId: string
  adminProfileId: string
  razorpaySubscriptionId?: string
  startDate: DateTime
  trialEndDate?: DateTime // when trial expires
  currentPeriodEnd?: DateTime
  nextBillingAt?: DateTime
  status: SubscriptionStatus
  trialStatus: TrialStatus // NEW
  lastStatusChange: DateTime // NEW
  autoRenewal: boolean // NEW
  createdAt: DateTime
  updatedAt: DateTime
}
```

### New Enums

```typescript
enum TrialStatus {
  ACTIVE = "ACTIVE"           // Trial is active
  EXPIRING_SOON = "EXPIRING_SOON"  // Trial expires in 3 days
  EXPIRED = "EXPIRED"         // Trial has expired
  CONVERTED = "CONVERTED"     // Trial converted to paid subscription
}

enum GymStatus {
  PENDING_APPROVAL = "PENDING_APPROVAL"  // Existing
  ON_TRIAL = "ON_TRIAL"       // NEW - Gym is in trial period
  ACTIVE = "ACTIVE"           // Existing
  SUSPENDED = "SUSPENDED"     // Existing  
  EXPIRED = "EXPIRED"         // NEW - Subscription expired
  CLOSED = "CLOSED"           // Existing
}
```

## Error Handling

### Payment Processing Errors

1. **Payment Gateway Errors**: Razorpay API failures, network issues
2. **Validation Errors**: Invalid payment data, expired orders
3. **Business Logic Errors**: Subscription limits, plan restrictions
4. **Webhook Processing Errors**: Invalid signatures, duplicate events

### Error Recovery Strategies

- **Retry Logic**: Exponential backoff for transient failures
- **Dead Letter Queue**: Failed webhook events for manual processing
- **Graceful Degradation**: Fallback to manual status updates
- **User Notifications**: Clear error messages and recovery steps

### Error Logging

```typescript
interface ErrorLog {
  errorId: string
  component: string // "razorpay", "webhook", "subscription"
  operation: string
  errorType: string
  errorMessage: string
  stackTrace?: string
  context: Record<string, any>
  userId?: string
  subscriptionId?: string
  timestamp: DateTime
}
```

## Testing Strategy

### Unit Tests

1. **Razorpay Service Tests**
   - API integration mocking
   - Error handling scenarios
   - Webhook signature verification

2. **Subscription Service Tests**
   - Trial period calculations
   - Status transition logic
   - Gym status updates

3. **Payment Processing Tests**
   - Order creation and verification
   - Payment flow validation
   - Proration calculations

### Integration Tests

1. **End-to-End Subscription Flow**
   - Trial start → Payment → Activation
   - Plan upgrades and downgrades
   - Cancellation and expiry

2. **Webhook Processing**
   - Event handling accuracy
   - Duplicate event prevention
   - Error recovery

3. **Status Management**
   - Automatic gym status updates
   - Trial expiry handling
   - Subscription renewal

### Performance Tests

1. **Webhook Processing Performance**
   - High-volume event handling
   - Concurrent webhook processing
   - Database update performance

2. **Payment Processing Load**
   - Multiple simultaneous payments
   - API rate limiting handling
   - Response time optimization

## Security Considerations

### Payment Security

1. **PCI DSS Compliance**: All payment data handled by Razorpay
2. **Webhook Security**: Signature verification for all webhook events
3. **API Security**: Secure API key management and rotation
4. **Data Encryption**: Sensitive data encrypted at rest and in transit

### Access Control

1. **Role-Based Access**: Only admins can manage subscriptions
2. **API Authentication**: All endpoints require valid authentication
3. **Audit Logging**: All subscription changes logged for compliance
4. **Rate Limiting**: API endpoints protected against abuse

### Data Privacy

1. **Minimal Data Storage**: Only necessary payment metadata stored
2. **Data Retention**: Payment data retained per compliance requirements
3. **User Consent**: Clear consent for payment processing
4. **Data Anonymization**: Personal data anonymized in logs

## Implementation Phases

### Phase 1: Core Razorpay Integration
- Razorpay service implementation
- Basic payment processing
- Webhook handler setup

### Phase 2: Trial Period Management
- Trial subscription creation
- Expiry notifications
- Automatic billing transition

### Phase 3: Gym Status Automation
- Status update logic
- Subscription lifecycle management
- Admin dashboard updates

### Phase 4: Advanced Features
- Plan upgrades/downgrades
- Proration calculations
- Enhanced reporting

## Monitoring and Observability

### Key Metrics

1. **Subscription Metrics**
   - Trial conversion rates
   - Churn rates by plan
   - Revenue per subscription

2. **Payment Metrics**
   - Payment success rates
   - Failed payment recovery
   - Processing times

3. **System Metrics**
   - Webhook processing latency
   - API response times
   - Error rates by component

### Alerting

1. **Critical Alerts**
   - Payment processing failures
   - Webhook processing errors
   - Subscription status inconsistencies

2. **Warning Alerts**
   - High trial expiry rates
   - Unusual payment patterns
   - API rate limit approaches

### Logging Strategy

1. **Structured Logging**: JSON format for all logs
2. **Correlation IDs**: Track requests across services
3. **Sensitive Data**: Exclude payment details from logs
4. **Retention**: Logs retained per compliance requirements