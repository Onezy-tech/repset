# Razorpay Customer Handling - Integration Tests Documentation

This document provides comprehensive documentation for the integration tests implemented for the Razorpay customer handling system.

## Overview

The integration test suite validates the complete customer handling system including:

- **Complete customer creation flows** with real-world scenarios
- **Error recovery scenarios** with actual Razorpay API responses
- **API parameter compliance validation** in all customer operations
- **Circuit breaker integration** with customer operations

## Test Requirements Coverage

| Requirement | Description | Test Coverage |
|-------------|-------------|---------------|
| 1.1 | Customer creation with existing customer handling | ✅ Complete |
| 1.2 | Valid API parameters compliance | ✅ Complete |
| 2.1 | API parameter validation and correction | ✅ Complete |
| 3.3 | Circuit breaker integration and recovery | ✅ Complete |

## Test Files Structure

```
src/lib/services/__tests__/
├── razorpay-customer-comprehensive-integration.test.ts  # Main integration tests
├── integration-test-runner.ts                          # Test utilities and scenarios
└── INTEGRATION_TESTS_DOCUMENTATION.md                  # This documentation

src/server/api/routers/platform/__tests__/
└── paymentMethod-integration.test.ts                   # Router integration tests

scripts/
└── run-customer-integration-tests.js                   # Test runner script
```

## Test Categories

### 1. Complete Customer Creation Flows

#### Test: `should successfully create a new customer with parameter validation`
- **Purpose**: Validates the complete flow of creating a new Razorpay customer
- **Coverage**: Parameter validation, API calls, circuit breaker usage
- **Assertions**:
  - Customer creation returns valid result structure
  - Parameter validation is called with correct data
  - API is called with validated parameters
  - Circuit breaker is properly integrated

#### Test: `should handle parameter validation errors and correct them`
- **Purpose**: Tests parameter correction capabilities
- **Coverage**: Invalid parameter detection and correction
- **Assertions**:
  - Invalid parameters are detected
  - Corrections are applied automatically
  - API is called with corrected parameters

#### Test: `should reject invalid parameters that cannot be corrected`
- **Purpose**: Validates rejection of uncorrectable invalid parameters
- **Coverage**: Parameter validation failure handling
- **Assertions**:
  - Invalid parameters are rejected
  - API calls are prevented
  - Appropriate errors are thrown

### 2. Error Recovery Scenarios with Actual API Responses

#### Test: `should handle "Customer already exists" error and find existing customer`
- **Purpose**: Tests the complete error recovery flow for existing customers
- **Coverage**: Error detection, customer search, data reconciliation
- **Mock API Response**:
  ```json
  {
    "error": {
      "code": "BAD_REQUEST_ERROR",
      "description": "Customer already exists for the merchant",
      "source": "business",
      "step": "payment_initiation",
      "reason": "input_validation_failed"
    }
  }
  ```
- **Assertions**:
  - Error is properly classified
  - Customer search is triggered
  - Existing customer is found and linked
  - Data reconciliation is performed

#### Test: `should handle API rate limit errors with proper retry`
- **Purpose**: Tests retry logic for rate-limited requests
- **Coverage**: Rate limit detection, retry mechanisms
- **Mock API Response**:
  ```json
  {
    "error": {
      "code": "TOO_MANY_REQUESTS",
      "description": "Too many requests, please try again later",
      "source": "business",
      "reason": "rate_limit_exceeded"
    }
  }
  ```
- **Assertions**:
  - Rate limit error is detected
  - Retry logic is triggered
  - Eventual success after retry

#### Test: `should handle network timeout errors with circuit breaker`
- **Purpose**: Tests circuit breaker behavior during network issues
- **Coverage**: Network error handling, circuit breaker state transitions
- **Assertions**:
  - Network errors trigger circuit breaker
  - Circuit breaker opens after threshold
  - Alternative lookup strategies are used

### 3. API Parameter Compliance Validation

#### Test: `should validate and correct count parameter in customer search`
- **Purpose**: Validates the critical fix for count parameter > 100 issue
- **Coverage**: Parameter validation, automatic correction
- **Test Scenario**: Invalid count of 1000 corrected to 100
- **Assertions**:
  - Invalid count parameter is detected
  - Parameter is corrected to valid value (≤ 100)
  - API is called with corrected parameters

#### Test: `should reject API calls with invalid parameters that cannot be corrected`
- **Purpose**: Tests rejection of uncorrectable parameter errors
- **Coverage**: Parameter validation failure handling
- **Assertions**:
  - Invalid parameters are detected
  - API calls are prevented
  - Appropriate validation errors are returned

#### Test: `should validate all customer operation parameters comprehensively`
- **Purpose**: Comprehensive validation of all parameter types
- **Coverage**: Create, list, and edit parameter validation
- **Assertions**:
  - All parameter validation methods are called
  - Parameters conform to Razorpay API requirements
  - Validation results are properly handled

### 4. Circuit Breaker Integration with Customer Operations

#### Test: `should use circuit breaker for all customer operations`
- **Purpose**: Validates circuit breaker integration in all operations
- **Coverage**: Circuit breaker usage, context passing
- **Assertions**:
  - Circuit breaker is used for all customer operations
  - Proper context is passed to circuit breaker
  - Alternative lookup functions are provided

#### Test: `should handle circuit breaker open state with graceful degradation`
- **Purpose**: Tests behavior when circuit breaker is open
- **Coverage**: Graceful degradation, error handling
- **Assertions**:
  - Circuit breaker open state is handled
  - Appropriate errors are thrown
  - System degrades gracefully

#### Test: `should provide circuit breaker health metrics`
- **Purpose**: Validates health monitoring capabilities
- **Coverage**: Metrics collection, health reporting
- **Assertions**:
  - Health metrics are available
  - Metrics contain required fields
  - Values are within expected ranges

#### Test: `should support circuit breaker recovery validation`
- **Purpose**: Tests circuit breaker recovery mechanisms
- **Coverage**: Recovery validation, health checks
- **Assertions**:
  - Recovery validation is available
  - Health checks are performed
  - Recovery results are properly returned

### 5. Payment Method Router Integration

#### Test: `should successfully create a new Razorpay customer`
- **Purpose**: Tests the complete router-to-service integration
- **Coverage**: Router logic, service calls, database operations
- **Assertions**:
  - Complete flow from router to service
  - Database queries are performed
  - Service calls are made with correct parameters

#### Test: `should handle customer search limit exceeded error`
- **Purpose**: Tests router-level error handling for search limits
- **Coverage**: Error classification, user-friendly messages
- **Assertions**:
  - Errors are properly classified
  - User-friendly messages are provided
  - Actionable guidance is included

#### Test: `should handle circuit breaker open errors`
- **Purpose**: Tests router handling of circuit breaker states
- **Coverage**: Circuit breaker error handling, user messaging
- **Assertions**:
  - Circuit breaker errors are handled
  - Appropriate HTTP status codes are returned
  - Recovery time estimates are provided

### 6. Customer State Reconciliation Integration

#### Test: `should reconcile customer state when customer exists in Razorpay but not locally`
- **Purpose**: Tests customer data synchronization
- **Coverage**: State reconciliation, database operations
- **Assertions**:
  - Customer state is properly reconciled
  - Local associations are created
  - Data consistency is maintained

#### Test: `should handle reconciliation failures gracefully`
- **Purpose**: Tests resilience of reconciliation process
- **Coverage**: Error handling, graceful degradation
- **Assertions**:
  - Reconciliation failures don't break main flow
  - Errors are logged appropriately
  - System continues to function

## Test Utilities

### TestDataGenerator
Generates realistic test data for various scenarios:
- `generateCustomerData()`: Creates valid customer data
- `generateInvalidCustomerData()`: Creates invalid data for validation testing
- `generateRazorpayErrorResponse()`: Creates realistic API error responses

### IntegrationTestValidator
Validates test results and system behavior:
- `validateCustomerOperationResult()`: Validates customer operation outcomes
- `validateSearchResult()`: Validates search operation results
- `validateApiParameterCompliance()`: Validates API parameter compliance
- `validateCircuitBreakerMetrics()`: Validates circuit breaker health metrics

### MockApiResponseGenerator
Generates realistic API responses for testing:
- `generateSuccessfulCustomerResponse()`: Creates successful API responses
- `generateCustomerListResponse()`: Creates customer list responses
- `generateEmptyListResponse()`: Creates empty result responses

## Running the Tests

### Using the Test Runner Script
```bash
# Run all integration tests
node scripts/run-customer-integration-tests.js

# Run with verbose output
node scripts/run-customer-integration-tests.js --verbose

# Run specific test pattern
node scripts/run-customer-integration-tests.js --pattern "customer-creation"

# Run with coverage report
node scripts/run-customer-integration-tests.js --coverage

# Set custom timeout
node scripts/run-customer-integration-tests.js --timeout 60000
```

### Using Vitest Directly
```bash
# Run specific test file
npx vitest src/lib/services/__tests__/razorpay-customer-comprehensive-integration.test.ts --run

# Run all integration tests
npx vitest src/lib/services/__tests__/razorpay-customer-comprehensive-integration.test.ts src/server/api/routers/platform/__tests__/paymentMethod-integration.test.ts --run

# Run with coverage
npx vitest --coverage --run
```

## Test Environment Setup

### Required Environment Variables
```bash
NODE_ENV=test
SUBSCRIPTION_ENCRYPTION_KEY=test-encryption-key-for-testing-32-chars
NEXTAUTH_SECRET=test-secret
DATABASE_URL=file:./test.db
RAZORPAY_WEBHOOK_SECRET=test-webhook-secret
RAZORPAY_KEY_ID=rzp_test_1234567890abcd
RAZORPAY_KEY_SECRET=test_key_secret_1234567890abcdef
NEXTAUTH_URL=http://localhost:3000
```

### Dependencies
- `vitest`: Test runner
- `@testing-library/jest-dom`: DOM testing utilities
- `@trpc/server`: tRPC server for router testing
- `@prisma/client`: Database client mocking

## Test Coverage Areas

### Code Coverage
The integration tests provide coverage for:
- `src/lib/services/razorpay.ts`: Core Razorpay service
- `src/lib/utils/razorpay-api-validator.ts`: API parameter validation
- `src/lib/utils/customer-*.ts`: Customer-specific utilities
- `src/server/api/routers/platform/paymentMethod.ts`: Payment method router

### Functional Coverage
- ✅ Customer creation flows
- ✅ Error recovery mechanisms
- ✅ API parameter validation
- ✅ Circuit breaker integration
- ✅ Router-level error handling
- ✅ Database integration
- ✅ State reconciliation

### Error Scenario Coverage
- ✅ Customer already exists errors
- ✅ API rate limit errors
- ✅ Network timeout errors
- ✅ Invalid parameter errors
- ✅ Circuit breaker open states
- ✅ Database operation failures
- ✅ Reconciliation failures

## Troubleshooting

### Common Issues

#### Test Timeout Errors
- Increase timeout with `--timeout` option
- Check for infinite loops in mocked functions
- Verify async operations are properly awaited

#### Mock Setup Issues
- Ensure all required modules are mocked
- Verify mock implementations match expected interfaces
- Check mock reset/cleanup in beforeEach/afterEach

#### Environment Issues
- Verify all required environment variables are set
- Check that test database is accessible
- Ensure Node.js version compatibility

### Debug Tips

#### Verbose Output
Use `--verbose` flag to see detailed test execution:
```bash
node scripts/run-customer-integration-tests.js --verbose
```

#### Individual Test Execution
Run specific tests to isolate issues:
```bash
npx vitest src/lib/services/__tests__/razorpay-customer-comprehensive-integration.test.ts --run --reporter=verbose
```

#### Mock Debugging
Add console.log statements in mock implementations to trace execution:
```javascript
mockRazorpayInstance.customers.create.mockImplementation((params) => {
    console.log('Mock create called with:', params);
    return Promise.resolve(mockResult);
});
```

## Maintenance

### Adding New Tests
1. Follow the existing test structure and naming conventions
2. Use the provided test utilities for consistency
3. Include comprehensive assertions
4. Add documentation for new test scenarios

### Updating Mocks
1. Keep mocks synchronized with actual API responses
2. Update mock interfaces when dependencies change
3. Maintain realistic error scenarios

### Performance Considerations
1. Use appropriate timeouts for different test types
2. Minimize test execution time while maintaining coverage
3. Consider parallel execution for independent tests

## Conclusion

This comprehensive integration test suite ensures the reliability and robustness of the Razorpay customer handling system. The tests cover all critical paths, error scenarios, and integration points, providing confidence in the system's ability to handle real-world usage patterns and edge cases.

The test suite is designed to be maintainable, extensible, and provides clear feedback on system behavior, making it an essential tool for ongoing development and quality assurance.