# Client-Side Authentication Error Handling Implementation

## Overview

This document describes the implementation of enhanced client-side error handling for tRPC authentication failures, addressing Requirements 2.2 and 2.4 from the specification.

## Features Implemented

### 1. Authentication-Specific Error Handler (`auth-error-handler.ts`)

- **Enhanced Error Information Extraction**: Extracts detailed authentication error information from tRPC errors
- **User-Friendly Messages**: Provides specific, actionable error messages for different authentication scenarios
- **Role-Based Error Messages**: Customizes error messages based on required vs. current user roles
- **Retry Logic**: Implements smart retry logic that never retries authentication/authorization errors
- **Redirect Handling**: Automatically redirects to sign-in page for 401 errors

### 2. Authentication Error Boundary (`auth-error-boundary.tsx`)

- **Specialized Error UI**: Provides different UI components for 401 vs 403 errors
- **Action Buttons**: Includes appropriate action buttons (Sign In, Try Again, Refresh)
- **Role Information Display**: Shows required vs. current role information for debugging
- **Development Mode**: Enhanced error details in development environment

### 3. Enhanced tRPC Error Handler Hook (`useTRPCErrorHandler.ts`)

- **Query Configuration**: `createAuthAwareQueryConfig` with authentication-aware retry logic
- **Mutation Configuration**: `createAuthAwareMutationConfig` with specialized error handling
- **Hook Integration**: Easy-to-use hooks for components that need authentication error handling

### 4. Updated tRPC Provider

- **Enhanced Retry Logic**: Integrated authentication-aware retry logic into the global tRPC configuration
- **Better Error Handling**: Improved error handling at the provider level

## Usage Examples

### Basic Usage with Hook

```typescript
import { useTRPCErrorHandler } from '@/hooks/useTRPCErrorHandler';

function MyComponent() {
  const { handleError } = useTRPCErrorHandler({
    operation: 'superAdmin.getPlatformPlans.getAllPlatformPlans',
    onAuthError: (authErrorInfo) => {
      console.log('Auth error:', authErrorInfo);
    },
  });

  const { data, error } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery();

  if (error) {
    handleError(error);
  }

  return <div>{/* component content */}</div>;
}
```

### Query with Authentication-Aware Configuration

```typescript
import { createAuthAwareQueryConfig } from '@/hooks/useTRPCErrorHandler';

function MyComponent() {
  const { data, error } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery(
    undefined,
    createAuthAwareQueryConfig('superAdmin.getPlatformPlans.getAllPlatformPlans', {
      onAuthError: (authErrorInfo) => {
        // Handle authentication errors
      },
    })
  );

  return <div>{/* component content */}</div>;
}
```

### Component with Error Boundary

```typescript
import { AuthErrorBoundary } from '@/lib/errors/auth-error-boundary';

function MyApp() {
  return (
    <AuthErrorBoundary
      onAuthError={(authErrorInfo) => {
        console.log('Boundary caught auth error:', authErrorInfo);
      }}
    >
      <MyComponent />
    </AuthErrorBoundary>
  );
}
```

## Error Message Examples

### 401 Unauthorized Errors
- **Default**: "You need to be logged in to access this feature. Please sign in and try again."
- **With Action**: Shows "Sign In" button that redirects to `/sign-in`

### 403 Forbidden Errors
- **Super Admin Required**: "This feature requires super admin privileges. Contact your administrator if you believe this is an error."
- **Admin Required**: "This feature requires admin privileges. Contact your gym administrator for access."
- **Staff Required**: "This feature requires staff privileges. Contact your gym administrator for access."
- **Generic**: "You do not have permission to access this feature. Contact your administrator if you believe this is an error."

## Testing

### Unit Tests
- `src/lib/errors/__tests__/auth-error-handler.test.ts`: Tests for authentication error handling logic
- `src/hooks/__tests__/useTRPCErrorHandler.test.tsx`: Tests for tRPC error handler hooks

### Integration Testing
- Example component: `src/components/admin/SuperAdminErrorExample.tsx` demonstrates the error handling in action

## Benefits

1. **Better User Experience**: Users get clear, actionable error messages instead of generic errors
2. **Reduced Support Burden**: Clear error messages reduce confusion and support requests
3. **Enhanced Security**: Proper handling of authentication errors without exposing sensitive information
4. **Developer Experience**: Easy-to-use hooks and components for consistent error handling
5. **Debugging**: Enhanced error information and request IDs for easier troubleshooting

## Requirements Satisfied

- **Requirement 2.2**: Enhanced error response formatting for authentication failures with proper JSON responses and clear error messages
- **Requirement 2.4**: User-friendly error messages for authentication issues with appropriate HTTP status codes and actionable guidance

## Files Created/Modified

### New Files
- `src/lib/errors/auth-error-handler.ts`
- `src/lib/errors/auth-error-boundary.tsx`
- `src/hooks/useTRPCErrorHandler.ts`
- `src/components/admin/SuperAdminErrorExample.tsx`
- `src/lib/errors/__tests__/auth-error-handler.test.ts`
- `src/hooks/__tests__/useTRPCErrorHandler.test.tsx`

### Modified Files
- `src/lib/errors/index.ts` - Added exports for new authentication error handling
- `src/lib/errors/client-error-handler.ts` - Integrated authentication error handling
- `src/trpc/provider.tsx` - Enhanced retry logic with authentication awareness
- `src/hooks/useSubscription.ts` - Updated to use new authentication-aware configurations

## Future Enhancements

1. **Rate Limiting**: Add rate limiting for authentication failures
2. **Analytics**: Track authentication error patterns for insights
3. **Customization**: Allow per-component customization of error messages
4. **Internationalization**: Support for multiple languages in error messages