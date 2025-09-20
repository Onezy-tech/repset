# Implementation Plan

- [x] 1. Update TypeScript types and imports for PlatformPlan schema





  - Import correct Prisma types including Decimal and PlatformPlanStatus enum
  - Update any existing type definitions to match current schema
  - Ensure consistent type usage across the application
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 2. Update tRPC input validation schema for platform plan creation





  - Modify createPlatformPlanSchema to include trialDuration field with default 0
  - Update price validation to handle Decimal type with positive validation and max 2 decimal places
  - Replace string status validation with nativeEnum validation for PlatformPlanStatus
  - Add proper validation for gymLimit (minimum 1) and other required fields
  - Set appropriate default values for optional fields
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
-

- [x] 3. Update platform plan creation service layer




- [x] 3.1 Modify createPlatformPlan service to handle new schema fields


  - Update service function to accept trialDuration parameter
  - Implement proper Decimal conversion for price field using new Decimal(input.price)
  - Use PlatformPlanStatus enum instead of string values
  - Set default values for trialDuration and other optional fields
  - _Requirements: 1.1, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4_

- [x] 3.2 Integrate automatic Razorpay plan creation in service


  - Add Razorpay plan creation after platform plan creation
  - Convert Decimal price to number format for Razorpay API compatibility
  - Store returned razorpayPlanId in database after successful creation
  - Implement error handling to continue plan creation even if Razorpay fails
  - Log Razorpay errors appropriately without failing the main operation
  - _Requirements: 1.6, 1.7, 2.5, 2.6_

- [x] 4. Implement comprehensive validation and error handling





  - Add validation for negative trialDuration values with clear error messages
  - Implement price validation for positive numbers and decimal format
  - Add enum validation error handling for invalid status values
  - Create specific field validation error responses for missing required fields
  - Add gymLimit validation for minimum value of 1
  - Implement proper error codes and messages for database operations
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [x] 5. Update Prisma database operations for new schema









  - Modify Prisma create operation to include all new fields (trialDuration, razorpayPlanId)
  - Ensure proper Decimal type handling in database operations
  - Use PlatformPlanStatus enum in database queries and mutations
  - Add update operation for razorpayPlanId after Razorpay plan creation
  - Test database operations with new schema structure
  - _Requirements: 2.1, 2.2, 2.3, 4.1_

- [x] 6. Update platform plan retrieval and display services




  - Modify getPlatformPlans service to handle new schema fields
  - Update any plan display logic to work with trialDuration and razorpayPlanId
  - Ensure proper handling of PlatformPlanStatus enum in UI components
  - Update plan management interfaces to use new schema consistently
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
-

- [x] 7. Write comprehensive tests for updated functionality




- [x] 7.1 Create unit tests for service layer updates


  - Test plan creation with all new fields including trialDuration and razorpayPlanId
  - Test Decimal price conversion and validation
  - Test PlatformPlanStatus enum handling
  - Test error handling for invalid inputs and Razorpay failures
  - Test default value assignment for optional fields
  - _Requirements: 1.1, 1.4, 1.5, 2.1, 2.2, 2.3_


- [x] 7.2 Create integration tests for database and Razorpay operations

  - Test actual Prisma operations with new schema fields
  - Test Razorpay integration and razorpayPlanId storage
  - Test graceful handling when Razorpay API fails
  - Test enum storage and retrieval from database
  - Test Decimal field operations in database
  - _Requirements: 1.6, 1.7, 2.5, 2.6, 4.3_

- [x] 7.3 Create validation tests for tRPC input schema


  - Test updated zod schema validation for all new fields
  - Test price validation with positive numbers and decimal places
  - Test enum validation for PlatformPlanStatus
  - Test trialDuration validation for non-negative integers
  - Test error responses for invalid inputs
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 6.4_