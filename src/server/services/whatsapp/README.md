# Official WhatsApp Business API Service

Complete implementation of Meta's Official WhatsApp Business API integration for automated gym notifications.

## Overview

This service provides a production-ready implementation for sending automated WhatsApp messages through Meta's official API. It includes template management, event processing, message queuing, rate limiting, and comprehensive error handling.

## Features

- ✅ **Dual Provider Support** - Switch between Official and Unofficial WhatsApp
- ✅ **Template Management** - Create, sync, and manage Meta-approved templates
- ✅ **Event Processing** - Automated notifications for gym events
- ✅ **Message Queue** - Reliable message delivery with retry logic
- ✅ **Rate Limiting** - 80 messages/second/gym enforcement
- ✅ **Security** - AES-256-GCM encryption, HTTPS, audit logging
- ✅ **Background Workers** - Continuous message processing and template sync

## Quick Start

### 1. Set Environment Variables

```bash
# Required: 32-byte hex key for credential encryption
WHATSAPP_ENCRYPTION_KEY=your-32-byte-hex-key-here
```

### 2. Run Database Migration

```bash
npx prisma migrate deploy
```

### 3. Start Background Workers

```typescript
import { startWhatsAppWorkers } from '@/server/services/whatsapp/startWorkers';

// In your server startup code
startWhatsAppWorkers();
```

Or run directly:
```bash
npx tsx src/server/services/whatsapp/startWorkers.ts
```

## Service Architecture

### Core Services

#### `credentialEncryption.ts`
- AES-256-GCM encryption/decryption
- Secure credential storage

#### `credentialValidation.ts`
- Format validation (WABA_ID, Phone_ID, Token)
- Permission validation

#### `metaWhatsAppApiClient.ts`
- Meta Graph API client
- HTTPS enforcement
- Template and message operations

#### `metaWhatsAppService.ts`
- IWhatsAppProvider implementation
- Connection management
- Message sending

#### `templateValidation.ts`
- Meta guideline compliance
- Variable validation
- Content filtering

### Business Logic

#### `variableSubstitution.ts`
- Event data extraction from database
- Variable substitution in templates
- Supports 5 event types:
  - MEMBERSHIP_EXPIRY
  - PAYMENT_RECEIVED
  - SUBSCRIPTION_RENEWAL
  - MEMBER_INVITATION
  - STAFF_INVITATION

#### `eventProcessor.ts`
- Event trigger lookup
- Data extraction and substitution
- Message queue integration
- 72-hour membership expiry timing

#### `messageQueue.ts`
- Queue management
- Status tracking (PENDING → SENDING → SENT/FAILED)
- Retry scheduling

#### `rateLimiter.ts`
- 80 messages/second/gym limit
- Sliding window tracking
- Violation logging

### Background Workers

#### `messageWorker.ts`
- Continuous message processing
- Rate limit checking
- Retry with exponential backoff
- 429 error handling

#### `templateSyncJob.ts`
- Runs every 60 minutes
- Syncs PENDING templates with Meta
- Updates approval status

### Infrastructure

#### `errorHandling.ts`
- Centralized error management
- User-friendly error messages
- Audit logging

## API Usage

### Configure Official WhatsApp

```typescript
import { trpc } from '@/utils/trpc';

// Set method to OFFICIAL
await trpc.officialWhatsapp.setMethod.mutate({ 
    method: 'OFFICIAL' 
});

// Set credentials
await trpc.officialWhatsapp.setOfficialCredentials.mutate({
    wabaId: '123456789012345',
    phoneId: '987654321098765',
    systemToken: 'EAAxxxxxxxxxxxxx',
});

// Test connection
const result = await trpc.officialWhatsapp.testConnection.mutate();
console.log(result.success); // true
```

### Create Template

```typescript
// Create template
const template = await trpc.whatsappTemplate.createTemplate.mutate({
    name: 'payment_received',
    category: 'UTILITY',
    language: 'en',
    bodyText: 'Hello {{1}}, your payment of ₹{{2}} has been received. Thank you!',
    variables: ['1', '2'],
});

// Wait for Meta approval (check via sync)
await trpc.whatsappTemplate.syncTemplateStatus.mutate();

// List templates
const templates = await trpc.whatsappTemplate.listTemplates.query();
```

### Configure Event Trigger

```typescript
// Map event to template
await trpc.eventTrigger.setEventTrigger.mutate({
    gymId: 'gym_123',
    eventType: 'PAYMENT_RECEIVED',
    templateId: template.data.templateId,
    variableMapping: {
        '1': 'memberName',  // {{1}} maps to memberName field
        '2': 'amount',      // {{2}} maps to amount field
    },
    enabled: true,
});
```

### Process Event (Backend)

```typescript
import { EventProcessor } from '@/server/services/whatsapp/eventProcessor';
import { prisma } from '@/db';

const processor = new EventProcessor(prisma);

// Process payment received event
await processor.processEvent({
    eventType: 'PAYMENT_RECEIVED',
    gymId: 'gym_123',
    paymentId: 'payment_789',
    recipientPhone: '+919876543210',
});

// Message is automatically queued and will be sent by background worker
```

## Event Types and Data Mapping

### MEMBERSHIP_EXPIRY
Available fields:
- `memberName`, `memberEmail`, `memberPhone`
- `gymName`, `gymPhone`, `gymEmail`

### PAYMENT_RECEIVED
Available fields:
- `memberName`, `memberEmail`, `memberPhone`
- `amount`, `paymentDate`
- `gymName`

### SUBSCRIPTION_RENEWAL
Available fields:
- `memberName`, `memberEmail`, `memberPhone`
- `planName`, `planPrice`, `renewalDate`
- `gymName`

### MEMBER_INVITATION / STAFF_INVITATION
Available fields:
- `inviteeName`, `inviteeEmail`, `inviteePhone`
- `gymName`, `gymPhone`, `gymEmail`

## Testing

### Run All Tests

```bash
# Run all property tests
npx tsx --test src/server/services/whatsapp/__tests__/*.node-test.ts
```

### Run Specific Test

```bash
npx tsx --test src/server/services/whatsapp/__tests__/template-submission-storage.node-test.ts
```

### Test Coverage

- 26 property tests
- 100 runs per test
- 100% pass rate
- Covers all core functionality

## Monitoring

All services use structured logging:

```typescript
logger.info('Message sent successfully', {
    messageId: 'msg_123',
    gymId: 'gym_456',
    recipientPhone: '+919876543210',
    templateName: 'payment_received',
    timestamp: new Date().toISOString(),
});
```

Monitor these log events:
- `Message sent successfully` - Successful sends
- `Message failed, scheduled for retry` - Retry attempts
- `Message failed permanently` - Max retries exceeded
- `Rate limit exceeded` - Rate limit violations
- `Template status updated` - Template approval changes

## Performance

- **Rate Limit**: 80 messages/second/gym
- **Template Sync**: Every 60 minutes
- **Message Processing**: Continuous (1-second polling)
- **Retry Strategy**: Exponential backoff (1s, 2s, 4s, 8s)
- **Max Retries**: 3 attempts

## Security

- ✅ AES-256-GCM encryption for credentials
- ✅ HTTPS enforcement for all Meta API calls
- ✅ Token permission validation
- ✅ Role-based access control
- ✅ Audit logging for credential operations
- ✅ No credentials in logs or error messages

## Troubleshooting

### Credentials Not Working

1. Verify WABA_ID and Phone_ID are 15-digit numbers
2. Check System_User_Token has required permissions:
   - `whatsapp_business_messaging`
   - `whatsapp_business_management`
3. Test connection via API:
   ```typescript
   await trpc.officialWhatsapp.testConnection.mutate();
   ```

### Template Not Approved

1. Check template follows Meta guidelines
2. Sync status:
   ```typescript
   await trpc.whatsappTemplate.syncTemplateStatus.mutate();
   ```
3. Review rejection reason in template list

### Messages Not Sending

1. Check background workers are running
2. Verify rate limits not exceeded
3. Check message queue:
   ```sql
   SELECT * FROM WhatsAppMessage WHERE status = 'FAILED';
   ```
4. Review error logs

### Rate Limit Exceeded

1. Check current rate:
   ```typescript
   const rate = rateLimiter.getCurrentRate('gym_123');
   console.log(`Current rate: ${rate}/80`);
   ```
2. Messages will be queued automatically
3. Review rate limit logs

## Production Deployment

### Checklist

- [ ] Set `WHATSAPP_ENCRYPTION_KEY` environment variable
- [ ] Run database migrations
- [ ] Start background workers
- [ ] Configure monitoring and alerting
- [ ] Test credential configuration
- [ ] Test template creation and approval
- [ ] Test event processing
- [ ] Verify rate limiting
- [ ] Set up log aggregation
- [ ] Configure backup procedures

### Scaling Considerations

- Message worker can be scaled horizontally
- Template sync job should run on single instance
- Rate limiter uses in-memory state (consider Redis for multi-instance)
- Database connection pooling recommended

## Support

For issues or questions:
1. Check logs for error messages
2. Review test files for usage examples
3. Consult Meta's WhatsApp Business API documentation
4. Check WHATSAPP_IMPLEMENTATION_COMPLETE.md for detailed implementation guide

## License

Part of the gym management platform.
