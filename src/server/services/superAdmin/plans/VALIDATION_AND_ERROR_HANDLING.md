# Platform Plan Validation and Error Handling Implementation

## Overview

This document outlines the comprehensive validation and error handling system implemented for the platform plan creation service. The implementation addresses all requirements from task 4 of the superadmin platform plan update specification.

## Implemented Validations

### 1. Trial Duration Validation (Requirement 5.4)
- **Negative Values**: Throws validation error for `trialDuration < 0`
- **Type Validation**: Ensures trialDuration is a whole number (integer)
- **Range Validation**: Maximum 365 days allowed
- **Error Message**: "Trial duration cannot be negative" / "Trial duration must be a whole number"

### 2. Price Validation (Requirement 5.1)
- **Positive Numbers**: Ensures `price > 0`
- **Decimal Format**: Maximum 2 decimal places allowed
- **Type Validation**: Must be a valid number (not NaN)
- **Range Validation**: Maximum 999,999.99 allowed
- **Error Messages**: 
  - "Price must be a positive number greater than 0"
  - "Price can have at most 2 decimal places"
  - "Price must be a valid number"

### 3. Status Enum Validation (Requirement 5.2)
- **Enum Validation**: Must be `ACTIVE` or `INACTIVE` from PlatformPlanStatus enum
- **Error Message**: "Invalid status value. Must be ACTIVE or INACTIVE"

### 4. Required Field Validation (Requirement 5.3)
- **Name Validation**: 
  - Required and cannot be empty
  - Minimum 3 characters, maximum 100 characters
  - Error Messages: "Plan name is required and cannot be empty"
- **Duration Validation**:
  - Must be greater than 0
  - Must be a whole number
  - Maximum 3650 days (10 years)
  - Error Message: "Duration must be greater than 0 days"

### 5. Gym Limit Validation (Requirement 5.5)
- **Minimum Value**: Must be at least 1
- **Type Validation**: Must be a whole number (integer)
- **Range Validation**: Maximum 10,000 allowed
- **Error Messages**: 
  - "Gym limit must be at least 1"
  - "Gym limit must be a whole number"

### 6. Additional Field Validations
- **Description**: 
  - Optional field
  - If provided, minimum 10 characters, maximum 500 characters
- **Features Array**:
  - Must be an array if provided
  - Maximum 50 features allowed
  - Each feature must be a non-empty string
  - Error Messages: "Features must be an array", "Feature at index X cannot be empty"

## Error Handling Implementation

### 1. Database Error Handling (Requirement 5.6, 5.7)

#### Prisma Error Codes Handled:
- **P2002**: Unique constraint violation → "A platform plan with this name already exists"
- **P2025**: Record not found → "Referenced resource not found"
- **P2003**: Foreign key constraint violation → "Foreign key constraint violation"
- **P2011**: Null constraint violation → "Null constraint violation - required field is missing"
- **P2012**: Missing required field → "Missing required field"
- **P2014**: Invalid relation data → "Invalid relation data"
- **Unknown**: Generic database error handling with logging

#### Error Response Format:
```typescript
{
  code: "BAD_REQUEST" | "CONFLICT" | "NOT_FOUND" | "INTERNAL_SERVER_ERROR",
  message: string,
  cause?: { validationErrors: ValidationErrorDetails[] }
}
```

### 2. Authentication and Authorization Errors
- **No User**: "Authentication required to create platform plans"
- **User Not Found**: "User not found in database"
- **Insufficient Permissions**: "Insufficient permissions. Super admin access required"

### 3. Razorpay Integration Error Handling
- **Graceful Failure**: Platform plan creation continues even if Razorpay fails
- **Logging**: Comprehensive error logging for debugging
- **Reconciliation**: Logs Razorpay plan ID for manual reconciliation if update fails

## Error Classes and Structure

### PlatformPlanError Class
```typescript
class PlatformPlanError extends Error {
  constructor(
    public code: PlatformPlanErrorCode,
    message: string,
    public details?: ValidationErrorDetails[]
  )
  
  toTRPCError(): TRPCError // Converts to TRPC error format
}
```

### Error Codes Enum
```typescript
enum PlatformPlanErrorCode {
  VALIDATION_ERROR = "VALIDATION_ERROR",
  DUPLICATE_NAME = "DUPLICATE_NAME", 
  DATABASE_ERROR = "DATABASE_ERROR",
  RAZORPAY_ERROR = "RAZORPAY_ERROR",
  UNAUTHORIZED = "UNAUTHORIZED",
  FORBIDDEN = "FORBIDDEN",
  NOT_FOUND = "NOT_FOUND",
  INTERNAL_ERROR = "INTERNAL_ERROR"
}
```

## tRPC Router Validation

### Enhanced Zod Schema
The tRPC router includes comprehensive Zod validation with detailed error messages:

```typescript
const createPlatformPlanSchema = z.object({
  name: z.string()
    .min(3, "Plan name must be at least 3 characters long")
    .max(100, "Plan name cannot exceed 100 characters"),
  price: z.number()
    .positive("Price must be a positive number")
    .multipleOf(0.01, "Price can have at most 2 decimal places"),
  trialDuration: z.number()
    .int("Trial duration must be a whole number")
    .min(0, "Trial duration cannot be negative"),
  gymLimit: z.number()
    .int("Gym limit must be a whole number")
    .min(1, "Gym limit must be at least 1"),
  tier: z.number()
    .int("Tier must be a whole number")
    .min(1, "Tier must be at least 1")
    .max(10, "Tier cannot exceed 10"),
  autoInitializeFeatures: z.boolean()
    .default(true)
    .optional(),
  // ... other fields
});
```

## Validation Flow

1. **tRPC Input Validation**: Zod schema validates input format and basic constraints
2. **Service Layer Validation**: Additional business logic validation
3. **Authentication Check**: Verify user exists and has proper permissions
4. **Duplicate Check**: Verify plan name uniqueness
5. **Database Operation**: Create plan with comprehensive error handling
6. **Razorpay Integration**: Optional integration with graceful failure handling

## Testing Coverage

The implementation includes comprehensive test coverage for:
- All validation scenarios (positive and negative cases)
- Database error handling for all Prisma error codes
- Authentication and authorization flows
- Successful plan creation with various input combinations
- Razorpay integration failure scenarios

## Requirements Compliance

✅ **Requirement 5.1**: Price validation for positive numbers and decimal format  
✅ **Requirement 5.2**: Enum validation error handling for invalid status values  
✅ **Requirement 5.3**: Specific field validation error responses for missing required fields  
✅ **Requirement 5.4**: Validation for negative trialDuration values with clear error messages  
✅ **Requirement 5.5**: GymLimit validation for minimum value of 1  
✅ **Requirement 5.6**: Proper error codes and messages for database operations  
✅ **Requirement 5.7**: Comprehensive error handling with appropriate logging  

## Usage Example

```typescript
// Valid input
const result = await createPlatformPlan(ctx, {
  name: "Premium Plan",
  description: "Premium subscription plan",
  price: 99.99,
  duration: 30,
  trialDuration: 7,
  gymLimit: 10,
  tier: 2,
  features: ["feature1", "feature2"],
  status: PlatformPlanStatus.ACTIVE,
  autoInitializeFeatures: true
});

// Invalid input - will throw validation error
const result = await createPlatformPlan(ctx, {
  name: "AB", // Too short
  price: -10, // Negative price
  trialDuration: -5, // Negative trial duration
  gymLimit: 0, // Below minimum
  tier: 0, // Below minimum tier
});
```

This implementation provides robust validation and error handling that ensures data integrity, provides clear error messages to developers, and maintains system stability even when external integrations fail.