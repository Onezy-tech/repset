# User Access Security Implementation

## Overview
This document outlines the security implementation for user-specific pages in the gym management system. The security ensures that users can only access their own data within gyms they have permission to access.

## URL Structure
The protected routes follow this pattern:
```
/user/[gymId]/[userId]/[page]
```

Example:
```
https://47668c58e6ad.ngrok-free.app/user/cmeb3dou20004p40uthf3xady/cmeb3lj6l000np40uvm9kuspe/dashboard
```

Where:
- `cmeb3dou20004p40uthf3xady` = gymId
- `cmeb3lj6l000np40uvm9kuspe` = userId
- `dashboard` = specific page

## Security Layers

### 1. Authentication Check
- Verifies user is signed in via Clerk authentication
- Redirects to `/sign-in` if not authenticated

### 2. Pending Invitations Check
- Checks if user has any pending gym or staff invitations
- Redirects to invitation acceptance page if pending invitations exist

### 3. User Identity Verification
- Verifies that the `userId` in the URL matches the authenticated user's database ID
- Prevents users from accessing other users' pages

### 4. Gym Access Verification
- Checks that the user has a role (ADMIN, STAFF, or MEMBER) in the specified gym
- Verifies through the `UserRole` table in the database

### 5. Gym Status Verification
- Ensures the gym is in ACTIVE status
- Prevents access to suspended or closed gyms

## Implementation Details

### Security Function
The `verifyUserGymAccess` function in `/src/lib/auth.ts` handles all security checks:

```typescript
export async function verifyUserGymAccess(
  clerkUserId: string,
  gymId: string,
  targetUserId: string
): Promise<{
  isAuthorized: boolean;
  user?: any;
  userRole?: any;
  error?: string;
}>
```

### Layout-Level Security
Security is implemented at the layout level (`/src/app/user/[gymId]/[userId]/layout.tsx`) which:
- Runs security checks once for all pages under this route
- Returns 404 (notFound) for any unauthorized access attempts
- Prevents code duplication across individual pages

### Page-Level Implementation
Individual pages (like `dashboard/page.tsx`) can focus on content rendering since security is handled by the layout.

## Security Benefits

1. **Defense in Depth**: Multiple layers of security checks
2. **Principle of Least Privilege**: Users only access what they're authorized for
3. **Data Isolation**: Users cannot access other users' data
4. **Gym-Specific Access**: Users only access gyms they belong to
5. **Graceful Failure**: Returns 404 instead of errors for better UX

## Error Handling

- **Unauthorized Access**: Returns 404 (Not Found) to avoid revealing system structure
- **Invalid Sessions**: Redirects to sign-in page
- **Pending Invitations**: Redirects to invitation acceptance flow
- **Server Errors**: Logged and treated as unauthorized access

## Usage Example

To add a new protected page under a user's gym access:

1. Create the page under `/src/app/user/[gymId]/[userId]/[newpage]/page.tsx`
2. The layout will automatically handle all security checks
3. The page can access user and gym data via the `verifyUserGymAccess` function if needed

## Database Relations Used

- `User` ← `UserRole` → `Gym`: Establishes user's role in specific gyms
- `User.clerkId`: Links to Clerk authentication system
- `Gym.status`: Ensures only active gyms are accessible
- `MemberInvite` & `StaffInvite`: Handles pending invitations

## Testing Security

To test the security implementation:

1. **Valid Access**: User with proper gym role should access successfully
2. **Invalid User ID**: Changing userId in URL should return 404
3. **Invalid Gym ID**: Changing gymId to unauthorized gym should return 404
4. **Unauthenticated Access**: Should redirect to sign-in
5. **Inactive Gym**: Should return 404

## Security Considerations

- All security checks happen server-side
- No sensitive data exposed in client-side code
- Consistent error responses (404) prevent information leakage
- Logging of unauthorized access attempts for monitoring
- Regular review of user roles and gym access
