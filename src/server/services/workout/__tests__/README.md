# Workout API Integration and Performance Tests

This directory contains comprehensive tests for the workout API optimization implementation, covering integration tests, performance tests, cache behavior tests, and load testing for external API integration.

## Test Structure

```
__tests__/
├── integration/
│   └── workoutFlow.integration.test.ts    # End-to-end user journey tests
├── performance/
│   └── concurrentUsers.performance.test.ts # Concurrent user scenario tests
├── cache/
│   └── cacheBehavior.test.ts              # Cache functionality tests
├── load/
│   └── externalApiLoad.test.ts            # External API load tests
├── test.config.ts                         # Centralized test configuration
└── README.md                              # This file
```

## Test Categories

### 1. Integration Tests (`integration/`)

**Purpose**: Test complete workout browsing flows from start to finish.

**Coverage**:
- Complete user journey (filter options → browse → filter → search → details)
- Goal-based filtering workflows
- Pagination workflows
- Error recovery flows
- Cache integration across requests

**Key Test Cases**:
- `should handle complete workout browsing flow` - Tests the full user experience
- `should handle goal-based filtering workflow` - Tests workout goal filtering
- `should handle pagination workflow` - Tests pagination with large datasets
- `should handle external API failures gracefully` - Tests error recovery

### 2. Performance Tests (`performance/`)

**Purpose**: Test system behavior under concurrent user load.

**Coverage**:
- Multiple simultaneous users (up to 50 concurrent)
- Cache efficiency under load
- Memory usage and resource management
- Burst traffic patterns
- Error handling under load

**Key Metrics**:
- Response time under load (< 2 seconds average)
- Cache hit rate (> 70%)
- Success rate (> 90%)
- Memory usage stability

**Key Test Cases**:
- `should handle multiple concurrent users browsing exercises` - Load testing
- `should maintain cache efficiency under load` - Cache performance
- `should handle burst traffic patterns` - Traffic spike handling
- `should not leak memory under sustained load` - Memory management

### 3. Cache Behavior Tests (`cache/`)

**Purpose**: Test caching functionality and performance characteristics.

**Coverage**:
- Basic cache operations (get, set, invalidation)
- Cache key generation and consistency
- TTL (Time To Live) handling
- Cache performance under load
- Error handling when cache fails

**Key Test Cases**:
- `should store and retrieve values correctly` - Basic cache operations
- `should handle TTL expiration correctly` - Time-based invalidation
- `should generate consistent keys for identical filters` - Cache key consistency
- `should cache exercise list results` - Service integration
- `should handle concurrent cache operations` - Concurrency safety

### 4. Load Tests (`load/`)

**Purpose**: Test external API integration under various load conditions.

**Coverage**:
- API response times under different load levels
- Rate limiting behavior and recovery
- Circuit breaker functionality
- Retry logic with exponential backoff
- Mixed success/failure scenarios

**Load Levels**:
- Light Load: 10 concurrent requests
- Medium Load: 50 concurrent requests  
- Heavy Load: 100 concurrent requests
- Stress Load: 200 concurrent requests

**Key Test Cases**:
- `should maintain acceptable response times under light load` - Performance baseline
- `should enforce rate limits correctly` - Rate limiting validation
- `should open circuit breaker after consecutive failures` - Circuit breaker testing
- `should handle concurrent requests efficiently` - Concurrency handling

### 5. End-to-End Tests (`../api/routers/__tests__/`)

**Purpose**: Test complete tRPC integration from client to external API.

**Coverage**:
- All tRPC endpoints (list, search, getById, getFilterOptions)
- Input validation and error handling
- Authentication and user context
- Performance and caching at the API level

## Running Tests

### Using npm scripts:

```bash
# Run all workout tests
npm run test:workout:all

# Run specific test categories
npm run test:workout:unit          # Unit tests only
npm run test:workout:integration   # Integration tests
npm run test:workout:performance   # Performance tests
npm run test:workout:cache         # Cache behavior tests
npm run test:workout:load          # Load tests
npm run test:workout:e2e           # End-to-end tests

# Run with additional options
npm run test:workout:performance -- --verbose
npm run test:workout:cache -- --coverage
```

### Using the test runner directly:

```bash
# Basic usage
node scripts/test-workout.js [test-type] [options]

# Examples
node scripts/test-workout.js integration --verbose
node scripts/test-workout.js performance --coverage
node scripts/test-workout.js all --bail
```

### Available options:
- `--verbose`: Show detailed test output
- `--coverage`: Generate coverage report
- `--watch`: Run tests in watch mode
- `--bail`: Stop on first test failure

## Test Configuration

All tests use centralized configuration from `test.config.ts`:

```typescript
export const TEST_CONFIG = {
    PERFORMANCE: {
        MAX_RESPONSE_TIME: 2000,     // 2 seconds
        CONCURRENT_USERS: 50,
        REQUESTS_PER_USER: 10,
    },
    CACHE: {
        HIT_RATE_THRESHOLD: 0.7,     // 70% cache hit rate
        DEFAULT_TTL: 5 * 60 * 1000,  // 5 minutes
    },
    LOAD: {
        SUCCESS_RATE_THRESHOLD: 0.9,  // 90% success rate
        MAX_TOTAL_TEST_TIME: 30000,   // 30 seconds
    },
};
```

## Performance Benchmarks

### Expected Performance Characteristics:

| Metric | Target | Test Coverage |
|--------|--------|---------------|
| Response Time (cached) | < 100ms | All test suites |
| Response Time (uncached) | < 2000ms | Performance, Load |
| Cache Hit Rate | > 70% | Performance, Cache |
| Success Rate (under load) | > 90% | Performance, Load |
| Concurrent Users | 50+ | Performance |
| Memory Growth | < 50MB over 100 requests | Performance |

### Load Test Scenarios:

1. **Light Load** (10 users): Baseline performance validation
2. **Medium Load** (50 users): Normal traffic simulation
3. **Heavy Load** (100 users): Peak traffic simulation
4. **Stress Load** (200 users): System limits testing

## Test Data and Mocking

### Mock Data Generation:
- 100+ mock exercises with realistic data
- 8 muscle groups, 6 equipment types, 6 body parts
- Configurable latency and failure rates
- Realistic pagination scenarios

### External API Mocking:
- Simulated network latency (100-500ms)
- Configurable failure rates (0-100%)
- Rate limiting simulation
- Circuit breaker behavior

## Monitoring and Metrics

### Performance Metrics Tracked:
- Response times (min, max, avg, p95, p99)
- Cache hit/miss rates
- Error rates and types
- Memory usage patterns
- Concurrent request handling

### Test Output Examples:

```
Performance Test Results:
  Total Time: 15234ms
  Successful Users: 48/50
  Failed Users: 2
  Average Response Time: 1247ms
  Cache Hit Rate: 73.2%
```

## Troubleshooting

### Common Issues:

1. **Tests timing out**:
   - Check network connectivity for external API calls
   - Increase timeout values in test configuration
   - Verify mock setup is correct

2. **Cache tests failing**:
   - Ensure cache service is properly initialized
   - Check TTL values are appropriate for test duration
   - Verify cache key generation is consistent

3. **Performance tests inconsistent**:
   - Run tests on dedicated hardware when possible
   - Account for system load during testing
   - Use multiple test runs for averaging

4. **Load tests failing**:
   - Check rate limiting configuration
   - Verify circuit breaker thresholds
   - Ensure adequate test timeouts

### Debug Mode:

Enable verbose logging by setting environment variables:

```bash
DEBUG=workout:* npm run test:workout:performance
LOG_LEVEL=debug npm run test:workout:integration
```

## Requirements Coverage

These tests validate the following requirements from the specification:

- **Requirement 6.1**: Performance under concurrent user load
- **Requirement 6.2**: Cache behavior and efficiency
- **External API Integration**: Rate limiting, circuit breaker, retry logic
- **Error Handling**: Graceful degradation and recovery
- **User Experience**: Complete workout browsing flows

## Continuous Integration

### CI/CD Integration:

```yaml
# Example GitHub Actions workflow
- name: Run Workout API Tests
  run: |
    npm run test:workout:unit
    npm run test:workout:integration
    npm run test:workout:performance -- --bail
```

### Performance Regression Detection:
- Baseline performance metrics stored
- Automated alerts for performance degradation
- Trend analysis over time

## Contributing

When adding new tests:

1. Follow the existing test structure and naming conventions
2. Use the centralized test configuration from `test.config.ts`
3. Include performance assertions where appropriate
4. Add comprehensive error scenario coverage
5. Update this README with new test descriptions

### Test Naming Convention:
- `*.integration.test.ts` - Integration tests
- `*.performance.test.ts` - Performance tests  
- `*.load.test.ts` - Load tests
- `*.e2e.test.ts` - End-to-end tests

### Performance Test Guidelines:
- Always include baseline measurements
- Test both success and failure scenarios
- Validate cache behavior where applicable
- Include memory usage monitoring for long-running tests