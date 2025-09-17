# Platform Subscription Integration Tests

This directory contains comprehensive integration tests for the platform subscription flow, covering all aspects of subscription management, payment processing, and webhook handling.

## Test Coverage

### Requirements Covered
- **1.2**: Trial subscription creation and payment processing
- **3.3**: Subscription management and cancellation
- **4.1**: Automatic subscription renewals and payment handling
- **7.1**: Plan upgrades and downgrades with proration
- **7.3**: Proration calculations and billing adjustments

## Test Files

### 1. API Integration Tests (`platform-subscription.integration.test.ts`)
**Location**: `src/server/api/routers/__tests__/platform-subscription.integration.test.ts`

Tests the complete tRPC API flow for subscription management:

#### Test Suites:
- **Trial Subscription Creation**
  - Creates trial subscriptions successfully
  - Updates gym status to ON_TRIAL
  - Retrieves trial status correctly
  - Prevents multiple trial subscriptions

- **Payment Processing and Subscription Activation**
  - Creates payment orders via Razorpay
  - Verifies payments and activates subscriptions
  - Updates gym status to ACTIVE after payment
  - Handles payment verification failures

- **Subscription Cancellation and Status Updates**
  - Cancels subscriptions successfully
  - Updates gym status to EXPIRED after cancellation
  - Handles trial expiry correctly

- **Plan Upgrades with Proration**
  - Upgrades subscriptions with proration calculations
  - Downgrades subscriptions at cycle end
  - Handles upgrade payment failures gracefully

- **Billing History and Subscription Details**
  - Retrieves billing history correctly
  - Gets subscription details with recent payments

- **Trial Eligibility and Plan Management**
  - Checks trial eligibility for new users
  - Prevents trials for existing subscribers
  - Retrieves available plans

- **Error Handling and Edge Cases**
  - Handles unauthorized access
  - Manages invalid plan IDs
  - Handles Razorpay service failures

### 2. Service Integration Tests (`subscription-flow.integration.test.ts`)
**Location**: `src/server/services/platform/__tests__/subscription-flow.integration.test.ts`

Tests service-level integration for subscription workflows:

#### Test Suites:
- **Trial Subscription Flow**
  - Creates trial subscriptions and updates gym status
  - Handles trial activation with payment
  - Manages trial expiry correctly

- **Payment Processing Flow**
  - Creates payment orders and processes payments
  - Handles payment verification failures

- **Subscription Cancellation Flow**
  - Cancels active subscriptions and updates gym status
  - Handles cancellation at cycle end

- **Plan Upgrade/Downgrade Flow**
  - Upgrades subscriptions with proration
  - Downgrades subscriptions at cycle end
  - Handles upgrade payment failures

- **Gym Status Management Integration**
  - Synchronizes gym status with subscription changes
  - Handles multiple gyms with subscription limits

- **Error Handling and Recovery**
  - Handles Razorpay service failures gracefully
  - Manages database transaction failures
  - Handles concurrent subscription operations

### 3. Webhook Integration Tests (`webhook-integration.test.ts`)
**Location**: `src/server/services/platform/__tests__/webhook-integration.test.ts`

Tests webhook event processing and real-time updates:

#### Test Suites:
- **Webhook Signature Verification**
  - Verifies valid webhook signatures
  - Rejects invalid webhook signatures

- **Subscription Activation Webhook**
  - Processes subscription activation successfully
  - Handles activation for non-existent subscriptions

- **Payment Success Webhook**
  - Processes payment success events
  - Creates/updates payment records

- **Payment Failure Webhook**
  - Processes payment failure events
  - Maintains subscription state on failure

- **Subscription Cancellation Webhook**
  - Processes subscription cancellation events
  - Updates gym status appropriately

- **Webhook Retry Logic**
  - Retries failed webhook processing
  - Fails after maximum retry attempts

- **Webhook Audit and Logging**
  - Logs all webhook events with metadata
  - Tracks processing time
  - Prevents duplicate processing

- **Error Handling and Edge Cases**
  - Handles malformed webhook payloads
  - Manages unknown event types
  - Handles database connection failures

## Running the Tests

### Prerequisites
1. **Database Setup**: Ensure you have a test database configured
2. **Environment Variables**: Set required environment variables
3. **Dependencies**: Install all project dependencies

### Environment Variables
```bash
# Required
DATABASE_URL=postgresql://user:password@localhost:5432/repset_db

# Recommended for testing
TEST_DATABASE_URL=postgresql://user:password@localhost:5432/repset_test_db

# Optional (for Razorpay integration)
RAZORPAY_KEY_ID=your_test_key_id
RAZORPAY_KEY_SECRET=your_test_key_secret
```

### Running Individual Test Suites

#### API Integration Tests
```bash
npx vitest run src/server/api/routers/__tests__/platform-subscription.integration.test.ts
```

#### Service Integration Tests
```bash
npx vitest run src/server/services/platform/__tests__/subscription-flow.integration.test.ts
```

#### Webhook Integration Tests
```bash
npx vitest run src/server/services/platform/__tests__/webhook-integration.test.ts
```

### Running All Integration Tests
```bash
# Using the test runner script
node scripts/test-platform-subscription-integration.js all

# Or run specific test types
node scripts/test-platform-subscription-integration.js api
node scripts/test-platform-subscription-integration.js service
node scripts/test-platform-subscription-integration.js webhook
```

### Using Vitest Directly
```bash
# Run all integration tests
npx vitest run src/server/api/routers/__tests__/platform-subscription.integration.test.ts src/server/services/platform/__tests__/subscription-flow.integration.test.ts src/server/services/platform/__tests__/webhook-integration.test.ts

# Run with watch mode for development
npx vitest src/server/services/platform/__tests__/ --watch

# Run with coverage
npx vitest run src/server/services/platform/__tests__/ --coverage
```

## Test Data Management

### Database Cleanup
All tests include proper setup and teardown:
- **beforeAll**: Creates test data (users, plans, subscriptions)
- **beforeEach**: Resets state between tests
- **afterAll**: Cleans up all test data

### Mock Services
Tests use comprehensive mocking for external services:
- **Razorpay Service**: Mocked for payment processing
- **Email Service**: Mocked for notifications
- **Logger**: Mocked to prevent console noise

### Test Isolation
Each test is isolated and can run independently:
- No shared state between tests
- Clean database state for each test
- Proper mock resets

## Test Scenarios Covered

### Happy Path Scenarios
1. **Complete Trial Flow**: User starts trial → trial expires → payment succeeds → subscription activates
2. **Direct Subscription**: User subscribes directly → payment succeeds → subscription activates
3. **Plan Upgrade**: User upgrades plan → proration calculated → payment succeeds → plan updated
4. **Plan Downgrade**: User downgrades plan → change scheduled for cycle end
5. **Subscription Cancellation**: User cancels → subscription ends → gym status updated

### Error Scenarios
1. **Payment Failures**: Payment fails → subscription remains inactive → user notified
2. **Webhook Failures**: Webhook processing fails → retry logic → eventual success or failure
3. **Service Outages**: Razorpay unavailable → graceful degradation → retry later
4. **Invalid Data**: Malformed requests → proper error responses → no data corruption
5. **Concurrent Operations**: Multiple simultaneous operations → proper handling → data consistency

### Edge Cases
1. **Duplicate Webhooks**: Same webhook received multiple times → idempotent processing
2. **Race Conditions**: Concurrent subscription operations → proper locking → consistent state
3. **Partial Failures**: Database failures during processing → transaction rollback → clean state
4. **Expired Trials**: Trial expires without payment method → proper status updates
5. **Subscription Limits**: User exceeds gym limits → proper enforcement → clear messaging

## Performance Considerations

### Test Execution Time
- **API Tests**: ~30 seconds (includes database operations)
- **Service Tests**: ~30 seconds (includes complex workflows)
- **Webhook Tests**: ~20 seconds (focused on event processing)
- **Total**: ~60 seconds for complete suite

### Database Operations
- Tests use transactions where possible
- Bulk cleanup operations for efficiency
- Minimal test data creation
- Proper indexing for test queries

### Mock Performance
- Lightweight mocks for external services
- No actual network calls during tests
- Fast mock responses for rapid testing

## Debugging Tests

### Common Issues
1. **Database Connection**: Ensure test database is accessible
2. **Environment Variables**: Verify all required variables are set
3. **Mock Configuration**: Check mock implementations match expectations
4. **Test Data**: Verify test data setup is correct

### Debugging Commands
```bash
# Run tests with debug output
DEBUG=* npx vitest run src/server/services/platform/__tests__/

# Run single test with verbose output
npx vitest run src/server/services/platform/__tests__/subscription-flow.integration.test.ts --reporter=verbose

# Run tests in watch mode for development
npx vitest src/server/services/platform/__tests__/ --watch --reporter=verbose
```

### Log Analysis
Tests include comprehensive logging:
- All webhook events are logged
- Payment processing steps are tracked
- Error conditions are properly logged
- Performance metrics are captured

## Continuous Integration

### CI Configuration
Tests are designed to run in CI environments:
- No external dependencies (mocked services)
- Deterministic test data
- Proper cleanup and isolation
- Clear success/failure indicators

### Test Reports
Tests generate detailed reports:
- Coverage reports for code coverage
- Performance metrics for execution time
- Error logs for debugging failures
- Success metrics for monitoring

## Maintenance

### Adding New Tests
When adding new subscription features:
1. Add corresponding integration tests
2. Update test documentation
3. Ensure proper mock coverage
4. Verify test isolation

### Updating Existing Tests
When modifying subscription logic:
1. Update affected test cases
2. Verify mock implementations still match
3. Check test data requirements
4. Ensure backward compatibility

### Test Data Evolution
As the schema evolves:
1. Update test data creation
2. Modify cleanup procedures
3. Adjust mock responses
4. Verify test coverage remains complete