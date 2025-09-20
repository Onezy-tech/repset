# Design Document

## Overview

This design outlines the updates needed to bring the superadmin platform plan creation system in line with the latest Prisma schema. The main focus is on updating the data models, validation schemas, service layer, and ensuring type consistency throughout the application.

## Architecture

The update will follow the existing layered architecture:

1. **API Layer** - tRPC routers with updated input validation
2. **Service Layer** - Business logic with proper type handling
3. **Data Layer** - Prisma operations with correct schema mapping
4. **Type Layer** - Updated TypeScript interfaces and types

## Components and Interfaces

### 1. Updated Input Validation Schema

The tRPC input schema needs to be updated to include all new fields:

```typescript
const createPlatformPlanSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().min(10).max(500).optional(),
  price: z.number().positive().multipleOf(0.01), // Decimal validation
  duration: z.number().int().min(1),
  trialDuration: z.number().int().min(0).default(0),
  gymLimit: z.number().int().min(1).default(1),
  features: z.array(z.string()).default([]),
  status: z.nativeEnum(PlatformPlanStatus).default(PlatformPlanStatus.ACTIVE),
});
```

### 2. Service Layer Updates

The `createPlatformPlan` service will be updated to:
- Handle Decimal type conversion for price
- Use proper enum types for status
- Include all new schema fields
- Maintain backward compatibility

```typescript
export async function createPlatformPlan(
  ctx: { prisma: PrismaClient; user: { id: string } | null },
  input: CreatePlatformPlanInput
): Promise<PlatformPlan>
```

### 3. Type Definitions Update

Update the TypeScript interface to match the Prisma schema exactly:

```typescript
export interface PlatformPlan {
  id: string;
  name: string;
  description: string | null;
  price: Decimal; // Use Prisma Decimal type
  duration: number;
  trialDuration: number;
  gymLimit: number;
  features: string[];
  razorpayPlanId: string | null;
  status: PlatformPlanStatus;
  createdAt: Date;
  updatedAt: Date;
}
```

### 4. Automatic Razorpay Integration

When a platform plan is created, the system will automatically:
- Create a corresponding plan in Razorpay using the existing RazorpayService
- Store the returned `razorpayPlanId` in the database
- Handle any Razorpay API errors gracefully (log error but don't fail plan creation)
- Ensure the platform plan is created even if Razorpay integration fails (with null razorpayPlanId)
- Convert price from Decimal to number format for Razorpay API compatibility

## Data Models

### Updated Prisma Operations

The service will use the following Prisma operations with updated field mapping:

```typescript
// Create platform plan first
const plan = await prisma.platformPlan.create({
  data: {
    name: input.name.trim(),
    description: input.description || null,
    price: new Decimal(input.price),
    duration: input.duration,
    trialDuration: input.trialDuration,
    gymLimit: input.gymLimit,
    features: input.features,
    status: input.status,
  },
});

// Attempt to create Razorpay plan and update the platform plan
try {
  const razorpayPlan = await razorpayService.createPlan({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    price: plan.price.toNumber(),
    duration: plan.duration,
    trialDuration: plan.trialDuration,
  });

  // Update platform plan with Razorpay plan ID
  await prisma.platformPlan.update({
    where: { id: plan.id },
    data: { razorpayPlanId: razorpayPlan.id },
  });
} catch (error) {
  // Log error but don't fail the platform plan creation
  console.error('Failed to create Razorpay plan:', error);
}
```

### Database Schema Alignment

Ensure all operations align with the current Prisma schema:
- `price` field as `Decimal @db.Decimal(10, 2)`
- `status` field as `PlatformPlanStatus` enum
- `trialDuration` field as `Int @default(0)`
- `razorpayPlanId` field as optional `String?`

## Error Handling

### Validation Errors

1. **Price Validation**: Ensure price is positive and has max 2 decimal places
2. **Enum Validation**: Validate status against PlatformPlanStatus enum
3. **Range Validation**: Ensure duration, trialDuration, and gymLimit are within valid ranges
4. **String Validation**: Validate name and description length constraints

### Database Errors

1. **Unique Constraint**: Handle potential duplicate plan names
2. **Foreign Key**: Handle any relationship constraints
3. **Type Conversion**: Handle Decimal conversion errors

### Error Response Format

```typescript
{
  success: false,
  error: {
    code: "VALIDATION_ERROR" | "DATABASE_ERROR" | "INTERNAL_ERROR",
    message: string,
    details?: Record<string, string[]>
  }
}
```

## Testing Strategy

### Unit Tests

1. **Service Layer Tests**
   - Test plan creation with all fields
   - Test validation of each field type
   - Test error handling for invalid inputs
   - Test Decimal price conversion

2. **Router Tests**
   - Test tRPC input validation
   - Test successful plan creation flow
   - Test error response formatting

### Integration Tests

1. **Database Integration**
   - Test actual Prisma operations
   - Test enum handling in database
   - Test Decimal field storage and retrieval

2. **Razorpay Integration**
   - Test automatic Razorpay plan creation
   - Test razorpayPlanId storage after successful creation
   - Test graceful handling when Razorpay API fails
   - Test price conversion from Decimal to number for Razorpay

### Type Safety Tests

1. **TypeScript Compilation**
   - Ensure all types compile correctly
   - Test interface compatibility
   - Validate enum usage

## Migration Strategy

### Phase 1: Update Core Components
1. Update Prisma types and imports
2. Update service layer with new fields
3. Update tRPC router validation

### Phase 2: Update Dependent Services
1. Integrate automatic Razorpay plan creation in the service
2. Update plan retrieval services to handle new fields
3. Update type definitions throughout the application
4. Update any plan display components

### Phase 3: Testing and Validation
1. Run comprehensive tests
2. Validate type safety
3. Test integration points

### Backward Compatibility

- Maintain existing API endpoints
- Provide default values for new optional fields
- Ensure existing plan data remains valid