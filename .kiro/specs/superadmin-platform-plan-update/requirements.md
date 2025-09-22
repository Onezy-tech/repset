# Requirements Document

## Introduction

The superadmin platform plan creation system needs to be updated to use the latest schema structure and ensure consistency across the platform. Currently, the plan creation is missing several important fields from the updated PlatformPlan schema, including `trialDuration`, proper `Decimal` type handling for price, and `razorpayPlanId`. Additionally, the system needs to be updated to use the correct `PlatformPlanStatus` enum instead of string values.

## Requirements

### Requirement 1

**User Story:** As a superadmin, I want to create platform plans with all available schema fields, so that I can properly configure subscription plans with trial periods and payment integration.

#### Acceptance Criteria

1. WHEN creating a platform plan THEN the system SHALL accept `trialDuration` as an integer field with default value 0
2. WHEN creating a platform plan THEN the system SHALL handle `price` as a Decimal type with proper validation (positive, max 2 decimal places)
3. WHEN creating a platform plan THEN the system SHALL use the `PlatformPlanStatus` enum (ACTIVE/INACTIVE) instead of string values
4. WHEN creating a platform plan THEN the system SHALL validate all required fields according to the schema
5. WHEN creating a platform plan THEN the system SHALL automatically create a corresponding Razorpay plan
6. WHEN Razorpay plan creation succeeds THEN the system SHALL store the returned `razorpayPlanId` in the database

### Requirement 2

**User Story:** As a superadmin, I want the platform plan creation service to be consistent with the database schema, so that there are no type mismatches or missing field errors.

#### Acceptance Criteria

1. WHEN the service creates a plan THEN it SHALL use the correct Prisma types for all fields
2. WHEN the service validates input THEN it SHALL ensure price is a valid decimal number with proper Decimal conversion
3. WHEN the service creates a plan THEN it SHALL properly handle the PlatformPlanStatus enum
4. WHEN the service creates a plan THEN it SHALL set appropriate default values for optional fields
5. WHEN Razorpay integration fails THEN the system SHALL still create the platform plan with null razorpayPlanId
6. WHEN converting price for Razorpay THEN the system SHALL convert Decimal to number format correctly

### Requirement 3

**User Story:** As a developer, I want the TypeScript interfaces to match the Prisma schema, so that type safety is maintained throughout the application.

#### Acceptance Criteria

1. WHEN using PlatformPlan types THEN the interface SHALL match the Prisma model exactly
2. WHEN importing PlatformPlan types THEN the system SHALL use consistent type definitions
3. WHEN validating plan data THEN the system SHALL use proper TypeScript types for all fields
4. WHEN handling price fields THEN the system SHALL use Decimal or number types consistently

### Requirement 4

**User Story:** As a superadmin, I want all platform plan usage throughout the application to be updated, so that the system works consistently with the new schema structure.

#### Acceptance Criteria

1. WHEN retrieving platform plans THEN all services SHALL use the updated schema fields
2. WHEN displaying platform plans THEN the UI SHALL handle all schema fields properly
3. WHEN integrating with Razorpay THEN the system SHALL use the razorpayPlanId field correctly
4. WHEN managing plan status THEN the system SHALL use the PlatformPlanStatus enum consistently
5. WHEN handling trial periods THEN the system SHALL use the trialDuration field appropriately

### Requirement 5

**User Story:** As a developer, I want proper validation and error handling for the updated plan creation, so that invalid data is rejected with clear error messages.

#### Acceptance Criteria

1. WHEN invalid price is provided THEN the system SHALL return a clear validation error
2. WHEN invalid status is provided THEN the system SHALL return an enum validation error
3. WHEN required fields are missing THEN the system SHALL return specific field validation errors
4. WHEN trialDuration is negative THEN the system SHALL return a validation error
5. WHEN gymLimit is less than 1 THEN the system SHALL return a validation error
6. WHEN Razorpay API errors occur THEN the system SHALL log the error but continue with plan creation
7. WHEN database errors occur THEN the system SHALL return appropriate error codes and messages

### Requirement 6

**User Story:** As a developer, I want the tRPC input validation schema to be updated with all new fields, so that API requests are properly validated before reaching the service layer.

#### Acceptance Criteria

1. WHEN validating plan creation input THEN the system SHALL use updated zod schema with all new fields
2. WHEN price validation occurs THEN the system SHALL ensure positive numbers with max 2 decimal places
3. WHEN status validation occurs THEN the system SHALL use nativeEnum validation for PlatformPlanStatus
4. WHEN trialDuration validation occurs THEN the system SHALL ensure non-negative integer values
5. WHEN optional fields are omitted THEN the system SHALL apply appropriate default values