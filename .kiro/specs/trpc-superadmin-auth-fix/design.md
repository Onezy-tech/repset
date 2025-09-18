# Design Document

## Overview

The tRPC authentication issue stems from a mismatch between the client-side expectation of authenticated super admin endpoints and the server-side implementation using public procedures. The `superAdmin.getPlatformPlans.getAllPlatformPlans` endpoint is currently implemented with `publicProcedure` instead of `superAdminProcedure`, causing authentication failures and 403 Forbidden responses with HTML content instead of JSON.

## Architecture

### Current State Analysis

1. **Client Side**: The frontend is calling `superAdmin.getPlatformPlans.getAllPlatformPlans` expecting it to be an authenticated super admin endpoint
2. **Server Side**: The endpoint is implemented using `publicProcedure` which doesn't enforce authentication
3. **Authentication Flow**: The tRPC context creation properly handles Clerk authentication and user resolution
4. **Middleware**: Super admin procedures use `superAdminProcedure` which includes proper authentication and role validation

### Root Cause

The primary issue is in `/src/server/api/routers/superAdmin/plans/getPlatformPlans.ts` where the endpoint uses `publicProcedure` instead of the appropriate authenticated procedure.

## Components and Interfaces

### 1. Authentication Procedure Selection

**Current Implementation:**
```typescript
export const getPlatformPlansRouter = router({
    getAllPlatformPlans: publicProcedure.query(async ({ ctx }) => {
        const plans = await findPlatformPlans(ctx);
        return { plans };
    }),
});
```

**Required Implementation:**
```typescript
export const getPlatformPlansRouter = router({
    getAllPlatformPlans: superAdminProcedure.query(async ({ ctx }) => {
        const plans = await findPlatformPlans(ctx);
        return { plans };
    }),
});
```

### 2. Procedure Hierarchy

The system has the following procedure hierarchy:
- `publicProcedure`: No authentication required
- `protectedProcedure`: Basic authentication required
- `superAdminProcedure`: Super admin role and authentication required
- `secureSuperAdminProcedure`: Enhanced security for sensitive operations

### 3. Authentication Middleware Chain

For super admin procedures, the middleware chain includes:
1. `protectedProcedure` (base authentication)
2. `securePermissionMiddleware` (permission validation)
3. `requireDashboardContext` (dashboard context validation)
4. `requireSuperAdminRole` (role-specific validation)

### 4. Error Handling Integration

The security middleware provides:
- Structured JSON error responses
- Security event logging
- Proper HTTP status codes (401/403)
- Request ID tracking for debugging

## Data Models

### Context Structure
```typescript
interface Context {
  auth: {
    userId: string | null;
    sessionId: string | null;
  };
  user: {
    id: string;
    clerkId: string;
    platformRoles: PlatformRole;
  } | null;
  prisma: PrismaClient;
  requestId: string;
}
```

### Platform Role Hierarchy
```typescript
enum PlatformRole {
  SUPERADMIN = "SUPERADMIN",
  ADMIN = "ADMIN", 
  USER = "USER"
}
```

## Error Handling

### Current Error Behavior
- 403 Forbidden with HTML content
- Client receives `TRPCClientError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON`
- No structured error information

### Improved Error Handling
1. **Authentication Errors**: Return 401 with structured JSON
2. **Authorization Errors**: Return 403 with structured JSON including role requirements
3. **Security Logging**: Log all authentication failures for audit purposes
4. **Client-Friendly Messages**: Provide clear error messages for debugging

### Error Response Structure
```typescript
interface SecurityErrorResponse {
  code: SecurityErrorCode;
  message: string;
  requiredRole?: PlatformRole;
  currentRole?: PlatformRole;
  requestId: string;
}
```

## Testing Strategy

### 1. Unit Tests
- Test procedure authentication requirements
- Verify role-based access control
- Test error response formats
- Validate security middleware behavior

### 2. Integration Tests
- Test complete authentication flow
- Verify tRPC client-server communication
- Test error handling end-to-end
- Validate security logging

### 3. Security Tests
- Test unauthorized access attempts
- Verify role escalation prevention
- Test session validation
- Validate audit logging

### 4. Test Scenarios

**Authentication Tests:**
- Valid super admin user accessing endpoint
- Non-authenticated user accessing endpoint
- Authenticated non-super admin user accessing endpoint
- Expired session accessing endpoint

**Error Handling Tests:**
- Verify JSON error responses (not HTML)
- Test error message clarity
- Validate HTTP status codes
- Test request ID inclusion

**Role Validation Tests:**
- Super admin role validation
- Role hierarchy enforcement
- Permission inheritance testing

## Implementation Approach

### Phase 1: Fix Immediate Issue
1. Update `getAllPlatformPlans` to use `superAdminProcedure`
2. Verify other super admin endpoints use correct procedures
3. Test authentication flow

### Phase 2: Enhance Error Handling
1. Improve error response formatting
2. Add comprehensive security logging
3. Enhance client-side error handling

### Phase 3: Security Hardening
1. Add rate limiting for authentication failures
2. Implement session validation improvements
3. Add comprehensive audit logging

## Security Considerations

### Authentication Security
- Proper session validation
- Role-based access control enforcement
- Audit logging for security events
- Protection against role escalation

### Error Information Disclosure
- Avoid exposing sensitive system information in errors
- Provide helpful debugging information for authorized users
- Log detailed security events for audit purposes

### Session Management
- Validate session integrity
- Handle session expiration gracefully
- Prevent session fixation attacks