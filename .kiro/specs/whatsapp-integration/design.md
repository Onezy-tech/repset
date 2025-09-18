# WhatsApp Integration Design Document

## Overview

The WhatsApp integration feature enables gym administrators to connect their WhatsApp accounts and send messages to members directly from the admin dashboard. The system integrates with the WhatsApp BaaS hosted at `https://whatsapp-baas.onezy.in/` and follows the existing project architecture patterns using tRPC, Prisma, and Next.js App Router.

The integration consists of three main components:
1. **Admin Credential Management** - Generate and store WhatsApp API credentials
2. **Connection Management** - Handle WhatsApp account connection via QR code
3. **Message Operations** - Send individual and bulk messages to members

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[Admin Header Component] --> B[WhatsApp Setup Modal]
        C[Members Directory] --> D[Message Modals]
        B --> E[QR Code Display]
        D --> F[Single Message Modal]
        D --> G[Bulk Message Modal]
    end
    
    subgraph "API Layer (tRPC)"
        H[WhatsApp Router] --> I[Setup Procedures]
        H --> J[Status Procedures]
        H --> K[Message Procedures]
    end
    
    subgraph "Service Layer"
        L[WhatsApp Service] --> M[Credential Management]
        L --> N[Connection Management]
        L --> O[Message Operations]
        P[Phone Number Service] --> Q[Format Conversion]
    end
    
    subgraph "External Services"
        R[WhatsApp BaaS API]
        S[Database - AdminProfile]
    end
    
    A --> H
    C --> H
    I --> M
    J --> N
    K --> O
    M --> R
    N --> R
    O --> R
    M --> S
    O --> Q
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant Admin as Admin User
    participant UI as React Components
    participant tRPC as tRPC Router
    participant Service as WhatsApp Service
    participant DB as Database
    participant BaaS as WhatsApp BaaS

    Note over Admin,BaaS: Initial Setup Flow
    Admin->>UI: Click "Connect WhatsApp"
    UI->>tRPC: setupWhatsAppCredentials()
    tRPC->>Service: generateCredentials()
    Service->>BaaS: POST /admin/auth/login
    BaaS-->>Service: JWT Token
    Service->>BaaS: POST /admin/clients
    BaaS-->>Service: Client ID & API Key
    Service->>DB: Save credentials to AdminProfile
    DB-->>Service: Success
    Service-->>tRPC: Credentials saved
    tRPC-->>UI: Setup complete
    
    Note over Admin,BaaS: Connection Flow
    UI->>tRPC: getWhatsAppStatus()
    tRPC->>Service: checkConnectionStatus()
    Service->>BaaS: GET /status
    BaaS-->>Service: QR Code & Status
    Service-->>tRPC: Connection status
    tRPC-->>UI: Display QR Code
    Admin->>Admin: Scan QR with WhatsApp
    UI->>tRPC: pollConnectionStatus()
    tRPC->>Service: checkConnectionStatus()
    Service->>BaaS: GET /status
    BaaS-->>Service: Connected status
    Service-->>tRPC: Connected
    tRPC-->>UI: Redirect to members
    
    Note over Admin,BaaS: Message Flow
    Admin->>UI: Send message to member
    UI->>tRPC: sendWhatsAppMessage()
    tRPC->>Service: formatPhoneNumber()
    Service->>Service: Convert +91 to 91 format
    Service->>BaaS: POST /send
    BaaS-->>Service: Message sent
    Service-->>tRPC: Success
    tRPC-->>UI: Show success notification
```

## Components and Interfaces

### Frontend Components

#### 1. WhatsApp Header Button Component
**Location:** `src/components/admin/layout/WhatsAppHeaderButton.tsx`

```typescript
interface WhatsAppHeaderButtonProps {
  adminId: string;
  gymId: string;
}

interface WhatsAppStatus {
  isConnected: boolean;
  hasCredentials: boolean;
  clientName?: string;
}
```

**Responsibilities:**
- Display WhatsApp connection status in admin header
- Show green/red indicator based on connection status
- Open setup modal when clicked
- Poll connection status periodically

#### 2. WhatsApp Setup Modal Component
**Location:** `src/components/admin/whatsapp/WhatsAppSetupModal.tsx`

```typescript
interface WhatsAppSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminId: string;
  gymId: string;
}

interface SetupState {
  step: 'credentials' | 'connection' | 'connected';
  isLoading: boolean;
  error?: string;
  qrCode?: string;
}
```

**Responsibilities:**
- Handle credential generation flow
- Display QR code for WhatsApp connection
- Poll connection status during setup
- Show success/error states
- Redirect to members page on success

#### 3. WhatsApp Message Modal Component
**Location:** `src/components/admin/whatsapp/WhatsAppMessageModal.tsx`

```typescript
interface WhatsAppMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: MemberProfile;
  gymId: string;
}

interface MessageState {
  message: string;
  isSending: boolean;
  error?: string;
}
```

**Responsibilities:**
- Compose and send individual messages
- Validate message content
- Handle sending states and errors
- Show success/failure feedback

#### 4. WhatsApp Bulk Message Modal Component
**Location:** `src/components/admin/whatsapp/WhatsAppBulkMessageModal.tsx`

```typescript
interface WhatsAppBulkMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedMembers: MemberProfile[];
  gymId: string;
}

interface BulkMessageState {
  message: string;
  isSending: boolean;
  results?: BulkMessageResult[];
  error?: string;
}

interface BulkMessageResult {
  memberId: string;
  memberName: string;
  phone: string;
  success: boolean;
  error?: string;
}
```

**Responsibilities:**
- Compose and send bulk messages
- Display selected member count
- Show progress during bulk sending
- Display detailed results for each member

### Backend API Layer

#### 1. WhatsApp tRPC Router
**Location:** `src/server/api/routers/admin/whatsapp.ts`

```typescript
export const whatsappRouter = router({
  // Credential Management
  setupCredentials: adminProcedure
    .input(z.object({ gymId: z.string() }))
    .mutation(async ({ ctx, input }) => { /* ... */ }),
    
  getCredentials: adminProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => { /* ... */ }),
    
  // Connection Management
  getConnectionStatus: adminProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => { /* ... */ }),
    
  disconnect: adminProcedure
    .input(z.object({ gymId: z.string() }))
    .mutation(async ({ ctx, input }) => { /* ... */ }),
    
  // Message Operations
  sendMessage: adminProcedure
    .input(sendMessageSchema)
    .mutation(async ({ ctx, input }) => { /* ... */ }),
    
  sendBulkMessage: adminProcedure
    .input(sendBulkMessageSchema)
    .mutation(async ({ ctx, input }) => { /* ... */ }),
});
```

#### 2. Input Validation Schemas
**Location:** `src/server/api/routers/admin/whatsapp.ts`

```typescript
const sendMessageSchema = z.object({
  gymId: z.string(),
  memberId: z.string(),
  message: z.string().min(1).max(1000),
});

const sendBulkMessageSchema = z.object({
  gymId: z.string(),
  memberIds: z.array(z.string()).min(1).max(100),
  message: z.string().min(1).max(1000),
});
```

### Service Layer

#### 1. WhatsApp Service
**Location:** `src/server/services/whatsapp/whatsappService.ts`

```typescript
interface WhatsAppCredentials {
  clientId: string;
  apiKey: string;
}

interface WhatsAppConnectionStatus {
  ready: boolean;
  qr?: string;
  name?: string;
}

interface MessageResult {
  success: boolean;
  message?: string;
  error?: string;
}

class WhatsAppService {
  // Credential Management (Database operations)
  async generateCredentials(adminId: string): Promise<WhatsAppCredentials>
  async getStoredCredentials(adminId: string): Promise<WhatsAppCredentials | null>
  async saveCredentials(adminId: string, credentials: WhatsAppCredentials): Promise<void>
  
  // Connection Management (Uses credentials from database)
  async getConnectionStatus(adminId: string): Promise<WhatsAppConnectionStatus>
  async disconnect(adminId: string): Promise<void>
  
  // Message Operations (Fetches credentials from database)
  async sendMessage(adminId: string, phone: string, message: string): Promise<MessageResult>
  async sendBulkMessages(adminId: string, messages: Array<{phone: string, message: string}>): Promise<MessageResult[]>
  
  // Authentication (Uses environment variables for BaaS admin auth)
  private async authenticateWithBaaS(): Promise<string>
  private async createApiClient(token: string, clientName: string): Promise<WhatsAppCredentials>
}
```

#### 2. Phone Number Service
**Location:** `src/server/services/whatsapp/phoneNumberService.ts`

```typescript
interface PhoneNumberFormatResult {
  formatted: string;
  isValid: boolean;
  originalFormat: string;
}

class PhoneNumberService {
  // Format phone number for WhatsApp API (remove + prefix, ensure 91 prefix)
  static formatForWhatsApp(phone: string): PhoneNumberFormatResult
  
  // Validate phone number format
  static validatePhoneNumber(phone: string): boolean
  
  // Normalize phone number for display (+91 format)
  static normalizeForDisplay(phone: string): string
  
  // Extract valid phone numbers from member list
  static extractValidPhoneNumbers(members: MemberProfile[]): Array<{memberId: string, phone: string}>
}
```

### WhatsApp BaaS Integration Layer

#### 1. WhatsApp API Client
**Location:** `src/server/services/whatsapp/whatsappApiClient.ts`

```typescript
interface BaaSAuthResponse {
  success: boolean;
  token: string;
  expiresIn: number;
  message: string;
}

interface BaaSClientResponse {
  success: boolean;
  data: {
    id: string;
    name: string;
    apiKey: string;
    createdAt: string;
  };
  message: string;
}

interface BaaSStatusResponse {
  ready: boolean;
  qr?: string;
  name?: string;
}

interface BaaSMessageResponse {
  message: string;
  success?: boolean;
}

class WhatsAppApiClient {
  private baseUrl = 'https://whatsapp-baas.onezy.in';
  
  // Authentication
  async authenticateAdmin(username: string, password: string): Promise<BaaSAuthResponse>
  
  // Client Management
  async createClient(token: string, name: string): Promise<BaaSClientResponse>
  
  // Connection Management
  async getStatus(apiKey: string, clientId: string): Promise<BaaSStatusResponse>
  async disconnect(apiKey: string, clientId: string): Promise<void>
  
  // Message Operations
  async sendMessage(apiKey: string, clientId: string, number: string, message: string): Promise<BaaSMessageResponse>
  async sendBulkMessages(apiKey: string, clientId: string, messages: Array<{number: string, message: string}>): Promise<BaaSMessageResponse>
  
  // Error Handling
  private handleApiError(error: any): never
  private validateResponse(response: any): void
}
```

## Data Models

### Database Schema Extensions

The AdminProfile model already contains the necessary fields:

```prisma
model AdminProfile {
  // ... existing fields
  unofficialWhatsappClientId String? // WhatsApp client ID
  unofficialWhatsappAPIKey   String? // WhatsApp API key
  // ... existing fields
}
```

### TypeScript Interfaces

#### 1. WhatsApp Types
**Location:** `src/types/whatsapp.ts`

```typescript
export interface WhatsAppCredentials {
  clientId: string;
  apiKey: string;
}

export interface WhatsAppConnectionStatus {
  ready: boolean;
  qr?: string;
  name?: string;
  hasCredentials: boolean;
}

export interface WhatsAppMessageRequest {
  gymId: string;
  memberId?: string;
  memberIds?: string[];
  message: string;
}

export interface WhatsAppMessageResult {
  success: boolean;
  message?: string;
  error?: string;
  memberId?: string;
  memberName?: string;
  phone?: string;
}

export interface BulkMessageResults {
  totalSent: number;
  totalFailed: number;
  results: WhatsAppMessageResult[];
}
```

#### 2. Member Extensions
**Location:** `src/types/member.ts` (extend existing)

```typescript
// Add to existing member types
export interface MemberWithWhatsApp extends MemberProfile {
  formattedPhone?: string;
  canReceiveWhatsApp: boolean;
}
```

## Error Handling

### Error Types and Handling Strategy

#### 1. WhatsApp Error Types
**Location:** `src/lib/errors/whatsappErrors.ts`

```typescript
export class WhatsAppError extends Error {
  constructor(
    message: string,
    public code: WhatsAppErrorCode,
    public originalError?: any
  ) {
    super(message);
    this.name = 'WhatsAppError';
  }
}

export enum WhatsAppErrorCode {
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  CREDENTIALS_NOT_FOUND = 'CREDENTIALS_NOT_FOUND',
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  INVALID_PHONE_NUMBER = 'INVALID_PHONE_NUMBER',
  MESSAGE_SEND_FAILED = 'MESSAGE_SEND_FAILED',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  WHATSAPP_NOT_CONNECTED = 'WHATSAPP_NOT_CONNECTED',
}
```

#### 2. Error Handling Middleware
**Location:** `src/server/services/whatsapp/errorHandler.ts`

```typescript
export function handleWhatsAppError(error: any): WhatsAppError {
  if (error instanceof WhatsAppError) {
    return error;
  }
  
  // Map API errors to WhatsApp errors
  if (error.message?.includes('Invalid API Key')) {
    return new WhatsAppError(
      'WhatsApp credentials are invalid. Please regenerate your credentials.',
      WhatsAppErrorCode.AUTHENTICATION_FAILED,
      error
    );
  }
  
  if (error.message?.includes('not ready')) {
    return new WhatsAppError(
      'WhatsApp is not connected. Please scan the QR code to connect.',
      WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED,
      error
    );
  }
  
  // Default error
  return new WhatsAppError(
    'An unexpected error occurred with WhatsApp integration.',
    WhatsAppErrorCode.CONNECTION_FAILED,
    error
  );
}
```

#### 3. Frontend Error Handling
**Location:** `src/hooks/useWhatsAppError.ts`

```typescript
export function useWhatsAppError() {
  const showErrorNotification = (error: WhatsAppError) => {
    switch (error.code) {
      case WhatsAppErrorCode.AUTHENTICATION_FAILED:
        toast.error('WhatsApp credentials are invalid. Please regenerate your credentials.');
        break;
      case WhatsAppErrorCode.WHATSAPP_NOT_CONNECTED:
        toast.error('WhatsApp is not connected. Please scan the QR code to connect.');
        break;
      case WhatsAppErrorCode.INVALID_PHONE_NUMBER:
        toast.error('Invalid phone number format. Please check the member\'s phone number.');
        break;
      case WhatsAppErrorCode.RATE_LIMIT_EXCEEDED:
        toast.error('Rate limit exceeded. Please wait a moment before sending more messages.');
        break;
      default:
        toast.error(error.message || 'An error occurred with WhatsApp integration.');
    }
  };
  
  return { showErrorNotification };
}
```

## Testing Strategy

### Unit Tests

#### 1. Service Layer Tests
**Location:** `src/server/services/whatsapp/__tests__/`

```typescript
// whatsappService.test.ts
describe('WhatsAppService', () => {
  describe('generateCredentials', () => {
    it('should generate and save credentials for admin');
    it('should handle authentication failures');
    it('should handle client creation failures');
  });
  
  describe('sendMessage', () => {
    it('should send message successfully');
    it('should handle invalid phone numbers');
    it('should handle API failures');
  });
});

// phoneNumberService.test.ts
describe('PhoneNumberService', () => {
  describe('formatForWhatsApp', () => {
    it('should format +91 numbers correctly');
    it('should format 91 numbers correctly');
    it('should format 10-digit numbers correctly');
    it('should handle invalid numbers');
  });
});
```

#### 2. Component Tests
**Location:** `src/components/admin/whatsapp/__tests__/`

```typescript
// WhatsAppSetupModal.test.tsx
describe('WhatsAppSetupModal', () => {
  it('should show credential generation step initially');
  it('should show QR code after credentials are generated');
  it('should poll connection status');
  it('should redirect on successful connection');
});

// WhatsAppMessageModal.test.tsx
describe('WhatsAppMessageModal', () => {
  it('should validate message content');
  it('should send message successfully');
  it('should handle send failures');
});
```

### Integration Tests

#### 1. API Integration Tests
**Location:** `src/server/api/routers/admin/__tests__/whatsapp.test.ts`

```typescript
describe('WhatsApp tRPC Router', () => {
  describe('setupCredentials', () => {
    it('should setup credentials for admin');
    it('should require admin permissions');
  });
  
  describe('sendMessage', () => {
    it('should send message to member');
    it('should validate input parameters');
    it('should handle missing credentials');
  });
});
```

### End-to-End Tests

#### 1. WhatsApp Flow Tests
**Location:** `src/__tests__/e2e/whatsapp.test.ts`

```typescript
describe('WhatsApp Integration E2E', () => {
  it('should complete full setup and message flow');
  it('should handle connection failures gracefully');
  it('should send bulk messages successfully');
});
```

## Security Considerations

### 1. Credential Security
- Individual admin WhatsApp API keys and client IDs are stored in the database (AdminProfile table)
- WhatsApp BaaS admin credentials (for initial authentication) are stored in environment variables only
- Each admin has their own unique API key and client ID stored in their profile
- No sensitive credentials are logged or exposed in error messages

### 2. Access Control
- Only gym admins can access WhatsApp functionality
- Credentials are scoped to individual admin profiles
- All WhatsApp operations require admin-level permissions

### 3. Rate Limiting
- Implement client-side rate limiting for message sending
- Handle API rate limits gracefully with retry logic
- Prevent spam by limiting message frequency

### 4. Data Validation
- Validate all phone numbers before sending messages
- Sanitize message content to prevent injection attacks
- Validate message length limits

### 5. Audit Logging
- Log all WhatsApp operations for audit purposes
- Track message sending success/failure rates
- Monitor for unusual usage patterns

## Performance Considerations

### 1. Connection Status Caching
- Cache WhatsApp connection status to reduce API calls
- Implement smart polling with exponential backoff
- Use WebSocket connections for real-time status updates

### 2. Bulk Message Optimization
- Process bulk messages in batches to avoid timeouts
- Implement progress tracking for large bulk operations
- Use background jobs for very large message batches

### 3. Phone Number Processing
- Cache formatted phone numbers to avoid repeated processing
- Pre-validate phone numbers during member creation
- Optimize database queries for member phone number retrieval

### 4. Error Recovery
- Implement retry logic for failed API calls
- Use circuit breaker pattern for external API calls
- Graceful degradation when WhatsApp service is unavailable

## Deployment and Configuration

### Environment Variables

```env
# WhatsApp BaaS Configuration (for admin authentication only)
WHATSAPP_BAAS_URL=https://whatsapp-baas.onezy.in
ADMIN_USERNAME=superadmin_8f3k
ADMIN_PASSWORD=Qw7!pL9z@2rT6vX1
JWT_SECRET=377246fbde0018e6f6d64516d4b10eb95419e6cc27d5885f63eb6f87c24aededb04f12f135f9fc7c70f2a54d83855a5b20f87dbc8c4488b6aedfc418d8fa9e75
JWT_EXPIRES_IN=1h
JWT_ISSUER=whatsapp-admin-api
JWT_AUDIENCE=admin-clients

# Optional: Custom configuration
WHATSAPP_REQUEST_TIMEOUT=30000
WHATSAPP_MAX_BULK_SIZE=100
WHATSAPP_RATE_LIMIT_PER_MINUTE=60
```

**Note:** The individual admin's WhatsApp API key and client ID are stored in the database (AdminProfile.unofficialWhatsappAPIKey and AdminProfile.unofficialWhatsappClientId) and are fetched from there for all WhatsApp operations. Environment variables are only used for the initial admin authentication with the WhatsApp BaaS service.

### Database Migration

No database migration is required as the AdminProfile model already contains the necessary WhatsApp fields:
- `unofficialWhatsappClientId`
- `unofficialWhatsappAPIKey`

### Feature Flags

```typescript
// src/lib/features/whatsappFeature.ts
export const WHATSAPP_FEATURE_ENABLED = process.env.WHATSAPP_FEATURE_ENABLED === 'true';
export const WHATSAPP_BULK_MESSAGE_LIMIT = parseInt(process.env.WHATSAPP_MAX_BULK_SIZE || '100');
```

## Monitoring and Analytics

### 1. Metrics to Track
- WhatsApp connection success/failure rates
- Message delivery success/failure rates
- API response times and error rates
- User adoption and usage patterns

### 2. Logging Strategy
- Structured logging for all WhatsApp operations
- Error tracking with context and stack traces
- Performance monitoring for API calls
- User action tracking for analytics

### 3. Alerting
- Alert on high error rates or API failures
- Monitor for unusual usage patterns
- Track credential generation and connection events
- Alert on rate limit violations

This design provides a comprehensive, secure, and scalable WhatsApp integration that follows the existing project architecture and patterns while delivering all the required functionality for gym administrators to communicate with their members effectively.