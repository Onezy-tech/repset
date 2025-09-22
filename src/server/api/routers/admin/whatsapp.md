# WhatsApp tRPC Router Documentation

## Overview

The WhatsApp tRPC router provides admin procedures for WhatsApp integration functionality. It enables gym administrators to set up WhatsApp credentials, manage connections, and send messages to members.

## Requirements Covered

This implementation covers the following requirements:
- **1.1-1.6**: Admin WhatsApp Client Setup
- **2.1-2.6**: WhatsApp Account Connection  
- **3.1-3.6**: WhatsApp Connection Status Management
- **4.1-4.7**: Single Message Sending
- **5.1-5.8**: Bulk Message Sending
- **6.1-6.9**: Phone Number Format Handling
- **7.1-7.6**: Credential Management and Security
- **8.1-8.7**: Error Handling and User Feedback
- **10.1-10.7**: Integration with Existing Architecture

## API Procedures

### Authentication & Authorization

All procedures require:
- Authenticated user (`secureAdminProcedure`)
- Admin role in the specified gym
- Valid admin profile

### Credential Management

#### `setupCredentials`
**Type**: Mutation  
**Input**: `{ gymId: string }`  
**Purpose**: Generate new WhatsApp API credentials for the admin

```typescript
const result = await trpc.admin.whatsapp.setupCredentials.mutate({
  gymId: "gym-123"
});
```

#### `getCredentials` 
**Type**: Query  
**Input**: `{ gymId: string }`  
**Purpose**: Get current credential status

```typescript
const credentials = await trpc.admin.whatsapp.getCredentials.query({
  gymId: "gym-123"
});
```

#### `clearCredentials`
**Type**: Mutation  
**Input**: `{ gymId: string }`  
**Purpose**: Clear stored WhatsApp credentials

```typescript
await trpc.admin.whatsapp.clearCredentials.mutate({
  gymId: "gym-123"
});
```

### Connection Management

#### `getConnectionStatus`
**Type**: Query  
**Input**: `{ gymId: string }`  
**Purpose**: Get WhatsApp connection status and QR code if needed

```typescript
const status = await trpc.admin.whatsapp.getConnectionStatus.query({
  gymId: "gym-123"
});
```

#### `disconnect`
**Type**: Mutation  
**Input**: `{ gymId: string }`  
**Purpose**: Disconnect WhatsApp client

```typescript
await trpc.admin.whatsapp.disconnect.mutate({
  gymId: "gym-123"
});
```

#### `isReady`
**Type**: Query  
**Input**: `{ gymId: string }`  
**Purpose**: Check if WhatsApp is ready for messaging

```typescript
const ready = await trpc.admin.whatsapp.isReady.query({
  gymId: "gym-123"
});
```

### Message Operations

#### `sendMessage`
**Type**: Mutation  
**Input**: `{ gymId: string, memberId: string, message: string }`  
**Purpose**: Send a single WhatsApp message to a member

```typescript
const result = await trpc.admin.whatsapp.sendMessage.mutate({
  gymId: "gym-123",
  memberId: "member-456", 
  message: "Hello from the gym!"
});
```

**Validation**:
- Message length: 1-1000 characters
- Member must exist in the gym
- Member must have a phone number

#### `sendBulkMessage`
**Type**: Mutation  
**Input**: `{ gymId: string, memberIds: string[], message: string }`  
**Purpose**: Send WhatsApp messages to multiple members

```typescript
const result = await trpc.admin.whatsapp.sendBulkMessage.mutate({
  gymId: "gym-123",
  memberIds: ["member-1", "member-2", "member-3"],
  message: "Gym announcement for everyone!"
});
```

**Validation**:
- Maximum 100 members per batch
- Message length: 1-1000 characters
- At least one member must be selected
- Members without phone numbers are skipped with error details

### Health & Debugging

#### `getHealthStatus`
**Type**: Query  
**Input**: `{ gymId: string }`  
**Purpose**: Get WhatsApp service health status for debugging

```typescript
const health = await trpc.admin.whatsapp.getHealthStatus.query({
  gymId: "gym-123"
});
```

## Error Handling

The router converts WhatsApp service errors to appropriate tRPC errors:

| WhatsApp Error | tRPC Error | HTTP Status |
|----------------|------------|-------------|
| `AUTHENTICATION_FAILED` | `UNAUTHORIZED` | 401 |
| `CREDENTIALS_NOT_FOUND` | `PRECONDITION_FAILED` | 412 |
| `WHATSAPP_NOT_CONNECTED` | `PRECONDITION_FAILED` | 412 |
| `INVALID_PHONE_NUMBER` | `BAD_REQUEST` | 400 |
| `MESSAGE_SEND_FAILED` | `INTERNAL_SERVER_ERROR` | 500 |
| `RATE_LIMIT_EXCEEDED` | `TOO_MANY_REQUESTS` | 429 |

## Input Validation

All procedures use Zod schemas for input validation:

- **gymId**: Required non-empty string
- **memberId**: Required non-empty string  
- **memberIds**: Array of 1-100 non-empty strings
- **message**: String with 1-1000 characters

## Security Features

1. **Admin-only access**: All procedures require admin role in the specified gym
2. **Gym isolation**: Admins can only access their own gym's data
3. **Credential protection**: API keys are never returned in responses
4. **Input sanitization**: All inputs are validated and sanitized
5. **Error masking**: Sensitive error details are hidden in production

## Phone Number Handling

The router automatically handles phone number format conversion:
- Database format: `+919876543210` 
- API format: `919876543210`
- Validation for Indian numbers
- Graceful handling of invalid numbers

## Usage Examples

### Complete Setup Flow

```typescript
// 1. Setup credentials
await trpc.admin.whatsapp.setupCredentials.mutate({ gymId });

// 2. Check connection status (get QR code)
const status = await trpc.admin.whatsapp.getConnectionStatus.query({ gymId });

// 3. Poll until connected
while (!status.ready) {
  await new Promise(resolve => setTimeout(resolve, 5000));
  status = await trpc.admin.whatsapp.getConnectionStatus.query({ gymId });
}

// 4. Send messages
await trpc.admin.whatsapp.sendMessage.mutate({
  gymId,
  memberId: "member-123",
  message: "Welcome to the gym!"
});
```

### Bulk Messaging

```typescript
// Get members to message
const members = await trpc.gym.member.getMembers.query({ gymId });
const memberIds = members.map(m => m.id);

// Send bulk message
const result = await trpc.admin.whatsapp.sendBulkMessage.mutate({
  gymId,
  memberIds,
  message: "Gym will be closed tomorrow for maintenance."
});

// Handle results
console.log(`Sent: ${result.data.totalSent}, Failed: ${result.data.totalFailed}`);
result.data.results.forEach(r => {
  if (!r.success) {
    console.error(`Failed to send to ${r.memberName}: ${r.error}`);
  }
});
```

## Testing

The router includes comprehensive tests:
- Unit tests for all procedures
- Input validation tests
- Error handling tests  
- Authentication/authorization tests
- Integration tests

Run tests with:
```bash
npm test src/server/api/routers/admin/__tests__/whatsapp.test.ts
```

## Dependencies

- **WhatsApp Service**: Core business logic
- **WhatsApp Service Factory**: Dependency injection
- **tRPC**: API framework
- **Zod**: Input validation
- **Prisma**: Database access

## File Structure

```
src/server/api/routers/admin/
├── whatsapp.ts                    # Main router implementation
├── whatsapp.md                    # This documentation
└── __tests__/
    ├── whatsapp.test.ts          # Comprehensive unit tests
    ├── whatsapp.integration.test.ts # Integration tests
    └── admin-router.integration.test.ts # Router integration tests
```