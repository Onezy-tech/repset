# Razorpay Webhook Implementation

This document describes the implementation of task 5: "Implement webhook handler for Razorpay events"

## Implementation Overview

The webhook handler implementation consists of three main components:

### 1. Webhook Endpoint (`src/app/api/webhooks/razorpay/route.ts`)

**Purpose**: Receives and processes Razorpay webhook notifications

**Key Features**:
- Webhook signature verification (Requirement 5.1)
- Event parsing and validation
- Comprehensive error handling
- Audit logging integration
- Real-time event processing

**Security**:
- Verifies webhook authenticity using Razorpay signature
- Logs security events for invalid signatures
- Rate limiting through error handling wrapper

### 2. Webhook Audit Service (`src/server/services/platform/webhookAuditService.ts`)

**Purpose**: Comprehensive audit logging for all webhook events (Requirement 5.4)

**Key Features**:
- Structured webhook event logging
- Security event tracking
- Payload sanitization (removes sensitive data)
- Signature masking for security
- Processing status tracking
- Error logging and recovery

**Audit Capabilities**:
- Unique audit IDs for tracking
- Timestamp tracking
- Processing time measurement
- Status updates (PROCESSING, SUCCESS, FAILED)
- Security event logging

### 3. Webhook Processor Service (`src/server/services/platform/webhookProcessorService.ts`)

**Purpose**: Processes different types of Razorpay webhook events (Requirements 5.2, 5.3)

**Subscription Event Handlers** (Requirement 5.2):
- `handleSubscriptionActivated` - Activates platform subscriptions
- `handleSubscriptionCharged` - Processes successful billing
- `handleSubscriptionCancelled` - Handles cancellations and gym status updates
- `handleSubscriptionCompleted` - Manages subscription completion
- `handleSubscriptionUpdated` - Syncs subscription changes
- `handleSubscriptionPaused` - Handles paused subscriptions
- `handleSubscriptionResumed` - Manages subscription resumption
- `handleSubscriptionPending` - Processes pending subscriptions
- `handleSubscriptionHalted` - Handles halted subscriptions

**Payment Event Handlers** (Requirement 5.3):
- `handlePaymentAuthorized` - Processes authorized payments
- `handlePaymentCaptured` - Records successful payments
- `handlePaymentFailed` - Handles payment failures and logging
- `handleOrderPaid` - Processes completed orders

## Key Implementation Details

### Automatic Gym Status Management

The webhook handler automatically updates gym status based on subscription changes:

```typescript
// When subscription is cancelled
await prisma.gym.updateMany({
    where: { creatorId: platformSubscription.adminProfileId },
    data: { status: "EXPIRED" }
});
```

### Payment Recording

Webhook events automatically create payment records:

```typescript
await prisma.payment.create({
    data: {
        amount: payment.amount / 100, // Convert paise to rupees
        planScope: "PLATFORM",
        paymentType: "UPI",
        status: payment.status === "captured" ? "CAPTURED" : "PENDING",
        providerOrderId: payment.order_id,
        providerPaymentId: payment.id,
        platformSubscriptionId: platformSubscription.id,
        isManual: false,
        gatewayProvider: "razorpay"
    }
});
```

### Trial Management Integration

The webhook handler integrates with the existing trial management service:

```typescript
const trialService = createTrialManagementService(prisma);
await trialService.activateTrialSubscription(
    platformSubscription.id,
    subscription.id
);
```

## Security Features

1. **Signature Verification**: All webhooks are verified using Razorpay's signature
2. **Payload Sanitization**: Sensitive data is removed from logs
3. **Audit Trail**: Complete audit trail for all webhook events
4. **Error Handling**: Comprehensive error handling and recovery
5. **Rate Limiting**: Built-in protection through error handling wrapper

## Error Handling

The implementation includes robust error handling:

- **Webhook Signature Errors**: Invalid signatures are logged as security events
- **Processing Errors**: Failed events are logged with retry capabilities
- **Database Errors**: Graceful handling of database failures
- **Network Errors**: Automatic retry logic for transient failures

## Testing

A comprehensive test suite is included (`__tests__/webhookHandler.test.ts`) that covers:

- Audit service functionality
- Payload sanitization
- Signature masking
- Event handler availability
- Integration workflow

## Configuration

The webhook handler uses the existing Razorpay configuration:

```typescript
// Environment variables required:
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=... (optional but recommended)
```

## Webhook URL

The webhook endpoint is available at:
```
POST /api/webhooks/razorpay
```

Configure this URL in your Razorpay dashboard to receive webhook events.

## Requirements Compliance

✅ **Requirement 5.1**: Webhook signature verification implemented
✅ **Requirement 5.2**: Subscription status change event processing implemented  
✅ **Requirement 5.3**: Payment success and failure event handlers implemented
✅ **Requirement 5.4**: Comprehensive audit logging for all webhook events implemented

## Integration Points

The webhook handler integrates with:

1. **Trial Management Service**: For subscription activation
2. **Platform Subscription Service**: For status updates
3. **Payment System**: For payment recording
4. **Gym Management**: For automatic status updates
5. **Audit System**: For comprehensive logging

This implementation provides a production-ready webhook handler that can process all Razorpay events with proper security, logging, and error handling.