# Staff Management Error Handling System

This comprehensive error handling system provides robust error management, validation, monitoring, and user feedback for the staff management module.

## Overview

The error handling system consists of several interconnected components:

1. **Custom Error Types** - Specific error classes for different domains
2. **Validation Schemas** - Comprehensive input validation using Zod
3. **Error Boundaries** - React components for graceful error handling
4. **Error Middleware** - tRPC middleware for API error handling
5. **Error Monitoring** - Real-time error tracking and alerting
6. **User Feedback** - User-friendly error messages and recovery suggestions

## Components

### 1. Custom Error Types (`/types/staff-errors.ts`)

Defines specific error classes for different staff management domains:

```typescript
// Staff Management Errors
throw new StaffManagementError(
    'Staff member not found',
    StaffErrorCode.STAFF_NOT_FOUND,
    { staffId: '123' }
);

// Attendance Errors
throw new AttendanceError(
    'Already checked in for today',
    AttendanceErrorCode.DUPLICATE_CHECK_IN,
    { date: '2024-01-01' }
);

// Payroll Errors
throw new PayrollError(
    'Payroll calculation failed',
    PayrollErrorCode.CALCULATION_FAILED,
    { staffId: '123', period: '2024-01' }
);

// Validation Errors
throw new ValidationError(
    'Invalid email format',
    'email',
    ValidationErrorCode.INVALID_EMAIL,
    { value: 'invalid@' }
);

// Permission Errors
throw new PermissionError(
    'Access denied',
    PermissionErrorCode.ACCESS_DENIED,
    'admin',
    { userId: '123' }
);
```

### 2. Validation Schemas (`/lib/validation/staff-validation.ts`)

Comprehensive Zod schemas for all staff management operations:

```typescript
import {
    createStaffProfileSchema,
    updateStaffProfileSchema,
    leaveRequestSchema,
    payrollCalculationSchema
} from '@/lib/validation/staff-validation';

// Validate staff profile creation
const result = createStaffProfileSchema.safeParse(input);
if (!result.success) {
    throw new ValidationError(
        'Invalid staff profile data',
        'form',
        ValidationErrorCode.CUSTOM_VALIDATION,
        { zodErrors: result.error.errors }
    );
}
```

### 3. Error Boundaries (`/components/ui/error-boundaries/StaffErrorBoundary.tsx`)

React error boundaries for graceful UI error handling:

```tsx
import {
    StaffTableErrorBoundary,
    StaffInvitationModalErrorBoundary,
    AttendanceTrackingErrorBoundary,
    PayrollManagementErrorBoundary
} from '@/components/ui/error-boundaries/StaffErrorBoundary';

// Wrap components with appropriate error boundaries
<StaffTableErrorBoundary>
    <StaffTable />
</StaffTableErrorBoundary>

<AttendanceTrackingErrorBoundary>
    <AttendanceTracker />
</AttendanceTrackingErrorBoundary>
```

### 4. Error Middleware (`/server/middleware/staffErrorMiddleware.ts`)

tRPC middleware for API error handling:

```typescript
import { staffErrorMiddleware, createStaffProcedure } from '@/server/middleware/staffErrorMiddleware';

// Use in tRPC procedures
export const staffRouter = router({
    createStaff: createStaffProcedure('createStaff')
        .input(createStaffProfileSchema)
        .mutation(async ({ ctx, input }) => {
            // Your implementation
        })
});
```

### 5. Error Monitoring (`/lib/monitoring/staffErrorMonitoring.ts`)

Real-time error monitoring and alerting:

```typescript
import { logStaffError, getStaffErrorStats } from '@/lib/monitoring/staffErrorMonitoring';

// Log errors with context
logStaffError(error, {
    operationName: 'createStaff',
    userId: 'user-123',
    gymId: 'gym-456',
    duration: 1500
});

// Get error statistics
const stats = getStaffErrorStats(60); // Last 60 minutes
console.log(`Total errors: ${stats.totalErrors}`);
```

### 6. User Feedback (`/lib/feedback/staffErrorFeedback.ts`)

User-friendly error messages and recovery suggestions:

```typescript
import {
    getStaffErrorFeedback,
    formatErrorForToast,
    getErrorRecoveryHelp
} from '@/lib/feedback/staffErrorFeedback';

// Get user-friendly error feedback
const feedback = getStaffErrorFeedback(error);
console.log(feedback.title); // "Staff Member Not Found"
console.log(feedback.suggestions); // ["Check if the staff member ID is correct", ...]

// Format for toast notification
const toast = formatErrorForToast(error);
showToast(toast);

// Get recovery help
const recovery = getErrorRecoveryHelp(error);
if (recovery.canRetry) {
    showRetryButton();
}
```

## Usage Examples

### Basic Error Handling in Services

```typescript
import { StaffManagementError, StaffErrorCode } from '@/types/staff-errors';
import { logStaffError } from '@/lib/monitoring/staffErrorMonitoring';

export async function getStaffProfile(staffId: string) {
    try {
        const staff = await prisma.staffProfile.findUnique({
            where: { id: staffId }
        });
        
        if (!staff) {
            throw new StaffManagementError(
                'Staff member not found',
                StaffErrorCode.STAFF_NOT_FOUND,
                { staffId }
            );
        }
        
        return staff;
    } catch (error) {
        logStaffError(error as Error, {
            operationName: 'getStaffProfile',
            staffId
        });
        throw error;
    }
}
```

### Validation in API Endpoints

```typescript
import { createStaffProfileSchema } from '@/lib/validation/staff-validation';
import { ValidationError, ValidationErrorCode } from '@/types/staff-errors';

export const createStaffProfile = createStaffProcedure('createStaffProfile')
    .input(createStaffProfileSchema)
    .mutation(async ({ ctx, input }) => {
        // Input is automatically validated by the schema
        // If validation fails, a ValidationError is thrown
        
        try {
            const staff = await createEnhancedStaffProfile(ctx, input);
            return staff;
        } catch (error) {
            // Error is automatically logged and formatted by middleware
            throw error;
        }
    });
```

### Error Handling in React Components

```tsx
import { useStaffErrorHandler } from '@/components/ui/error-boundaries/StaffErrorBoundary';
import { getStaffErrorFeedback, formatErrorForToast } from '@/lib/feedback/staffErrorFeedback';

function StaffManagementComponent() {
    const { handleError } = useStaffErrorHandler();
    
    const handleCreateStaff = async (data: StaffData) => {
        try {
            await createStaff(data);
            showSuccessToast('Staff member created successfully');
        } catch (error) {
            handleError(error as Error, { operation: 'createStaff' });
            
            const toast = formatErrorForToast(error as Error);
            showErrorToast(toast);
        }
    };
    
    return (
        <StaffTableErrorBoundary>
            <StaffForm onSubmit={handleCreateStaff} />
        </StaffTableErrorBoundary>
    );
}
```

### Error Monitoring and Alerting

```typescript
import { StaffErrorMonitor } from '@/lib/monitoring/staffErrorMonitoring';

// Configure monitoring
const monitor = new StaffErrorMonitor({
    enabled: true,
    webhookUrl: process.env.ERROR_WEBHOOK_URL,
    emailRecipients: ['admin@gym.com'],
    slackChannel: '#alerts'
});

// Add custom alert patterns
monitor.addAlertPattern({
    errorType: 'PayrollError',
    errorCode: 'CALCULATION_FAILED',
    threshold: 3,
    timeWindow: 15, // minutes
    severity: 'critical'
});

// Get error statistics
const stats = monitor.getErrorStats(60);
console.log('Error Statistics:', {
    total: stats.totalErrors,
    byType: stats.errorsByType,
    topOperations: stats.topOperations
});
```

## Configuration

### Environment Variables

```env
# Error Monitoring
ERROR_WEBHOOK_URL=https://hooks.slack.com/services/...
ERROR_EMAIL_RECIPIENTS=admin@gym.com,support@gym.com
ERROR_SLACK_CHANNEL=#alerts
ERROR_DISCORD_WEBHOOK=https://discord.com/api/webhooks/...

# Logging
LOG_LEVEL=info
LOG_FORMAT=json
```

### Alert Configuration

```typescript
// Configure alert thresholds
const alertConfig = {
    enabled: process.env.NODE_ENV === 'production',
    patterns: [
        {
            errorType: 'PayrollError',
            threshold: 5,
            timeWindow: 30,
            severity: 'high'
        },
        {
            errorType: 'PermissionError',
            threshold: 20,
            timeWindow: 15,
            severity: 'medium'
        }
    ]
};
```

## Best Practices

### 1. Error Creation

- Use specific error types for different domains
- Include relevant context in error objects
- Use descriptive error messages
- Follow consistent error code naming

```typescript
// Good
throw new StaffManagementError(
    'Cannot modify terminated staff member',
    StaffErrorCode.CANNOT_MODIFY_TERMINATED_STAFF,
    { staffId, currentStatus: 'TERMINATED' }
);

// Bad
throw new Error('Staff error');
```

### 2. Error Handling

- Always log errors with context
- Provide user-friendly feedback
- Implement proper error boundaries
- Use appropriate HTTP status codes

```typescript
// Good
try {
    await operation();
} catch (error) {
    logStaffError(error as Error, {
        operationName: 'operation',
        userId: ctx.user.id,
        additionalContext: { /* relevant data */ }
    });
    
    const feedback = getStaffErrorFeedback(error as Error);
    return { error: feedback };
}
```

### 3. Validation

- Use comprehensive validation schemas
- Validate at API boundaries
- Provide specific validation error messages
- Include field-level validation feedback

```typescript
// Good
const result = schema.safeParse(input);
if (!result.success) {
    const fieldErrors = result.error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
    }));
    
    throw new ValidationError(
        'Validation failed',
        'form',
        ValidationErrorCode.CUSTOM_VALIDATION,
        { fieldErrors }
    );
}
```

### 4. Monitoring

- Set up appropriate alert thresholds
- Monitor error patterns and trends
- Include relevant context in error logs
- Regularly review error statistics

```typescript
// Monitor critical operations
logStaffError(error, {
    operationName: 'calculatePayroll',
    userId: ctx.user.id,
    gymId: input.gymId,
    staffId: input.staffId,
    duration: Date.now() - startTime,
    additionalContext: {
        payPeriod: input.payPeriod,
        calculationMethod: 'automatic'
    }
});
```

## Testing

The error handling system includes comprehensive tests:

```bash
# Run error handling tests
npm test src/__tests__/staff-error-handling.test.ts

# Run specific test suites
npm test -- --grep "Error Types"
npm test -- --grep "Validation Schemas"
npm test -- --grep "Error Monitoring"
```

## Troubleshooting

### Common Issues

1. **Validation Errors Not Showing**
   - Check if validation schemas are properly imported
   - Verify error boundary is wrapping the component
   - Ensure error feedback is being displayed

2. **Monitoring Not Working**
   - Check environment variables are set
   - Verify monitoring is enabled
   - Check webhook URLs and credentials

3. **Alerts Not Triggering**
   - Review alert pattern configuration
   - Check error thresholds and time windows
   - Verify alert channels are configured

### Debug Mode

Enable debug logging to troubleshoot issues:

```typescript
// Enable debug logging
process.env.LOG_LEVEL = 'debug';

// Check error statistics
const stats = getStaffErrorStats(60);
console.log('Debug - Error Stats:', stats);
```

## Migration Guide

If migrating from existing error handling:

1. Replace generic Error throws with specific error types
2. Add validation schemas to API endpoints
3. Wrap components with error boundaries
4. Configure error monitoring
5. Update error handling in services

```typescript
// Before
throw new Error('Staff not found');

// After
throw new StaffManagementError(
    'Staff member not found',
    StaffErrorCode.STAFF_NOT_FOUND,
    { staffId }
);
```

## Contributing

When adding new error handling:

1. Define appropriate error codes in the enum
2. Add user-friendly messages to feedback mappings
3. Include validation schemas for new inputs
4. Add tests for new error scenarios
5. Update documentation

## Support

For issues with the error handling system:

1. Check the troubleshooting section
2. Review error logs and statistics
3. Test with debug mode enabled
4. Contact the development team with specific error details