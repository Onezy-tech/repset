# Design Document

## Overview

The pre-populated member onboarding feature transforms the current member invitation system from a simple invite-and-wait approach to a comprehensive pre-setup system. When an admin creates a member invite, the system will immediately create all necessary records (User, MemberProfile, GymSubscription, and Payment) with the member's subscription active from day one. The member simply needs to accept the invite to link their authentication and gain access.

This design leverages database transactions to ensure data consistency and introduces a temporary Clerk ID system to handle the gap between record creation and user authentication.

## Architecture

### Current Flow vs New Flow

**Current Flow:**
1. Admin creates MemberInvite record
2. Email sent to member
3. Member accepts invite → User/MemberProfile/GymSubscription created
4. Member subscription starts as INACTIVE

**New Flow:**
1. Admin creates MemberInvite with payment details
2. System creates User (temp Clerk ID), MemberProfile, GymSubscription (ACTIVE), Payment (CAPTURED)
3. Email sent to member
4. Member accepts invite → Updates User with real Clerk ID, grants access

### System Components

```mermaid
graph TD
    A[Admin Creates Invite] --> B[Enhanced CreateMemberInvite Service]
    B --> C[Database Transaction]
    C --> D[Create User with Temp Clerk ID]
    C --> E[Create MemberProfile]
    C --> F[Create Active GymSubscription]
    C --> G[Create Payment Record]
    C --> H[Create UserRole]
    H --> I[Send Invitation Email]
    
    J[Member Accepts Invite] --> K[Enhanced AcceptMemberInvite Service]
    K --> L[Authenticate with Clerk]
    L --> M[Update User with Real Clerk ID]
    M --> N[Grant Gym Access]
```

## Components and Interfaces

### 1. Enhanced CreateMemberInvite Service

**Input Interface:**
```typescript
interface CreateMemberInviteData {
  gymId: string;
  name: string;
  email: string;
  phone: string;
  role: GymRole;
  planId: string;
  invitedByAdminProfileId: string;
  
  // New payment-related fields
  paymentDetails: {
    amount: number;
    currency: string;
    paymentMethod: string;
    transactionId: string;
    paymentDate: Date;
    metadata?: Record<string, any>;
  };
  
  // New subscription details
  subscriptionDetails: {
    startDate: Date;
    customPeriodEnd?: Date;
  };
  
  // Optional member profile details
  memberDetails?: {
    firstName?: string;
    lastName?: string;
    dateOfBirth?: Date;
    gender?: Gender;
    address?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
  };
}
```

**Core Logic:**
1. Validate admin permissions and input data
2. Check for existing users/invites (prevent duplicates)
3. Execute atomic transaction:
   - Generate temporary Clerk ID
   - Create User record
   - Create MemberProfile with provided details
   - Create ACTIVE GymSubscription
   - Create CAPTURED Payment record
   - Create UserRole for gym access
   - Create MemberInvite record
4. Send invitation email
5. Return comprehensive invite details

### 2. Enhanced AcceptMemberInvite Service

**Input Interface:**
```typescript
interface AcceptMemberInviteData {
  inviteId: string;
  clerkUserId: string; // Real Clerk ID from authentication
}
```

**Core Logic:**
1. Find and validate invite
2. Authenticate user through Clerk
3. Validate email match between invite and authenticated user
4. Execute atomic transaction:
   - Update User record with real Clerk ID
   - Update invite status to ACCEPTED
   - Ensure UserRole is properly configured
5. Return access details and redirect URL

### 3. Temporary Clerk ID Generator

**Purpose:** Generate unique temporary IDs that won't conflict with real Clerk IDs

**Implementation:**
```typescript
function generateTempClerkId(): string {
  return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
```

**Validation:**
- Ensure temp IDs are easily identifiable (prefix: `temp_`)
- Ensure uniqueness across the system
- Prevent conflicts with real Clerk ID format

### 4. Enhanced Member Invite Management

**New Capabilities:**
- View associated subscription and payment details
- Track invite status with full member context
- Handle invite expiration with proper cleanup
- Send reminder emails with subscription context

## Data Models

### Modified MemberInvite Model

The existing MemberInvite model needs additional fields to support the enhanced flow:

```prisma
model MemberInvite {
  id                      String        @id @default(cuid())
  gymId                   String
  name                    String        @db.VarChar(100)
  phone                   String        @db.VarChar(20)
  email                   String        @db.VarChar(255)
  role                    GymRole
  planId                  String
  inviteStatus            InviteStatus  @default(PENDING)
  invitedByAdminProfileId String?
  
  // New fields for pre-populated onboarding
  createdUserId           String?       // Reference to pre-created User
  createdMemberProfileId  String?       // Reference to pre-created MemberProfile
  createdSubscriptionId   String?       // Reference to pre-created GymSubscription
  createdPaymentId        String?       // Reference to pre-created Payment
  
  // Relations
  gym                     Gym           @relation(fields: [gymId], references: [id], onDelete: Cascade)
  invitedByAdminProfile   AdminProfile? @relation(fields: [invitedByAdminProfileId], references: [id], onDelete: SetNull)
  createdUser             User?         @relation(fields: [createdUserId], references: [id], onDelete: SetNull)
  createdMemberProfile    MemberProfile? @relation(fields: [createdMemberProfileId], references: [id], onDelete: SetNull)
  createdSubscription     GymSubscription? @relation(fields: [createdSubscriptionId], references: [id], onDelete: SetNull)
  createdPayment          Payment?      @relation(fields: [createdPaymentId], references: [id], onDelete: SetNull)
  
  createdAt               DateTime      @default(now())
  updatedAt               DateTime      @updatedAt

  @@unique([gymId, email])
  @@index([gymId])
  @@index([email])
  @@index([invitedByAdminProfileId])
  @@index([createdUserId])
}
```

### User Model Considerations

The existing User model already supports the temporary Clerk ID approach since `clerkId` is just a string field. The system will:
- Create users with temporary Clerk IDs (format: `temp_*`)
- Update with real Clerk IDs upon invite acceptance
- Maintain referential integrity throughout the process

## Error Handling

### Transaction Rollback Scenarios

1. **User Creation Fails:** Rollback entire transaction
2. **MemberProfile Creation Fails:** Rollback entire transaction
3. **GymSubscription Creation Fails:** Rollback entire transaction
4. **Payment Record Creation Fails:** Rollback entire transaction
5. **Email Service Fails:** Continue (don't rollback), log error

### Validation Errors

1. **Duplicate Email:** Check existing users and pending invites
2. **Invalid Plan:** Validate plan exists and is active
3. **Invalid Payment Details:** Validate required payment fields
4. **Admin Permissions:** Verify admin can invite to specified gym
5. **Invalid Subscription Dates:** Ensure logical date ranges

### Invite Acceptance Errors

1. **Expired Invite:** Show appropriate error message
2. **Already Accepted:** Redirect to gym dashboard
3. **Email Mismatch:** Show security error
4. **Clerk ID Conflict:** Handle duplicate Clerk ID scenario

## Testing Strategy

### Unit Tests

1. **CreateMemberInvite Service:**
   - Test successful pre-population flow
   - Test transaction rollback scenarios
   - Test validation error handling
   - Test duplicate prevention logic

2. **AcceptMemberInvite Service:**
   - Test successful invite acceptance
   - Test Clerk ID update logic
   - Test error scenarios (expired, mismatch, etc.)

3. **Temporary Clerk ID Generator:**
   - Test uniqueness across multiple generations
   - Test format consistency
   - Test conflict prevention

### Integration Tests

1. **End-to-End Invite Flow:**
   - Admin creates invite → All records created
   - Member accepts invite → Access granted
   - Verify data consistency throughout

2. **Database Transaction Tests:**
   - Test rollback on various failure points
   - Verify no partial data remains after failures

3. **Email Integration Tests:**
   - Test email sending with enhanced invite data
   - Test email failure handling (non-blocking)

### Performance Tests

1. **Bulk Invite Creation:**
   - Test creating multiple invites simultaneously
   - Measure transaction performance
   - Test database lock contention

2. **Concurrent Invite Acceptance:**
   - Test multiple users accepting invites simultaneously
   - Test Clerk ID update race conditions

## Security Considerations

### Temporary Clerk ID Security

1. **Format Validation:** Ensure temp IDs are easily identifiable and can't be confused with real Clerk IDs
2. **Uniqueness Guarantee:** Prevent temp ID collisions that could cause data corruption
3. **Access Control:** Ensure temp Clerk ID users can't authenticate until invite acceptance

### Payment Data Security

1. **Sensitive Data Handling:** Store only necessary payment metadata, avoid storing sensitive payment details
2. **Audit Trail:** Maintain complete audit trail of payment record creation
3. **Data Encryption:** Ensure payment metadata is properly encrypted at rest

### Invite Security

1. **Email Verification:** Ensure invite acceptance requires matching email addresses
2. **Invite Expiration:** Implement proper invite expiration and cleanup
3. **Access Prevention:** Ensure pre-created users can't access gym until invite acceptance

## Migration Strategy

### Database Schema Changes

1. **Add new fields to MemberInvite model**
2. **Create database migration script**
3. **Update existing invites to have null values for new fields**
4. **Deploy schema changes before code changes**

### Backward Compatibility

1. **Support both old and new invite flows during transition**
2. **Graceful handling of existing pending invites**
3. **Maintain existing API contracts while adding new functionality**

### Rollback Plan

1. **Feature flag to disable pre-population**
2. **Fallback to original invite flow if issues arise**
3. **Data cleanup procedures for incomplete pre-populated records**