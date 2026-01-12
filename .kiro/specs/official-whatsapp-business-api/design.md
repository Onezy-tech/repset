# Design Document: Official WhatsApp Business API Integration

## Overview

This design extends the existing gym management platform's WhatsApp integration to support both the unofficial BaaS-based method and the official Meta WhatsApp Business API. The system allows gym administrators to choose their preferred integration method and seamlessly switch between them based on their business verification status and needs.

The design follows a dual-provider architecture where both WhatsApp methods coexist, with a factory pattern selecting the appropriate implementation based on gym configuration. This approach ensures backward compatibility while enabling access to Meta's official features like template messages, higher rate limits, and business verification benefits.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    UI[Admin UI] --> Router[tRPC Router]
    Router --> Factory[WhatsAppServiceFactory]
    Factory --> |Unofficial Method| BaaS[BaaSWhatsAppService]
    Factory --> |Official Method| Meta[MetaWhatsAppService]
    
    Meta --> CredStore[Credential Store]
    Meta --> TemplateEngine[Template Engine]
    Meta --> Queue[Message Queue]
    
    Queue --> Worker[Background Worker]
    Worker --> MetaAPI[Meta WhatsApp API]
    
    Events[Event System] --> EventProcessor[Event Processor]
    EventProcessor --> Queue
    
    Scheduler[Cron Scheduler] --> TemplateSync[Template Status Sync]
    TemplateSync --> MetaAPI
```

### Component Layers

1. **Presentation Layer**: React components for credential input, template builder, event mapping UI
2. **API Layer**: tRPC routers for WhatsApp configuration, template management, and message operations
3. **Service Layer**: WhatsApp service implementations (BaaS and Meta), factory pattern for provider selection
4. **Data Layer**: Prisma models for credentials, templates, event triggers, and message queue
5. **Background Processing**: Worker processes for message queue and template synchronization

## Components and Interfaces

### 1. Database Schema Extensions

**WhatsAppMethod Enum**
```prisma
enum WhatsAppMethod {
  UNOFFICIAL  // Existing BaaS integration
  OFFICIAL    // New Meta WhatsApp Business API
}
```

**AdminProfile Extensions**
```prisma
model AdminProfile {
  // ... existing fields
  whatsappMethod                WhatsAppMethod?  @default(UNOFFICIAL)
  officialWhatsappWABAId        String?
  officialWhatsappPhoneId       String?
  officialWhatsappSystemToken   String?  // Encrypted
  officialWhatsappConnectedAt   DateTime?
}
```

**WhatsAppTemplate Model**
```prisma
model WhatsAppTemplate {
  id              String            @id @default(cuid())
  adminProfileId  String
  name            String
  category        TemplateCategory
  language        String            @default("en")
  bodyText        String
  variables       Json              // Array of variable placeholders
  metaTemplateId  String?           // ID from Meta API
  status          TemplateStatus    @default(PENDING)
  rejectionReason String?
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt
  
  adminProfile    AdminProfile      @relation(fields: [adminProfileId], references: [id], onDelete: Cascade)
  eventTriggers   EventTrigger[]
  
  @@unique([adminProfileId, name])
  @@index([adminProfileId, status])
}

enum TemplateCategory {
  UTILITY
  MARKETING
  AUTHENTICATION
}

enum TemplateStatus {
  PENDING
  APPROVED
  REJECTED
}
```

**EventTrigger Model**
```prisma
model EventTrigger {
  id              String           @id @default(cuid())
  gymId           String
  eventType       GymEventType
  templateId      String
  variableMapping Json             // Maps event data fields to template variables
  enabled         Boolean          @default(true)
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
  
  gym             Gym              @relation(fields: [gymId], references: [id], onDelete: Cascade)
  template        WhatsAppTemplate @relation(fields: [templateId], references: [id], onDelete: Cascade)
  
  @@unique([gymId, eventType])
  @@index([gymId, enabled])
}

enum GymEventType {
  MEMBERSHIP_EXPIRY
  PAYMENT_RECEIVED
  SUBSCRIPTION_RENEWAL
  MEMBER_INVITATION
  STAFF_INVITATION
}
```

**WhatsAppMessage Model**
```prisma
model WhatsAppMessage {
  id              String          @id @default(cuid())
  gymId           String
  recipientPhone  String
  templateId      String?
  messageBody     String
  variables       Json?
  status          MessageStatus   @default(PENDING)
  metaMessageId   String?
  errorMessage    String?
  retryCount      Int             @default(0)
  scheduledAt     DateTime        @default(now())
  sentAt          DateTime?
  deliveredAt     DateTime?
  readAt          DateTime?
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  
  gym             Gym             @relation(fields: [gymId], references: [id], onDelete: Cascade)
  
  @@index([gymId, status])
  @@index([status, scheduledAt])
}

enum MessageStatus {
  PENDING
  SENDING
  SENT
  DELIVERED
  READ
  FAILED
}
```

### 2. Service Interfaces

**IWhatsAppProvider Interface**
```typescript
interface IWhatsAppProvider {
  // Connection Management
  isReady(adminProfileId: string): Promise<boolean>;
  getConnectionStatus(adminProfileId: string): Promise<WhatsAppConnectionStatus>;
  disconnect(adminProfileId: string): Promise<void>;
  
  // Message Operations
  sendMessage(adminProfileId: string, phone: string, message: string): Promise<WhatsAppMessageResult>;
  sendBulkMessages(adminProfileId: string, messages: BulkMessageItem[]): Promise<BulkMessageResults>;
  
  // Template Operations (Meta only)
  sendTemplateMessage?(adminProfileId: string, phone: string, templateName: string, variables: Record<string, string>): Promise<WhatsAppMessageResult>;
}
```

**MetaWhatsAppService Implementation**
```typescript
class MetaWhatsAppService implements IWhatsAppProvider {
  private readonly GRAPH_API_URL = 'https://graph.facebook.com/v18.0';
  private readonly RATE_LIMIT_PER_SECOND = 80;
  
  async sendTemplateMessage(
    adminProfileId: string,
    phone: string,
    templateName: string,
    variables: Record<string, string>
  ): Promise<WhatsAppMessageResult> {
    // 1. Retrieve credentials from database
    // 2. Validate template exists and is approved
    // 3. Build template message payload
    // 4. Send via Meta Graph API
    // 5. Return result with Meta message ID
  }
  
  async createTemplate(
    adminProfileId: string,
    template: TemplateInput
  ): Promise<TemplateCreationResult> {
    // 1. Validate template format
    // 2. Submit to Meta Business Management API
    // 3. Store in database with PENDING status
    // 4. Return template ID
  }
  
  async syncTemplateStatus(adminProfileId: string): Promise<void> {
    // 1. Query all PENDING templates
    // 2. Fetch status from Meta API
    // 3. Update database with new statuses
  }
}
```

**WhatsAppServiceFactory**
```typescript
class WhatsAppServiceFactory {
  static async getProvider(adminProfileId: string): Promise<IWhatsAppProvider> {
    const adminProfile = await prisma.adminProfile.findUnique({
      where: { id: adminProfileId },
      select: { whatsappMethod: true }
    });
    
    if (adminProfile?.whatsappMethod === 'OFFICIAL') {
      return new MetaWhatsAppService();
    }
    
    return new BaaSWhatsAppService(); // Existing implementation
  }
}
```

### 3. API Endpoints (tRPC)

**whatsapp.router.ts**
```typescript
export const whatsappRouter = createTRPCRouter({
  // Method Selection
  setMethod: protectedProcedure
    .input(z.object({ method: z.enum(['UNOFFICIAL', 'OFFICIAL']) }))
    .mutation(async ({ ctx, input }) => { /* ... */ }),
  
  getMethod: protectedProcedure
    .query(async ({ ctx }) => { /* ... */ }),
  
  // Official WhatsApp Credentials
  setOfficialCredentials: protectedProcedure
    .input(z.object({
      wabaId: z.string(),
      phoneId: z.string(),
      systemToken: z.string()
    }))
    .mutation(async ({ ctx, input }) => { /* ... */ }),
  
  testConnection: protectedProcedure
    .mutation(async ({ ctx }) => { /* ... */ }),
  
  // Template Management
  createTemplate: protectedProcedure
    .input(z.object({
      name: z.string(),
      category: z.enum(['UTILITY', 'MARKETING', 'AUTHENTICATION']),
      bodyText: z.string(),
      variables: z.array(z.string())
    }))
    .mutation(async ({ ctx, input }) => { /* ... */ }),
  
  listTemplates: protectedProcedure
    .query(async ({ ctx }) => { /* ... */ }),
  
  syncTemplateStatus: protectedProcedure
    .mutation(async ({ ctx }) => { /* ... */ }),
  
  // Event Triggers
  setEventTrigger: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      eventType: z.enum(['MEMBERSHIP_EXPIRY', 'PAYMENT_RECEIVED', /* ... */]),
      templateId: z.string(),
      variableMapping: z.record(z.string())
    }))
    .mutation(async ({ ctx, input }) => { /* ... */ }),
  
  listEventTriggers: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => { /* ... */ }),
});
```

### 4. UI Components

**WhatsAppMethodToggle Component**
```typescript
interface WhatsAppMethodToggleProps {
  currentMethod: WhatsAppMethod;
  onMethodChange: (method: WhatsAppMethod) => void;
}

// Displays radio buttons or toggle for method selection
// Shows connection status for selected method
// Displays setup instructions when method is not configured
```

**OfficialWhatsAppCredentialForm Component**
```typescript
interface OfficialWhatsAppCredentialFormProps {
  onSubmit: (credentials: OfficialCredentials) => Promise<void>;
  onTestConnection: () => Promise<TestResult>;
}

// Input fields for WABA ID, Phone ID, System Token
// Tooltips explaining where to find each credential
// Test connection button with loading state
// Error display for validation failures
```

**TemplateBuilder Component**
```typescript
interface TemplateBuilderProps {
  onCreateTemplate: (template: TemplateInput) => Promise<void>;
}

// Category dropdown (Utility, Marketing, Authentication)
// Text area for template body
// Variable insertion buttons ({{1}}, {{2}}, etc.)
// Preview pane showing formatted template
// Submit button with validation
```

**TemplateList Component**
```typescript
interface TemplateListProps {
  templates: WhatsAppTemplate[];
  onEdit: (templateId: string) => void;
  onDelete: (templateId: string) => void;
  onDuplicate: (templateId: string) => void;
}

// Table displaying templates with status badges
// Filter by status (All, Pending, Approved, Rejected)
// Action buttons for each template
// Sync status button with last sync timestamp
```

**EventTriggerMapper Component**
```typescript
interface EventTriggerMapperProps {
  gymId: string;
  availableTemplates: WhatsAppTemplate[];
  existingTriggers: EventTrigger[];
  onSaveTrigger: (trigger: EventTriggerInput) => Promise<void>;
}

// List of gym events with template selection
// Variable mapping interface for each event
// Enable/disable toggle for each trigger
// Save button with validation
```

## Data Models

### Template Variable Mapping

Templates use numbered placeholders ({{1}}, {{2}}, etc.) that map to event data fields:

**Example: Payment Received Event**
```json
{
  "eventType": "PAYMENT_RECEIVED",
  "variableMapping": {
    "1": "memberName",
    "2": "amount",
    "3": "paymentDate",
    "4": "gymName"
  }
}
```

**Template Body Example**
```
Hello {{1}}, your payment of ₹{{2}} has been received on {{3}}. Thank you for being a valued member of {{4}}!
```

### Message Queue Processing

Messages flow through the following states:
1. **PENDING**: Queued for sending
2. **SENDING**: Currently being sent
3. **SENT**: Successfully sent to Meta API
4. **DELIVERED**: Delivered to recipient's device
5. **READ**: Read by recipient
6. **FAILED**: Failed to send (with error message)

### Rate Limiting Strategy

```typescript
class RateLimiter {
  private messageCount: Map<string, number[]> = new Map();
  private readonly WINDOW_MS = 1000; // 1 second
  private readonly MAX_MESSAGES = 80; // Per gym per second
  
  async canSend(gymId: string): Promise<boolean> {
    const now = Date.now();
    const timestamps = this.messageCount.get(gymId) || [];
    
    // Remove timestamps outside the window
    const recentTimestamps = timestamps.filter(ts => now - ts < this.WINDOW_MS);
    
    if (recentTimestamps.length >= this.MAX_MESSAGES) {
      return false;
    }
    
    recentTimestamps.push(now);
    this.messageCount.set(gymId, recentTimestamps);
    return true;
  }
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Method Selection Persistence
*For any* WhatsApp method selection (UNOFFICIAL or OFFICIAL), when saved, all subsequent message operations for that gym should use the provider corresponding to the saved method.
**Validates: Requirements 1.2**

### Property 2: Credential Independence
*For any* sequence of method switches, credentials for both unofficial and official methods should remain intact and unchanged after switching.
**Validates: Requirements 1.3**

### Property 3: Provider Factory Correctness
*For any* gym with unofficial method selected, the WhatsAppServiceFactory should return a BaaSWhatsAppService instance.
**Validates: Requirements 1.5**

### Property 4: Credential Format Validation
*For any* credential input (WABA_ID, Phone_ID, System_User_Token), the validation function should reject inputs that don't match the expected format patterns.
**Validates: Requirements 2.2**

### Property 5: Test Message and Credential Storage
*For any* valid credentials, when the test message succeeds, the credentials should be saved in encrypted form and the connection status should be marked as connected.
**Validates: Requirements 2.4, 2.7**

### Property 6: Template Submission and Storage
*For any* valid template input, when submitted, a POST request should be sent to Meta's API and the template should be saved in the database with status PENDING.
**Validates: Requirements 3.4, 3.5**

### Property 7: Template Display Completeness
*For any* set of created templates, all templates should appear in the template list with their current status.
**Validates: Requirements 3.6**

### Property 8: Template Guideline Validation
*For any* template that violates Meta's guidelines (e.g., missing category, invalid variables), the validation function should reject it with a specific error.
**Validates: Requirements 3.7**

### Property 9: Template Status Sync
*For any* PENDING template, when the sync process runs, the system should query Meta's API for that template's status and update the database accordingly.
**Validates: Requirements 4.2, 4.3, 4.4**

### Property 10: Approved Template Availability
*For any* template with status APPROVED, it should appear in the list of available templates when configuring event triggers.
**Validates: Requirements 4.5, 5.2**

### Property 11: Event Trigger Persistence
*For any* valid event trigger configuration, when saved, a corresponding EventTrigger record should be created in the database with the correct mappings.
**Validates: Requirements 5.4**

### Property 12: Variable Mapping Validation
*For any* event trigger configuration, if any required template variable lacks a data field mapping, the validation should reject the configuration.
**Validates: Requirements 5.6**

### Property 13: Event Processing and Queue Addition
*For any* mapped event that occurs, the system should look up the corresponding trigger, extract data fields, substitute variables, and add a message to the queue.
**Validates: Requirements 6.1, 6.2, 6.3, 6.4**

### Property 14: Membership Expiry Timing
*For any* membership with an expiry date, the system should trigger a notification exactly 72 hours before the expiry time.
**Validates: Requirements 6.5**

### Property 15: Unconfigured Method Skipping
*For any* gym without official WhatsApp configured, when an event occurs, no messages should be added to the queue for that gym.
**Validates: Requirements 6.7**

### Property 16: Message Queue Storage
*For any* message added to the queue, it should be stored in the WhatsAppMessage table with status PENDING.
**Validates: Requirements 7.1**

### Property 17: Credential Retrieval for Sending
*For any* message being processed by the worker, the system should retrieve the gym's official WhatsApp credentials before attempting to send.
**Validates: Requirements 7.3**

### Property 18: Token Authentication
*For any* message being sent via Meta API, the request should include the gym's System_User_Token in the authorization header.
**Validates: Requirements 7.4**

### Property 19: Message Status Updates
*For any* message send attempt, the message status should be updated to SENT on success or FAILED (with error message) on failure.
**Validates: Requirements 7.5, 7.6**

### Property 20: Exponential Backoff Retry
*For any* failed message, retry attempts should occur with exponentially increasing delays (e.g., 1s, 2s, 4s, 8s).
**Validates: Requirements 7.7**

### Property 21: Rate Limit Enforcement
*For any* gym, when attempting to send more than 80 messages within a 1-second window, the excess messages should be delayed or queued.
**Validates: Requirements 8.1, 8.2**

### Property 22: 429 Error Backoff
*For any* 429 Too Many Requests error received from Meta API, subsequent retry attempts should use exponential backoff timing.
**Validates: Requirements 8.3**

### Property 23: Rate Tracking
*For any* message sent, the system should update the rate tracking data structure for that gym with the current timestamp.
**Validates: Requirements 8.4**

### Property 24: Rate Limit Logging
*For any* rate limit violation, an event should be logged with the gym ID, timestamp, and attempted message count.
**Validates: Requirements 8.5**

### Property 25: Variable Presence Validation
*For any* template message being prepared, if any required variable is missing a value, the message should be marked as FAILED with an error indicating the missing variable.
**Validates: Requirements 9.1, 9.2**

### Property 26: Variable Length Validation
*For any* template variable value that exceeds Meta's character limits, the system should either truncate it or reject the message with a clear error.
**Validates: Requirements 9.3**

### Property 27: Prohibited Content Validation
*For any* template variable value containing prohibited content patterns, the validation should reject the message with a specific error.
**Validates: Requirements 9.4**

### Property 28: Validation Error Clarity
*For any* validation failure, the error message should specify which variable failed and the reason for failure.
**Validates: Requirements 9.5**

### Property 29: Error Message Specificity
*For any* error condition (test message failure, invalid credentials, template rejection, rate limit, token expiry), the system should display a specific, actionable error message.
**Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5**

### Property 30: Error Logging Context
*For any* error that occurs, the system should log it with sufficient context including timestamp, gym ID, operation type, and error details.
**Validates: Requirements 12.6**

### Property 31: Historical Data Preservation
*For any* method switch from unofficial to official, all historical WhatsAppMessage records should remain unchanged and accessible.
**Validates: Requirements 13.1**

### Property 32: Dual Method Support
*For any* gym with both methods configured, both should remain functional and the system should route messages based on the active method selection.
**Validates: Requirements 13.2, 13.3**

### Property 33: Backward Compatibility
*For any* existing invitation or notification feature, it should continue to function correctly after the official WhatsApp integration is added.
**Validates: Requirements 13.5**

### Property 34: Template Edit Creates New
*For any* template edit operation, a new template should be created and submitted to Meta rather than modifying the existing template.
**Validates: Requirements 14.2**

### Property 35: Template Deletion Cascade
*For any* template deletion, the template should be removed from the database and all EventTrigger records referencing it should be unmapped or deleted.
**Validates: Requirements 14.3**

### Property 36: Template Duplication
*For any* template duplication operation, a new template record should be created with the same content but a different name.
**Validates: Requirements 14.4**

### Property 37: Protected Deletion Confirmation
*For any* template that is mapped to active event triggers, deletion attempts should require explicit confirmation before proceeding.
**Validates: Requirements 14.5**

### Property 38: Template Deletion Sync
*For any* template deleted from Meta's system, the next sync operation should update the local database to reflect the deletion.
**Validates: Requirements 14.6**

### Property 39: Batch Validation Independence
*For any* batch of templates being created, each template should be validated independently, and invalid templates should not prevent valid ones from being submitted.
**Validates: Requirements 15.2, 15.4**

### Property 40: Analytics Tracking Accuracy
*For any* message sent, the analytics system should accurately track it and include it in the appropriate time period aggregations (day, week, month) and success/failure rates.
**Validates: Requirements 16.1, 16.2, 16.3**

### Property 41: Credential Encryption at Rest
*For any* official WhatsApp credentials saved to the database, they should be stored in encrypted form and only decrypted when needed for API calls.
**Validates: Requirements 17.1**

### Property 42: HTTPS Communication
*For any* API call to Meta's WhatsApp API, the request should use HTTPS protocol.
**Validates: Requirements 17.2**

### Property 43: Permission Validation
*For any* System_User_Token submitted, the system should validate that it has the required permissions (whatsapp_business_messaging, whatsapp_business_management) before accepting it.
**Validates: Requirements 17.3**

### Property 44: Audit Logging
*For any* credential access or modification operation, an audit log entry should be created with timestamp, user ID, operation type, and affected credentials.
**Validates: Requirements 17.4**

### Property 45: Role-Based Access Control
*For any* user attempting to access WhatsApp settings, the system should verify they have the appropriate role (admin) before allowing access.
**Validates: Requirements 17.5**

### Property 46: Credential Revocation
*For any* credential revocation operation, the credentials should be removed from the database and the connection status should be updated to disconnected.
**Validates: Requirements 17.7**


## Error Handling

### Error Categories

**1. Authentication Errors**
- Invalid credentials format
- Test message failure
- Token expiration
- Insufficient permissions

**2. Template Errors**
- Template validation failures
- Template rejection by Meta
- Template not found
- Template status sync failures

**3. Message Sending Errors**
- Rate limit exceeded (429)
- Invalid phone number
- Missing template variables
- Network failures
- Meta API errors

**4. Configuration Errors**
- Missing credentials
- Method not configured
- Invalid event trigger mapping

### Error Handling Strategy

**User-Facing Errors**
- Display specific, actionable error messages
- Provide guidance on how to resolve the issue
- Include links to documentation where appropriate
- Never expose internal system details or stack traces

**System Errors**
- Log all errors with full context
- Include timestamp, gym ID, user ID, operation type
- Store error details for debugging
- Alert administrators for critical failures

**Retry Strategy**
- Implement exponential backoff for transient failures
- Maximum 3 retry attempts for message sending
- Different retry strategies for different error types
- Permanent failures (invalid credentials) should not retry

**Graceful Degradation**
- If official WhatsApp fails, don't break the application
- Allow switching back to unofficial method
- Continue processing other messages if one fails
- Provide fallback options for critical operations

## Testing Strategy

### Dual Testing Approach

This feature requires both unit tests and property-based tests to ensure comprehensive coverage:

**Unit Tests** focus on:
- Specific examples of credential validation
- UI component rendering with specific states
- Integration between components
- Edge cases like empty inputs, special characters
- Error conditions and error message formatting

**Property-Based Tests** focus on:
- Universal properties that hold for all inputs
- Comprehensive input coverage through randomization
- Testing with 100+ iterations per property
- Validating correctness properties from the design

Both testing approaches are complementary and necessary for comprehensive coverage.

### Property-Based Testing Configuration

**Framework**: Use `fast-check` for TypeScript/JavaScript property-based testing

**Configuration**:
- Minimum 100 iterations per property test
- Each test must reference its design document property
- Tag format: `Feature: official-whatsapp-business-api, Property {number}: {property_text}`

**Example Property Test**:
```typescript
import fc from 'fast-check';

// Feature: official-whatsapp-business-api, Property 1: Method Selection Persistence
test('method selection persists across message operations', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.constantFrom('UNOFFICIAL', 'OFFICIAL'),
      fc.string(),
      async (method, gymId) => {
        // Save method selection
        await saveWhatsAppMethod(gymId, method);
        
        // Get provider for message operation
        const provider = await WhatsAppServiceFactory.getProvider(gymId);
        
        // Verify correct provider type
        if (method === 'OFFICIAL') {
          expect(provider).toBeInstanceOf(MetaWhatsAppService);
        } else {
          expect(provider).toBeInstanceOf(BaaSWhatsAppService);
        }
      }
    ),
    { numRuns: 100 }
  );
});
```

### Unit Testing Focus Areas

**1. Credential Validation**
- Test valid WABA_ID format (15-digit number)
- Test valid Phone_ID format (15-digit number)
- Test valid System_User_Token format (long alphanumeric string)
- Test invalid formats are rejected
- Test empty inputs are rejected

**2. Template Validation**
- Test templates with valid categories
- Test templates with invalid categories
- Test variable placeholder validation
- Test character limit enforcement
- Test prohibited content detection

**3. UI Component Testing**
- Test WhatsAppMethodToggle renders both options
- Test OfficialWhatsAppCredentialForm displays all fields
- Test TemplateBuilder inserts variables correctly
- Test TemplateList filters by status
- Test EventTriggerMapper displays available templates

**4. Integration Testing**
- Test end-to-end flow: credential input → test message → save
- Test end-to-end flow: create template → sync status → map to event
- Test end-to-end flow: trigger event → queue message → send message
- Test method switching preserves data
- Test rate limiting under load

### Mock Strategy

**External Dependencies to Mock**:
- Meta Graph API (for template creation, message sending)
- Meta Business Management API (for template status)
- Database (for isolated unit tests)
- Background workers (for synchronous testing)

**Real Dependencies to Test**:
- Database schema and relationships
- Encryption/decryption functions
- Validation logic
- Rate limiting logic
- Variable substitution logic

### Test Data Generators

For property-based testing, create generators for:
- Valid/invalid credentials
- Valid/invalid templates
- Event data with various field combinations
- Phone numbers (valid/invalid formats)
- Template variables and values
- Rate limit scenarios (burst traffic, sustained traffic)

### Coverage Goals

- **Line Coverage**: Minimum 80%
- **Branch Coverage**: Minimum 75%
- **Property Coverage**: 100% of correctness properties tested
- **Integration Coverage**: All critical user flows tested end-to-end
