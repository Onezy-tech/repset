# Design Document

## Overview

This design addresses critical user experience issues in the platform payment system by implementing a comprehensive Razorpay integration with robust error handling, payment method management, and seamless subscription activation. The solution focuses on creating a reliable, user-friendly payment flow that handles edge cases gracefully while providing clear feedback to users throughout the process.

The design leverages the existing Next.js architecture with tRPC for type-safe API communication, Prisma for database operations, and integrates Razorpay as the primary payment gateway. The solution maintains consistency with the current codebase structure while introducing new components and services specifically for payment processing.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[User Interface] --> B[Payment Components]
    B --> C[tRPC Payment Router]
    C --> D[Payment Processing Service]
    D --> E[Razorpay Integration]
    D --> F[Database Layer]
    E --> G[Razorpay API]
    F --> H[PostgreSQL Database]
    
    I[Webhook Handler] --> D
    G --> I
    
    J[Error Monitoring] --> D
    K[Audit Logging] --> D
```

### Component Architecture

The payment system is organized into several key layers:

1. **Presentation Layer**: React components for payment forms, method management, and success/error states
2. **API Layer**: tRPC routers handling payment operations with type safety
3. **Service Layer**: Business logic for payment processing, validation, and integration
4. **Integration Layer**: Razorpay SDK integration and webhook handling
5. **Data Layer**: Prisma models and database operations

## Components and Interfaces

### Frontend Components

#### PaymentForm Component
- **Purpose**: Main payment interface for subscription purchases
- **Features**: 
  - Razorpay checkout integration
  - Real-time validation
  - Loading states and error handling
  - Payment method selection
- **Props**: `planId`, `subscriptionId`, `onSuccess`, `onError`

#### PaymentMethodManager Component
- **Purpose**: Interface for managing saved payment methods
- **Features**:
  - Display saved payment methods
  - Add new payment methods
  - Delete existing methods
  - Set default payment method
- **Integration**: Razorpay customer management APIs

#### PaymentSuccess Component
- **Purpose**: Confirmation page after successful payment
- **Features**:
  - Payment confirmation details
  - Subscription activation status
  - Navigation to dashboard
  - Invoice download option

#### PaymentError Component
- **Purpose**: Error handling and retry interface
- **Features**:
  - Contextual error messages
  - Retry payment options
  - Support contact information
  - Error reporting functionality

### Backend Services

#### PaymentProcessingService
- **Purpose**: Core payment business logic
- **Methods**:
  - `createRazorpayOrder()`: Generate payment orders
  - `verifyPayment()`: Validate payment signatures
  - `processPaymentSuccess()`: Handle successful payments
  - `handlePaymentFailure()`: Process failed payments
  - `activateSubscription()`: Update subscription status

#### RazorpayIntegrationService
- **Purpose**: Razorpay API integration wrapper
- **Methods**:
  - `createOrder()`: Create Razorpay orders
  - `capturePayment()`: Capture authorized payments
  - `createCustomer()`: Manage customer profiles
  - `addPaymentMethod()`: Save payment methods
  - `refundPayment()`: Process refunds

#### PaymentValidationService
- **Purpose**: Payment data validation and security
- **Methods**:
  - `validatePaymentSignature()`: Verify Razorpay signatures
  - `validatePaymentAmount()`: Check payment amounts
  - `detectDuplicatePayments()`: Prevent double charging
  - `validateSubscriptionEligibility()`: Check subscription status

### API Endpoints

#### Payment Router (`/api/trpc/payment`)
- `createPaymentOrder`: Generate Razorpay order for subscription
- `verifyPayment`: Verify and process completed payment
- `getPaymentHistory`: Retrieve user payment history
- `retryFailedPayment`: Retry failed payment attempts
- `cancelPayment`: Cancel pending payments

#### Payment Method Router (`/api/trpc/paymentMethod`)
- `getPaymentMethods`: Retrieve saved payment methods
- `addPaymentMethod`: Save new payment method
- `deletePaymentMethod`: Remove payment method
- `setDefaultPaymentMethod`: Update default method

#### Webhook Router (`/api/webhooks/razorpay`)
- `paymentCaptured`: Handle successful payment webhooks
- `paymentFailed`: Handle failed payment webhooks
- `subscriptionActivated`: Handle subscription activation
- `paymentRefunded`: Handle refund webhooks

## Data Models

### Enhanced Payment Model
The existing Payment model will be extended to support comprehensive payment tracking:

```typescript
interface PaymentRecord {
  id: string;
  userId: string;
  gymId?: string;
  platformSubscriptionId?: string;
  gymSubscriptionId?: string;
  
  // Razorpay Integration
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  
  // Payment Details
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod?: string;
  
  // Enhanced Fields
  originalAmount: number;
  discountAmount?: number;
  finalAmount: number;
  paymentType: PaymentType;
  isManual: boolean;
  
  // Audit Fields
  receiptNumber: string;
  notes?: string;
  recordedByAdminId?: string;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  capturedAt?: Date;
  failedAt?: Date;
}
```

### Payment Method Model
New model for managing saved payment methods:

```typescript
interface SavedPaymentMethod {
  id: string;
  userId: string;
  razorpayCustomerId: string;
  razorpayTokenId: string;
  
  // Method Details
  methodType: 'card' | 'upi' | 'netbanking' | 'wallet';
  lastFourDigits?: string;
  cardNetwork?: string;
  bankName?: string;
  
  // Status
  isDefault: boolean;
  isActive: boolean;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  lastUsedAt?: Date;
}
```

### Payment Audit Log Model
Enhanced audit logging for payment operations:

```typescript
interface PaymentAuditLog {
  id: string;
  paymentId: string;
  subscriptionId?: string;
  
  // Action Details
  action: PaymentAuditAction;
  oldValue?: any;
  newValue?: any;
  reason?: string;
  
  // Context
  performedBy: string;
  ipAddress?: string;
  userAgent?: string;
  
  // Timestamps
  createdAt: Date;
}
```

## Error Handling

### Error Classification System

#### User-Facing Errors
- **Insufficient Funds**: Clear message with alternative payment method suggestions
- **Invalid Card Details**: Specific field validation with correction guidance
- **Network Issues**: Retry options with connection troubleshooting
- **Payment Declined**: Bank-specific messaging with support contact

#### System Errors
- **Razorpay API Failures**: Automatic retry with exponential backoff
- **Database Errors**: Transaction rollback with error logging
- **Webhook Processing Errors**: Queue-based retry mechanism
- **Signature Validation Failures**: Security alert with audit logging

### Error Recovery Mechanisms

#### Automatic Recovery
- **Payment Verification**: Backup verification process if webhook fails
- **Subscription Activation**: Retry mechanism for activation failures
- **Email Notifications**: Fallback email service for delivery failures
- **Database Consistency**: Automated reconciliation processes

#### Manual Recovery
- **Admin Dashboard**: Tools for manual payment verification
- **Support Integration**: Escalation to support team for complex issues
- **Refund Processing**: Manual refund capabilities for edge cases
- **Data Correction**: Admin tools for fixing payment discrepancies

## Testing Strategy

### Unit Testing
- **Payment Service Methods**: Test all payment processing logic
- **Validation Functions**: Test input validation and security checks
- **Error Handling**: Test error scenarios and recovery mechanisms
- **Utility Functions**: Test helper functions and calculations

### Integration Testing
- **Razorpay Integration**: Test API calls and webhook handling
- **Database Operations**: Test payment record creation and updates
- **Email Services**: Test notification delivery
- **Subscription Activation**: Test end-to-end subscription flow

### End-to-End Testing
- **Payment Flow**: Complete payment process from form to confirmation
- **Error Scenarios**: Test various failure modes and recovery
- **Cross-Browser Testing**: Ensure compatibility across browsers
- **Mobile Testing**: Test mobile payment experience

### Security Testing
- **Payment Signature Validation**: Test Razorpay signature verification
- **Input Sanitization**: Test against injection attacks
- **Rate Limiting**: Test payment attempt limitations
- **Audit Logging**: Verify comprehensive security logging

## Security Considerations

### Payment Security
- **PCI Compliance**: Ensure no sensitive card data storage
- **Signature Verification**: Validate all Razorpay webhooks
- **HTTPS Enforcement**: Secure all payment-related communications
- **Token Management**: Secure handling of payment tokens

### Data Protection
- **Encryption**: Encrypt sensitive payment metadata
- **Access Control**: Restrict payment data access to authorized users
- **Audit Logging**: Comprehensive logging of all payment operations
- **Data Retention**: Implement payment data retention policies

### Fraud Prevention
- **Duplicate Detection**: Prevent duplicate payment processing
- **Rate Limiting**: Limit payment attempts per user/IP
- **Anomaly Detection**: Monitor for suspicious payment patterns
- **Geographic Restrictions**: Implement location-based controls if needed

## Performance Optimization

### Frontend Optimization
- **Lazy Loading**: Load Razorpay scripts only when needed
- **Caching**: Cache payment method data appropriately
- **Optimistic Updates**: Provide immediate UI feedback
- **Error Boundaries**: Prevent payment errors from crashing the app

### Backend Optimization
- **Database Indexing**: Optimize payment-related queries
- **Connection Pooling**: Efficient database connection management
- **Caching**: Cache frequently accessed payment data
- **Async Processing**: Handle webhook processing asynchronously

### Monitoring and Alerting
- **Payment Success Rates**: Monitor payment completion rates
- **Error Rate Tracking**: Alert on increased error rates
- **Performance Metrics**: Track payment processing times
- **Webhook Reliability**: Monitor webhook delivery success

## Deployment Strategy

### Environment Configuration
- **Razorpay Keys**: Secure management of API keys per environment
- **Webhook URLs**: Environment-specific webhook endpoints
- **Database Migrations**: Safe migration of payment schema changes
- **Feature Flags**: Gradual rollout of payment features

### Rollback Plan
- **Database Rollback**: Ability to revert schema changes
- **Feature Toggles**: Quick disable of new payment features
- **Traffic Routing**: Gradual traffic migration to new payment flow
- **Monitoring**: Real-time monitoring during deployment

This design provides a comprehensive foundation for implementing a robust, user-friendly payment system that addresses all the requirements while maintaining security, performance, and reliability standards.