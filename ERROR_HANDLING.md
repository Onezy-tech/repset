# Centralized Error Handling System

This document describes the comprehensive error handling system implemented in the RepSet application for improved security, maintainability, and user experience.

## Overview

The error handling system provides:
- **Centralized error types and codes** for consistent error classification
- **Secure error sanitization** to prevent sensitive information leakage
- **Structured error logging** with context and request tracking
- **Client-side error boundaries** for graceful UI error handling
- **Enhanced tRPC error handling** with better error formatting
- **API wrapper functions** for consistent error responses

## Architecture

### Error Types (`src/lib/errors/error-types.ts`)

Defines standardized error codes and messages:

```typescript
enum ErrorCode {
  UNAUTHORIZED = "UNAUTHORIZED",
  VALIDATION_ERROR = "VALIDATION_ERROR",
  DATABASE_ERROR = "DATABASE_ERROR",
  // ... more codes
}
```

### Error Classes (`src/lib/errors/error-classes.ts`)

Custom error classes extending base Error:

```typescript
class BaseError extends Error implements AppError {
  code: ErrorCode;
  userMessage?: string;
  severity: ErrorSeverity;
  context?: Record<string, any>;
  // ... additional properties
}
```

### Error Handler (`src/lib/errors/error-handler.ts`)

Core error processing functions:
- `normalizeError()` - Converts any error to BaseError
- `sanitizeErrorMessage()` - Removes sensitive information
- `logError()` - Structured error logging
- `withErrorHandling()` - Async operation wrapper

### Client Error Handling (`src/lib/errors/client-error-handler.ts`)

React hooks and utilities:
- `useErrorHandler()` - General error handling hook
- `useFormErrorHandler()` - Form-specific error handling
- `useAsyncError()` - Async operation error handling

### Error Boundary (`src/lib/errors/error-boundary.tsx`)

React error boundary component for graceful error UI:

```typescript
<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>
```

## Usage Examples

### Server-side (tRPC)

```typescript
// Using enhanced error handling in tRPC procedures
export const createUser = protectedProcedure
  .input(createUserSchema)
  .mutation(async ({ ctx, input }) => {
    return await withServerErrorHandling(async () => {
      // Your logic here
      if (!input.email) {
        throw new ValidationError("Email is required");
      }
      
      return await ctx.prisma.user.create({ data: input });
    }, {
      requestId: ctx.requestId,
      userId: ctx.user?.id,
      path: "user.create",
    });
  });
```

### Client-side (React)

```typescript
// Using error handling in components
function MyComponent() {
  const { handleFormError } = useFormErrorHandler();
  
  const mutation = api.user.create.useMutation({
    onError: (error) => handleFormError(error, setError)
  });
  
  return (
    <ErrorBoundary>
      {/* Your component content */}
    </ErrorBoundary>
  );
}
```

### API Routes

```typescript
// Using API wrapper for consistent error handling
export const POST = withApiErrorHandling(async (req: NextRequest) => {
  // Your API logic here
  const data = await req.json();
  
  if (!data.required_field) {
    throw new ValidationError("Required field missing");
  }
  
  return { success: true, data: processedData };
});
```

## Security Features

### 1. Information Sanitization

Automatically removes sensitive patterns from error messages:
- Passwords, secrets, tokens
- File paths and connection strings
- Environment variables

### 2. Context-aware Logging

Logs include structured context without sensitive data:
```json
{
  "code": "DATABASE_ERROR",
  "severity": "HIGH",
  "requestId": "req_1234567890_abc123",
  "userId": "user_123",
  "path": "/api/users",
  "context": { "operation": "create" }
}
```

### 3. User-safe Error Messages

Different messages for users vs. logs:
- **Log**: "Connection to database failed: host unreachable"
- **User**: "We're experiencing technical difficulties. Please try again later."

### 4. Request Tracking

Each request gets a unique ID for correlation across logs:
- Helps with debugging
- Enables request tracing
- Facilitates monitoring

## Error Codes and Responses

### Authentication & Authorization
- `UNAUTHORIZED` - User not logged in
- `FORBIDDEN` - Insufficient permissions
- `INVALID_TOKEN` - Token expired/invalid
- `SESSION_EXPIRED` - Session timeout

### Validation
- `VALIDATION_ERROR` - Input validation failed
- `INVALID_INPUT` - Malformed input
- `MISSING_REQUIRED_FIELD` - Required field missing

### Resources
- `NOT_FOUND` - Resource doesn't exist
- `ALREADY_EXISTS` - Duplicate resource
- `CONFLICT` - Resource conflict

### Database
- `DATABASE_ERROR` - General DB error
- `CONNECTION_ERROR` - DB connection failed
- `CONSTRAINT_VIOLATION` - DB constraint failed

### External Services
- `EXTERNAL_SERVICE_ERROR` - Third-party service error
- `WEBHOOK_ERROR` - Webhook processing failed
- `EMAIL_SERVICE_ERROR` - Email sending failed

### Security & Rate Limiting
- `RATE_LIMIT_EXCEEDED` - Too many requests
- `SUSPICIOUS_ACTIVITY` - Security concern detected

### General
- `INTERNAL_ERROR` - Unknown server error
- `TIMEOUT` - Operation timeout
- `MAINTENANCE_MODE` - System maintenance

## Configuration

### Environment Variables

```env
# Error handling configuration
NODE_ENV=production                    # Controls error detail exposure
LOG_LEVEL=info                        # Logging level
ENABLE_ERROR_MONITORING=true          # Enable external monitoring
```

### Error Severity Levels

- **LOW** - User errors, validation failures
- **MEDIUM** - Business logic errors, external service failures
- **HIGH** - Database errors, authentication failures
- **CRITICAL** - System failures, security breaches

## Integration with Monitoring

The system is designed to integrate with monitoring services:

```typescript
// In production, critical errors can be sent to monitoring
if (error.severity === ErrorSeverity.CRITICAL && process.env.NODE_ENV === 'production') {
  // Send to Sentry, DataDog, etc.
  await sendToMonitoringService(error);
}
```

## Best Practices

### 1. Use Specific Error Types
```typescript
// ✅ Good
throw new ValidationError("Email format invalid");

// ❌ Avoid
throw new Error("Invalid email");
```

### 2. Provide Context
```typescript
// ✅ Good
throw new DatabaseError("User creation failed", {
  context: { email: user.email, operation: "create" },
  cause: originalError
});
```

### 3. Handle Errors at Boundaries
```typescript
// ✅ Wrap components in error boundaries
<ErrorBoundary>
  <UserDashboard />
</ErrorBoundary>

// ✅ Handle errors in mutations
const mutation = api.user.create.useMutation({
  onError: handleFormError
});
```

### 4. Log with Appropriate Severity
```typescript
// ✅ Use appropriate severity levels
throw new BaseError(ErrorCode.DATABASE_ERROR, message, {
  severity: ErrorSeverity.HIGH  // Database errors are high severity
});
```

## Testing Error Handling

### Unit Tests
```typescript
describe('Error Handling', () => {
  it('should normalize Prisma errors', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      { code: 'P2002', clientVersion: '4.0.0' }
    );
    
    const normalized = normalizeError(prismaError);
    expect(normalized.code).toBe(ErrorCode.CONFLICT);
  });
});
```

### Integration Tests
```typescript
it('should handle API errors gracefully', async () => {
  const response = await fetch('/api/test-error');
  const data = await response.json();
  
  expect(data.success).toBe(false);
  expect(data.error.code).toBe('VALIDATION_ERROR');
  expect(data.error.message).not.toContain('password');
});
```

## Migration Guide

### Updating Existing Code

1. **Replace manual error handling**:
   ```typescript
   // Before
   try {
     await operation();
   } catch (error) {
     console.error(error);
     return NextResponse.json({ error: error.message }, { status: 500 });
   }
   
   // After
   export const POST = withApiErrorHandling(async (req) => {
     return await operation();
   });
   ```

2. **Update tRPC procedures**:
   ```typescript
   // Before
   import { router, protectedProcedure } from "../../../trpc";
   
   // After
   import { router, protectedProcedure } from "../../../trpc-enhanced";
   ```

3. **Add error boundaries**:
   ```typescript
   // Wrap main sections in error boundaries
   <ErrorBoundary>
     <MainContent />
   </ErrorBoundary>
   ```

## Monitoring and Alerting

The error handling system supports integration with monitoring services:

- **Request tracking** - Unique IDs for correlation
- **Structured logging** - JSON format for easy parsing
- **Error severity** - For alert prioritization
- **Context preservation** - Rich debugging information
- **Security-aware** - No sensitive data in logs

## Future Enhancements

- **Rate limiting** per error type
- **Error recovery strategies** for specific error types
- **User notification preferences** for different error severities
- **Error analytics dashboard** for error pattern analysis
- **Automated error classification** using ML for unknown errors
