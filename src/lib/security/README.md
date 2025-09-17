# Security Implementation

This directory contains the security measures and compliance features for the Razorpay platform subscriptions integration.

## Overview

The security implementation addresses the following requirements:
- **5.1**: Secure webhook endpoint with signature verification
- **10.1**: API rate limiting for payment endpoints
- **10.2**: Secure webhook endpoint with signature verification
- **10.3**: Audit logging for all subscription and payment operations
- **10.4**: Data encryption for sensitive subscription metadata

## Components

### 1. Rate Limiting (`rateLimiter.ts`)

Implements rate limiting for HTTP endpoints and tRPC procedures to prevent abuse and DoS attacks.

**Features:**
- Configurable rate limits per endpoint type
- In-memory storage with automatic cleanup
- Different limits for payment, subscription, and webhook endpoints
- Rate limit headers in responses
- Graceful degradation on failures

**Usage:**
```typescript
import { paymentRateLimiter, subscriptionRateLimiter } from './rateLimiter';

// Apply to HTTP endpoints
const response = await paymentRateLimiter(req, next);

// Apply to tRPC procedures
const rateLimiter = getRateLimiterForProcedure('createPayment');
```

### 2. Webhook Security (`webhookSecurity.ts`)

Provides comprehensive security validation for webhook endpoints.

**Features:**
- HMAC-SHA256 signature verification
- Timestamp validation to prevent replay attacks
- Payload structure validation
- Suspicious activity tracking
- Security event logging

**Usage:**
```typescript
import { razorpayWebhookSecurity } from './webhookSecurity';

// Verify webhook signature
const validation = razorpayWebhookSecurity.verifySignature(body, signature, timestamp);

// Validate payload structure
const payloadValidation = razorpayWebhookSecurity.validatePayload(payload, requiredFields);
```

### 3. Audit Logging (`auditLogger.ts`)

Comprehensive audit logging for security, subscription, and payment operations.

**Features:**
- Security event logging to database
- Subscription lifecycle audit trail
- Payment operation logging
- Webhook processing audit
- API access logging
- Configurable severity levels

**Usage:**
```typescript
import { createAuditLogger } from './auditLogger';

const auditLogger = createAuditLogger(prisma);

// Log security events
await auditLogger.logSecurityEvent({
  userId: 'user123',
  action: 'LOGIN_ATTEMPT',
  resource: 'AUTH',
  result: 'SUCCESS',
  severity: 'LOW'
});

// Log payment events
await auditLogger.logPaymentEvent({
  paymentId: 'pay_123',
  action: 'PAYMENT_COMPLETED',
  userId: 'user123',
  result: 'SUCCESS'
});
```

### 4. Data Encryption (`dataEncryption.ts`)

AES-256-GCM encryption for sensitive subscription metadata.

**Features:**
- AES-256-GCM encryption with authentication
- Automatic IV generation for each encryption
- Sensitive data masking for logs
- Utility functions for common operations
- Key rotation support

**Usage:**
```typescript
import { SubscriptionDataEncryption } from './dataEncryption';

// Encrypt metadata for database storage
const encryptedMetadata = SubscriptionDataEncryption.encryptMetadata(sensitiveData);

// Decrypt metadata from database
const decryptedData = SubscriptionDataEncryption.decryptMetadata(encryptedMetadata);

// Mask data for logging
const maskedData = SubscriptionDataEncryption.maskForLogging(sensitiveData);
```

### 5. Security Configuration (`../config/security.ts`)

Centralized security configuration with environment variable support.

**Features:**
- Default security settings
- Environment variable overrides
- Configuration validation
- Required environment variable checking

## Environment Variables

### Required
- `RAZORPAY_WEBHOOK_SECRET`: Secret key for webhook signature verification

### Recommended
- `SUBSCRIPTION_ENCRYPTION_KEY`: Key for encrypting sensitive subscription data

### Optional
- `PAYMENT_RATE_LIMIT_REQUESTS`: Max payment requests per window
- `PAYMENT_RATE_LIMIT_WINDOW_MS`: Payment rate limit window in milliseconds
- `WEBHOOK_TIMESTAMP_TOLERANCE`: Webhook timestamp tolerance in seconds
- `WEBHOOK_MAX_PAYLOAD_SIZE`: Maximum webhook payload size in bytes
- `AUDIT_RETENTION_DAYS`: Audit log retention period in days
- `ENABLE_DETAILED_AUDIT_LOGGING`: Enable detailed audit logging (true/false)

## Integration

### Webhook Route Integration

The webhook route (`/api/webhooks/razorpay/route.ts`) has been enhanced with:
- Rate limiting
- Enhanced signature verification
- Payload validation
- Suspicious activity tracking
- Comprehensive audit logging

### tRPC Router Integration

The subscription router has been enhanced with:
- Procedure-specific rate limiting
- Audit logging for all operations
- Security event tracking

### Middleware Integration

Security middleware is applied at multiple levels:
- HTTP middleware for rate limiting
- tRPC middleware for procedure-level security
- Webhook-specific security validation

## Security Best Practices

1. **Rate Limiting**: Different limits for different endpoint types
2. **Signature Verification**: Always verify webhook signatures
3. **Timestamp Validation**: Prevent replay attacks
4. **Audit Logging**: Log all security-relevant events
5. **Data Encryption**: Encrypt sensitive data at rest
6. **Error Handling**: Graceful degradation on security failures
7. **Monitoring**: Track suspicious activity patterns

## Testing

Run security tests:
```bash
npm test src/lib/security/__tests__/
```

The test suite covers:
- Rate limiting functionality
- Webhook security validation
- Data encryption/decryption
- Audit logging operations

## Monitoring and Alerting

The security implementation provides extensive logging for monitoring:

1. **Rate Limit Events**: Track when limits are exceeded
2. **Security Violations**: Invalid signatures, suspicious activity
3. **Audit Events**: All security-relevant operations
4. **Performance Metrics**: Processing times, error rates

Set up monitoring for:
- High severity security events
- Repeated rate limit violations
- Webhook signature failures
- Encryption/decryption errors

## Production Considerations

1. **Key Management**: Use proper key management for encryption keys
2. **Rate Limit Storage**: Consider Redis for distributed rate limiting
3. **Audit Storage**: Implement proper audit log retention policies
4. **Monitoring**: Set up real-time alerting for security events
5. **Performance**: Monitor impact of security measures on performance

## Compliance

This implementation helps meet various compliance requirements:
- **PCI DSS**: Secure handling of payment data
- **SOX**: Audit trails for financial operations
- **GDPR**: Data encryption and access logging
- **ISO 27001**: Security controls and monitoring