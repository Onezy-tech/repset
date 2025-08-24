# Gym Security Implementation

This document outlines the comprehensive security system implemented to control access to gym features based on approval status.

## Overview

The security system ensures that only gyms with `ACTIVE` status can be accessed by users, while gyms with other statuses (`PENDING_APPROVAL`, `SUSPENDED`, `CLOSED`) are redirected to appropriate informational pages.

## Components

### 1. Core Security Utilities (`src/lib/gym-security.ts`)

**Functions:**
- `checkGymAccess(gymId)` - Checks if a gym is accessible based on its status
- `requireApprovedGym(gymId)` - Throws error if gym is not approved (for tRPC middleware)
- `checkUserGymPermission(userId, gymId)` - Verifies user membership in a gym

### 2. tRPC Middleware (`src/server/trpc.ts`)

**New Procedures:**
- `gymProcedure` - Ensures gym is approved before allowing access
- `gymMemberProcedure` - Ensures both gym approval and user membership

**Usage:**
```typescript
// Use gymProcedure for gym-related operations
export const getGymDetails = gymProcedure
  .input(z.object({ gymId: z.string() }))
  .query(async ({ ctx, input }) => {
    // ctx.gym contains approved gym info
    // Your logic here
  });

// Use gymMemberProcedure for member-specific operations
export const getMemberData = gymMemberProcedure
  .input(z.object({ gymId: z.string() }))
  .query(async ({ ctx, input }) => {
    // ctx.gym contains approved gym info
    // ctx.gymRole contains user's role in the gym
    // Your logic here
  });
```

### 3. Next.js Middleware (`src/middleware.ts`)

**Route Protection:**
- Automatically checks gym status for routes matching `/:gymId/admin/*`, `/:gymId/member/*`, `/:gymId/staff/*`
- Redirects to appropriate status pages based on gym status
- Excludes API routes and status pages from checks

### 4. Status Pages

**Pages Created:**
- `/gym/pending` - For gyms with `PENDING_APPROVAL` status
- `/gym/suspended` - For gyms with `SUSPENDED` status  
- `/gym/closed` - For gyms with `CLOSED` status

**Features:**
- Display gym name from URL parameters
- User-friendly explanations for each status
- Action buttons to explore other gyms or contact support
- Support contact information

### 5. React Components

**GymAccessGuard (`src/components/gym/GymAccessGuard.tsx`):**
- Client-side component that verifies gym access
- Shows loading states and handles redirections
- Used in gym layouts to protect entire sections

**GymStatusBanner (`src/components/gym/GymStatusBanner.tsx`):**
- Displays status information for non-active gyms
- Color-coded alerts based on gym status
- Can be used in admin interfaces

### 6. Custom Hooks

**useGymAccess (`src/hooks/useGymAccess.ts`):**
- React hook for checking gym access status
- Handles automatic redirections
- Provides loading and error states

**useGymStatus:**
- Variant of useGymAccess without automatic redirection
- Useful for displaying status information

## Implementation Examples

### Protecting a tRPC Router

```typescript
// Before (no security)
export const memberRouter = router({
  getProfile: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Anyone could access any gym
    }),
});

// After (with security)
export const memberRouter = router({
  getProfile: gymMemberProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Only approved gym members can access
      // ctx.gym contains verified gym info
      // ctx.gymRole contains user's role
    }),
});
```

### Protecting a Page Layout

```typescript
// src/app/[gymId]/member/layout.tsx
export default function MemberLayout({ 
  children, 
  params 
}: { 
  children: React.ReactNode;
  params: { gymId: string };
}) {
  return (
    <GymAccessGuard gymId={params.gymId}>
      {children}
    </GymAccessGuard>
  );
}
```

### Using the Status Hook

```typescript
function GymDashboard({ gymId }: { gymId: string }) {
  const { isLoading, hasAccess, gymStatus, gymName } = useGymStatus(gymId);
  
  if (isLoading) return <LoadingSpinner />;
  
  return (
    <div>
      <GymStatusBanner status={gymStatus} gymName={gymName} />
      {hasAccess && <GymContent />}
    </div>
  );
}
```

## Security Flow

1. **Route Access**: User navigates to `/:gymId/admin/dashboard`
2. **Middleware Check**: Next.js middleware extracts `gymId` and calls `checkGymAccess()`
3. **Status Verification**: System checks gym status in database
4. **Redirection**: If not `ACTIVE`, redirects to appropriate status page
5. **Component Guard**: If route passes middleware, `GymAccessGuard` performs additional client-side verification
6. **API Protection**: tRPC procedures use `gymProcedure` or `gymMemberProcedure` for server-side protection

## Status Definitions

- **ACTIVE**: Gym is fully operational and accessible
- **PENDING_APPROVAL**: Gym registration submitted but not yet approved
- **SUSPENDED**: Gym temporarily suspended due to policy violations or payment issues
- **CLOSED**: Gym permanently closed and no longer operating

## Error Handling

- **Network Errors**: Graceful fallback to pending page
- **Invalid Gym ID**: Redirect to appropriate error page
- **Database Errors**: Logged with request context for debugging
- **Permission Errors**: Clear error messages with suggested actions

## Performance Considerations

- **Caching**: Gym status checks can be cached for short periods
- **Database Queries**: Optimized queries with proper indexes
- **Middleware Efficiency**: Minimal database calls in middleware
- **Client-side Checks**: Debounced to prevent excessive API calls

## Testing

To test the security system:

1. Create gyms with different statuses in your database
2. Navigate to gym-specific routes
3. Verify appropriate redirections occur
4. Test API endpoints with different gym statuses
5. Ensure error handling works correctly

## Future Enhancements

- **Role-based Access**: Different access levels for ADMIN, STAFF, MEMBER roles
- **Time-based Restrictions**: Temporary suspensions with automatic reactivation
- **Audit Logging**: Track access attempts and security events
- **Rate Limiting**: Prevent abuse of status checking endpoints