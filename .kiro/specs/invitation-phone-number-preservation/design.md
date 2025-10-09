# Design Document

## Overview

This design addresses comprehensive phone number preservation issues in the invitation acceptance process. Currently, phone numbers are being lost during invitation acceptance in multiple scenarios:

1. **Staff Invitations**: Phone numbers are lost in both traditional and pre-populated flows
2. **Member Invitations**: Phone numbers are lost in pre-populated flows (traditional flow works correctly)

The solution involves adding consistent phone number preservation logic to both invitation types and both flow types (traditional and pre-populated), ensuring that phone numbers provided by admins during invitation creation are never lost during the acceptance process.

## Architecture

### Current Architecture Problem
```
Member Invitation Acceptance:
- Traditional Flow: ✅ Preserves phone number → User.phone updated
- Pre-populated Flow: ❌ No phone preservation → User.phone remains null

Staff Invitation Acceptance:
- Traditional Flow: ❌ No phone preservation → User.phone remains null  
- Pre-populated Flow: ❌ No phone preservation → User.phone remains null
```

### Fixed Architecture
```
Member Invitation Acceptance:
- Traditional Flow: ✅ Preserves phone number → User.phone updated
- Pre-populated Flow: ✅ Preserves phone number → User.phone updated

Staff Invitation Acceptance:
- Traditional Flow: ✅ Preserves phone number → User.phone updated
- Pre-populated Flow: ✅ Preserves phone number → User.phone updated
```

## Components and Interfaces

### 1. Staff Invitation Acceptance Service
**File**: `src/server/services/gym/staff/invites/acceptStaffInvite.ts`

**Current Issue**: Missing phone number preservation logic in both traditional and pre-populated invitation flows.

**Required Changes**:

#### Traditional Invite Flow (Non-Pre-populated)
Add phone number preservation logic similar to member invitations:

```typescript
// Add this logic in the traditional invite flow section (around line 147)
// Update user's phone number if provided
if (invite.phone) {
  await tx.user.update({
    where: { id: targetUser!.id },
    data: { phone: invite.phone },
  });
}
```

#### Pre-populated Invite Flow
Add phone number preservation for pre-populated invites:

```typescript
// Add this logic in the pre-populated invite flow section (after Clerk ID update)
// Update phone number if provided in invitation
if (invite.phone) {
  await tx.user.update({
    where: { id: targetUser!.id },
    data: { phone: invite.phone },
  });
}
```

### 2. Member Invitation Acceptance Service
**File**: `src/server/services/gym/member/invites/acceptMemberInvite.ts`

**Current Issue**: Missing phone number preservation logic in pre-populated invitation flow.

**Required Changes**:

#### Pre-populated Invite Flow
Add phone number preservation for pre-populated member invites:

```typescript
// Add this logic in the pre-populated invite flow section (after Clerk ID update)
// Update phone number if provided in invitation
if (invite.phone) {
  await tx.user.update({
    where: { id: targetUser!.id },
    data: { phone: invite.phone },
  });
}
```

#### Traditional Invite Flow
No changes needed - phone preservation already works correctly.

### 3. Phone Number Preservation Strategy

**Preservation Rules**:
1. **All Invitation Types**: Always update user phone with invitation phone (if provided)
2. **Consistent Behavior**: Both member and staff invitations follow the same phone preservation logic
3. **Both Flow Types**: Traditional and pre-populated flows both preserve phone numbers
4. **Null/Empty Handling**: Only update phone if invitation contains a non-empty phone number
5. **Validation**: Ensure phone number format is preserved as stored in invitation

**Implementation Pattern**:
```typescript
// Standard phone preservation pattern for all invitation types and flows
const preservePhoneNumber = async (tx: PrismaTransaction, userId: string, invitePhone: string | null) => {
  if (!invitePhone) return; // No phone to preserve
  
  // Always update with invitation phone (consistent across all flows)
  await tx.user.update({
    where: { id: userId },
    data: { phone: invitePhone },
  });
};
```

**Rationale for Simplified Approach**:
- **Consistency**: Same logic for all invitation types and flows
- **Admin Intent**: If admin provided a phone number, it should be preserved
- **Simplicity**: Avoid complex conditional logic that could introduce bugs
- **Data Integrity**: Ensure phone numbers are never lost during invitation acceptance

## Data Models

### Existing Models (No Changes Required)

**StaffInvite Model**: Already contains `phone` field
```prisma
model StaffInvite {
  // ...
  phone String @db.VarChar(20) // Phone number is already stored
  // ...
}
```

**User Model**: Already contains `phone` field
```prisma
model User {
  // ...
  phone String? // Phone field exists and is optional
  // ...
}
```

**MemberInvite Model**: Already working correctly
```prisma
model MemberInvite {
  // ...
  phone String @db.VarChar(20) // Phone preservation already works
  // ...
}
```

### Data Flow

1. **Invitation Creation**: Admin provides phone number → Stored in `StaffInvite.phone`
2. **Invitation Acceptance**: Staff accepts invitation → Phone transferred to `User.phone`
3. **Profile Access**: Staff views profile → Phone number is visible and accessible

## Error Handling

### Phone Number Validation
- **Input Validation**: Use existing phone validation from invitation creation
- **Format Preservation**: Maintain phone number format as provided by admin
- **Null Handling**: Gracefully handle null/empty phone numbers without errors

### Transaction Safety
- **Atomic Updates**: Phone number updates occur within existing database transaction
- **Rollback Protection**: If phone update fails, entire invitation acceptance rolls back
- **Consistency**: Ensure phone number is updated before invitation status changes

### Error Scenarios
1. **Invalid Phone Format**: Log warning but don't fail invitation acceptance
2. **Database Constraint Violation**: Handle gracefully with appropriate error message
3. **Transaction Failure**: Ensure phone update failure doesn't leave invitation in inconsistent state

## Testing Strategy

### Unit Tests
- Test phone number preservation in traditional staff invitation flow
- Test phone number preservation in pre-populated staff invitation flow
- Test phone number preservation in traditional member invitation flow (regression)
- Test phone number preservation in pre-populated member invitation flow
- Test phone number handling when invitation has no phone number
- Test phone number handling when user already has a phone number
- Test error scenarios (invalid phone, database failures)

### Integration Tests
- Test complete staff invitation flow with phone number preservation
- Test complete member invitation flow with phone number preservation
- Test that phone numbers appear correctly in user profiles after acceptance
- Test consistency between member and staff invitation phone preservation
- Test pre-populated vs traditional invitation phone handling consistency

### Regression Tests
- Verify member invitation phone preservation still works correctly
- Verify existing staff invitation functionality remains unchanged
- Test invitation acceptance with various phone number formats
- Test invitation acceptance with null/empty phone numbers

## Implementation Approach

### Phase 1: Add Phone Preservation Logic
1. Update `acceptStaffInvite.ts` to include phone number preservation for both flows
2. Update `acceptMemberInvite.ts` to include phone number preservation for pre-populated flow
3. Ensure consistent phone preservation logic across all invitation types and flows

### Phase 2: Testing and Validation
1. Add unit tests for phone number preservation in all flows
2. Test with existing member and staff invitations to ensure no regression
3. Verify phone numbers appear in user profiles after acceptance for both invitation types

### Phase 3: Documentation and Monitoring
1. Document the phone preservation logic
2. Add logging for phone number updates during invitation acceptance
3. Monitor for any phone-related issues in production

## Security Considerations

### Data Privacy
- **Phone Number Handling**: Follow existing privacy patterns for phone number storage
- **Access Control**: Maintain existing access controls for phone number visibility
- **Audit Trail**: Log phone number updates for audit purposes

### Input Validation
- **Phone Format**: Use existing phone validation patterns
- **Sanitization**: Ensure phone numbers are properly sanitized before storage
- **Length Limits**: Respect existing database field length constraints

## Performance Impact

### Minimal Performance Impact
- **Single Additional Query**: Only one additional user update query per invitation acceptance
- **Transaction Scope**: Phone update occurs within existing transaction boundary
- **No New Database Calls**: Leverages existing database connection and transaction

### Optimization Considerations
- **Conditional Updates**: Only update phone when necessary (pre-populated flow)
- **Batch Operations**: Phone update is part of existing transaction batch
- **Index Usage**: Leverages existing user table indexes

## Backward Compatibility

### Existing Invitations
- **No Migration Required**: Existing staff invitations will work with new logic
- **Graceful Handling**: Invitations without phone numbers continue to work normally
- **No Breaking Changes**: All existing invitation acceptance flows remain functional

### API Compatibility
- **No API Changes**: No changes to invitation acceptance API endpoints
- **Response Format**: Invitation acceptance responses remain unchanged
- **Client Compatibility**: No changes required in frontend components