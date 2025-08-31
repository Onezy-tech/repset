# Error Boundary Components

This directory contains error boundary components for graceful error handling in the gym management system.

## Components

### GymErrorBoundary
- **Purpose**: General-purpose error boundary for wrapping entire sections or pages
- **Features**: 
  - Full error details in development mode
  - Retry and reload functionality
  - Custom fallback UI support
  - Error logging and custom error handlers
- **Usage**: Wrap large sections or entire components

### GymComponentErrorBoundary  
- **Purpose**: Component-specific error boundary for individual UI components
- **Features**:
  - Compact error display suitable for component-level errors
  - Component name identification
  - Custom retry logic
  - Development error details
- **Usage**: Wrap individual components that might fail

## Features

### Error Handling
- **Graceful Degradation**: Components fail gracefully without breaking the entire page
- **User-Friendly Messages**: Clear, actionable error messages for users
- **Developer Support**: Detailed error information in development mode
- **Retry Logic**: Built-in retry functionality with custom handlers

### Customization
- **Custom Fallbacks**: Support for custom fallback UI components
- **Error Callbacks**: Custom error handling and logging
- **Retry Callbacks**: Custom retry logic for specific components
- **Component Identification**: Named error boundaries for better debugging

## Usage Examples

### General Error Boundary
```tsx
import GymErrorBoundary from '@/components/ui/error-boundaries/GymErrorBoundary';

<GymErrorBoundary
  onError={(error, errorInfo) => {
    // Log error to monitoring service
    console.error('Component error:', error);
  }}
>
  <GymStaff gymId={gymId} />
</GymErrorBoundary>
```

### Component-Specific Error Boundary
```tsx
import GymComponentErrorBoundary from '@/components/ui/error-boundaries/GymComponentErrorBoundary';

<GymComponentErrorBoundary
  componentName="Staff Statistics"
  onError={(error, errorInfo) => {
    // Handle component-specific error
    trackError('staff-stats-error', error);
  }}
  onRetry={() => {
    // Custom retry logic
    refetchStaffStats();
  }}
>
  <StaffStatsComponent />
</GymComponentErrorBoundary>
```

### Custom Fallback UI
```tsx
<GymErrorBoundary
  fallback={
    <div className="text-center p-8">
      <h3>Custom Error Message</h3>
      <p>Something specific went wrong here.</p>
    </div>
  }
>
  <SomeComponent />
</GymErrorBoundary>
```

## Error Types Handled

1. **Component Rendering Errors**: JavaScript errors during component rendering
2. **Lifecycle Method Errors**: Errors in component lifecycle methods  
3. **Event Handler Errors**: Errors in event handlers (when they bubble up)
4. **Async Operation Errors**: Errors from async operations that aren't properly caught

## Best Practices

### When to Use Each Boundary

- **GymErrorBoundary**: 
  - Wrap entire page sections
  - Wrap components that handle critical data
  - Use when you want full error details and recovery options

- **GymComponentErrorBoundary**:
  - Wrap individual UI components
  - Use for non-critical components that can fail independently
  - Use when you want compact error display

### Error Boundary Placement

```tsx
// Good: Wrap at appropriate levels
<GymErrorBoundary>
  <GymStaff gymId={gymId} />
</GymErrorBoundary>

// Better: Wrap individual components that might fail
<div>
  <GymComponentErrorBoundary componentName="Staff List">
    <StaffList />
  </GymComponentErrorBoundary>
  
  <GymComponentErrorBoundary componentName="Staff Stats">
    <StaffStats />
  </GymComponentErrorBoundary>
</div>
```

### Error Logging

```tsx
const handleError = (error: Error, errorInfo: any) => {
  // Log to monitoring service
  if (process.env.NODE_ENV === 'production') {
    errorTrackingService.captureException(error, {
      extra: errorInfo,
      tags: { component: 'gym-staff' }
    });
  }
};

<GymErrorBoundary onError={handleError}>
  <GymStaff gymId={gymId} />
</GymErrorBoundary>
```

## Testing

Use the `ErrorBoundaryTest.tsx` component to test error boundary functionality:

```tsx
import ErrorBoundaryTest from '@/components/ui/error-boundaries/ErrorBoundaryTest';

// Render in development to test error boundaries
<ErrorBoundaryTest />
```

## Integration with Gym Components

The error boundaries are designed to work seamlessly with the gym management components:

- **GymStaff**: Wrap with GymErrorBoundary for full error handling
- **GymMembers**: Use GymComponentErrorBoundary for member list and stats separately  
- **GymPlans**: Wrap individual plan sections with component-level boundaries
- **Statistics**: Use GymComponentErrorBoundary for each stat component

This provides granular error handling while maintaining a good user experience.