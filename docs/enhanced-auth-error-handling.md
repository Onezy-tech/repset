# Enhanced Authentication Error Handling

## Overview

This document describes the enhanced authentication error handling implemented for tRPC endpoints to ensure proper JSON responses for authentication failures and prevent HTML error pages.

## Problem Statement

The original issue was that super admin tRPC endpoints were returning 403 Forbidden errors with HTML content instead of JSON, causing client-side parsing errors like:

```
TRPCClientError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON
```

## Solution

### 1. Enhanced Security Error Middleware

The `SecurityErrorMiddleware` class has been enhanced to:

- Handle both `SecurityError` instances and generic authentication errors
- Convert non-TRPCError authentication failures to proper TRPCError instances
- Ensure all authentication errors are logged for security auditing
- Provide structured error responses

### 2. Improved Error Formatter

The `createSecurityAwareErrorFormatter` function now:

- Formats `SecurityError` instances with detailed security context
- Handles `UNAUTHORIZED` and `FORBIDDEN` TRPCErrors with structured JSON responses
- Includes proper HTTP status codes in the response data
- Maintains request ID tracking for debugging

### 3. Enhanced tRPC Configuration

The main tRPC configuration (`src/server/trpc.ts`) now:

- Prioritizes security-aware error formatting
- Provides fallback handling for authentication errors
- Ensures JSON responses for all authentication failures
- Includes user-friendly error messages

### 4. API Route Handler Improvements

The Next.js API route handler (`src/app/api/trpc/[trpc]/route.ts`) now:

- Ensures proper Content-Type headers for authentication errors
- Adds CORS headers to all responses
- Prevents HTML responses for 401/403 errors

## Error Response Structure

### Authentication Errors (UNAUTHORIZED/FORBIDDEN)

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required",
    "data": {
      "code": "UNAUTHORIZED",
      "path": "superAdmin.getPlatformPlans.getAllPlatformPlans",
      "userMessage": "Authentication required to access this resource",
      "requestId": "req-123",
      "httpStatus": 401,
      "authError": {
        "code": "UNAUTHORIZED",
        "message": "Authentication required",
        "type": "AUTHENTICATION_FAILURE",
        "timestamp": "2024-01-15T10:30:00.000Z"
      }
    }
  }
}
```

### Security Errors (Enhanced)

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Access denied",
    "data": {
      "code": "FORBIDDEN",
      "path": "superAdmin.getPlatformPlans.getAllPlatformPlans",
      "securityError": {
        "code": "INSUFFICIENT_PERMISSIONS",
        "message": "Access denied to resource",
        "requiredRole": "SUPERADMIN",
        "currentRole": "USER",
        "resourceContext": "resource-123"
      },
      "requestId": "req-123",
      "httpStatus": 403
    }
  }
}
```

## HTTP Status Code Mapping

| Error Type | HTTP Status | Description |
|------------|-------------|-------------|
| `AUTHENTICATION_REQUIRED` | 401 | User not authenticated |
| `INSUFFICIENT_PERMISSIONS` | 403 | User authenticated but lacks permissions |
| `INVALID_ROLE` | 403 | User has wrong role for operation |
| `GYM_ACCESS_DENIED` | 403 | Access denied to gym resources |
| `RESOURCE_ACCESS_DENIED` | 403 | Access denied to specific resource |
| `ROLE_EXPIRED` | 403 | User role has expired |
| `ACCOUNT_SUSPENDED` | 403 | User account is suspended |

## New Utility Functions

### `getAuthErrorHttpStatus(trpcErrorCode: string): number`

Maps tRPC error codes to appropriate HTTP status codes.

### `createAuthErrorResponse(code, message, requestId?, additionalData?)`

Creates standardized authentication error responses with proper structure.

### Enhanced Middleware Methods

- `isAuthenticationError(error)`: Detects authentication-related errors
- `createAuthenticationTRPCError(error, ctx)`: Converts generic errors to TRPCError
- `enhanceAuthenticationError(error, ctx)`: Ensures proper JSON serialization

## Security Logging

All authentication failures are now logged with:

- User ID and session information
- Request details and IP address
- Security event severity levels
- Audit trail for compliance

## Client-Side Benefits

1. **Consistent Error Handling**: All authentication errors now have the same structure
2. **Better UX**: User-friendly error messages instead of technical details
3. **Debugging Support**: Request IDs for correlating client and server logs
4. **Type Safety**: Structured error responses for TypeScript clients

## Testing

The implementation includes comprehensive tests covering:

- HTTP status code mapping
- Error response structure validation
- Security error formatting
- Authentication failure scenarios
- Client-side error handling simulation

## Usage Examples

### Client-Side Error Handling

```typescript
import { TRPCClientError } from '@trpc/client';

try {
  const result = await api.superAdmin.getPlatformPlans.getAllPlatformPlans.query();
} catch (error) {
  if (error instanceof TRPCClientError) {
    const authError = error.data?.authError;
    if (authError?.type === 'AUTHENTICATION_FAILURE') {
      // Handle authentication failure
      console.log(`Auth error: ${authError.code}`);
      console.log(`User message: ${error.data.userMessage}`);
      console.log(`Request ID: ${error.data.requestId}`);
      
      if (authError.code === 'UNAUTHORIZED') {
        // Redirect to login
      } else if (authError.code === 'FORBIDDEN') {
        // Show permission denied message
      }
    }
  }
}
```

### Server-Side Security Error Creation

```typescript
import { SecurityErrorMapper } from '@/server/services/security/securityError';

// Create authentication required error
throw SecurityErrorMapper.authenticationRequired();

// Create insufficient permissions error
throw SecurityErrorMapper.insufficientPermissions(
  'Super admin access required',
  {
    requiredRole: 'SUPERADMIN',
    currentRole: user.platformRole
  }
);
```

## Requirements Satisfied

✅ **Requirement 2.1**: JSON responses for authentication failures instead of HTML  
✅ **Requirement 2.2**: Clear error messages for debugging authentication issues  
✅ **Requirement 2.4**: Proper error boundary handling for 401/403 responses  

The enhanced error response formatting ensures that all authentication failures return structured JSON responses with appropriate HTTP status codes, eliminating the HTML response issue that was causing client-side parsing errors.