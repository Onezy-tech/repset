# Design Document

## Overview

This design standardizes staff invitation URLs to use the same pattern as member invitations (`/invitations/accept/{id}`) while maintaining all existing functionality. The current system has two separate invitation flows:

- **Member invitations**: Use `/invitations/accept/{id}` with a unified API (`email.invitations`)
- **Staff invitations**: Use `/invitations/staff/accept/{token}` with a separate API (`gym.staffInvites`)

The new design will:
1. Modify staff invitation creation to use the same ID-based system as member invitations
2. Update the unified invitation API to handle staff invitations properly
3. Remove the separate staff invitation route and API endpoints
4. Ensure staff members are redirected to the attendance page after accepting invitations

## Architecture

### Current Architecture
```
Member Invitations:
URL: /invitations/accept/{id} → email.invitations.getDetails/accept → acceptInvitation service

Staff Invitations:
URL: /invitations/staff/accept/{token} → gym.staffInvites.validateInvitationToken/acceptInvitation → acceptStaffInvite service
```

### New Architecture
```
All Invitations:
URL: /invitations/accept/{id} → email.invitations.getDetails/accept → acceptInvitation service
                                                                    ↓
                                                    (detects invitation type automatically)
                                                                    ↓
                                            Member: acceptMemberInvite → member dashboard
                                            Staff: acceptStaffInvite → attendance page
```

## Components and Interfaces

### 1. Staff Invitation Creation Service
**File**: `src/server/services/gym/staff/invites/createStaffInvite.ts`

**Changes Required**:
- Remove token generation logic
- Use the same ID-based system as member invitations
- Update URL generation to use `/invitations/accept/{id}` format

**Current**:
```typescript
const token = generateInvitationToken();
const invitationLink = `${process.env.NEXTAUTH_URL}/invitations/staff/accept/${token}`;
```

**New**:
```typescript
// Remove token field, use ID directly
const invitationLink = `${process.env.NEXTAUTH_URL}/invitations/accept/${result.staffInvite.id}`;
```

### 2. Unified Invitation Details Service
**File**: `src/server/services/invitation/getInvitationDetails.ts`

**Current Behavior**: Already handles both member and staff invitations by checking both tables

**Enhancement Required**: 
- Ensure staff invitation details include all necessary fields for the UI
- Add proper role type mapping for staff invitations

### 3. Unified Invitation Acceptance Service
**File**: `src/server/services/invitation/acceptInvitation.ts`

**Current Behavior**: Already handles both invitation types

**Enhancement Required**:
- Update redirect URL logic for staff invitations to point to attendance page
- Ensure proper role-based routing

**Current**:
```typescript
const result = await acceptStaffInvite({ inviteId, clerkUserId });
return {
  gymName: result.gymName,
  role: result.role,
  redirectUrl: result.redirectUrl, // Currently points to staff dashboard
  // ...
};
```

**New**:
```typescript
const result = await acceptStaffInvite({ inviteId, clerkUserId });
return {
  gymName: result.gymName,
  role: result.role,
  redirectUrl: `/${result.gymId}/staff/attendance`, // Point to attendance page
  // ...
};
```

### 4. Staff Invitation Acceptance Service
**File**: `src/server/services/gym/staff/invites/acceptStaffInvite.ts`

**Changes Required**:
- Update redirect URL to point to attendance page instead of dashboard
- Remove token-based logic if any

### 5. Frontend Components
**Files**: 
- `src/components/admin/dashboard/modals/InviteStaffModal.tsx`
- `src/components/admin/management/staff/StaffTable.tsx`
- `src/components/admin/management/staff/EnhancedStaffProfileDrawer.tsx`

**Changes Required**:
- Update URL generation from `/invitations/staff/accept/{token}` to `/invitations/accept/{id}`
- Remove token-based logic
- Use invitation ID directly

**Current**:
```typescript
const invitationUrl = `${window.location.origin}/invitations/staff/accept/${token}`;
```

**New**:
```typescript
const invitationUrl = `${window.location.origin}/invitations/accept/${inviteId}`;
```

## Data Models

### Staff Invitation Model
**Current Schema** (in `prisma/schema.prisma`):
```prisma
model StaffInvite {
  id          String @id @default(cuid())
  token       String @unique  // This field will be removed
  // ... other fields
}
```

**New Schema**:
```prisma
model StaffInvite {
  id          String @id @default(cuid())
  // token field removed - use ID directly
  // ... other fields remain the same
}
```

### Database Migration
A database migration will be needed to:
1. Remove the `token` field from the `StaffInvite` table
2. Update any existing staff invitations to work with the new system

## Error Handling

### Invitation Not Found
- Both member and staff invitation lookups will be performed
- Consistent error messages regardless of invitation type
- Proper HTTP status codes (404 for not found, 410 for expired)

### Authentication Errors
- Redirect to sign-in page with proper return URL
- Maintain invitation context during authentication flow

### Role-Based Errors
- Staff-specific error messages when appropriate
- Proper validation of staff invitation acceptance

## Testing Strategy

### Unit Tests
- Test unified invitation service with both member and staff invitations
- Test URL generation in staff invitation creation
- Test redirect logic in acceptance service

### Integration Tests
- Test complete staff invitation flow from creation to acceptance
- Test backward compatibility during transition period
- Test error scenarios (expired, already accepted, etc.)

### End-to-End Tests
- Test staff invitation email contains correct URL
- Test staff member can accept invitation and reach attendance page
- Test admin can copy correct invitation URL from interface

## Migration Strategy

### Phase 1: Update Backend Services
1. Modify staff invitation creation to use ID-based URLs
2. Update acceptance service redirect logic
3. Ensure unified API handles staff invitations properly

### Phase 2: Update Frontend Components
1. Update all staff invitation URL generation
2. Remove token-based logic from admin interfaces
3. Update any hardcoded URLs

### Phase 3: Remove Old Route
1. Delete `/invitations/staff/accept/[token]` route
2. Remove staff-specific API endpoints that are no longer needed
3. Clean up unused imports and services

### Phase 4: Database Cleanup
1. Create migration to remove token field
2. Update any existing staff invitations if needed
3. Verify all staff invitations work with new system

## Security Considerations

### URL Security
- Staff invitation IDs are CUIDs, providing same security as member invitations
- No reduction in security by removing token-based system
- Invitation IDs are still unguessable and unique

### Access Control
- Same authentication requirements as current system
- Proper role validation during acceptance
- Gym-level access control maintained

## Performance Impact

### Positive Impacts
- Reduced code duplication
- Single route handling all invitations
- Simplified maintenance

### Neutral Impacts
- No significant performance changes expected
- Database queries remain similar
- API response times unchanged