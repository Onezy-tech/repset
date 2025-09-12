# OpenAI Service Performance Optimizations

This document describes the comprehensive performance optimizations implemented in the OpenAI service integration.

## Overview

The OpenAI service has been enhanced with advanced rate limiting, caching, retry logic, and performance monitoring capabilities to ensure optimal performance, reliability, and cost efficiency.

## 1. Enhanced Rate Limiting

### Sliding Window Algorithm
- **Implementation**: Uses 10-second windows instead of simple counters
- **Benefits**: Smoother rate limiting, prevents sudden bursts
- **Burst Capacity**: Allows 150% of configured limits for short periods
- **Automatic Cleanup**: Removes old tracking data every 30 seconds

### Features
```typescript
// Get current usage percentage
const usage = openaiService.getRateLimitUsage();
console.log(`Requests: ${usage.requests}%, Tokens: ${usage.tokens}%`);

// Check if request can be made
const canMakeRequest = rateLimiter.canMakeRequest(estimatedTokens);
```

### Configuration
```env
OPENAI_REQUESTS_PER_MINUTE=60
OPENAI_TOKENS_PER_MINUTE=90000
```

## 2. Smart Caching System

### LRU (Least Recently Used) Eviction
- **Cache Size**: 200 entries maximum
- **Eviction Policy**: Removes least recently accessed items
- **Access Tracking**: Monitors usage patterns for optimization

### Dynamic TTL Calculation
The cache intelligently calculates TTL based on request characteristics:

- **Short Messages** (< 100 chars): 2x default TTL
- **Low Temperature** (< 0.3): 1.5x default TTL  
- **Short Responses** (< 200 chars): 1.3x default TTL
- **Default TTL**: 5 minutes
- **Maximum TTL**: 1 hour
- **Minimum TTL**: 1 minute

### Cache Statistics
```typescript
const stats = openaiService.getCacheStats();
console.log({
    size: stats.size,           // Current cache size
    hitRate: stats.hitRate,     // Cache hit percentage
    avgTTL: stats.avgTTL        // Average TTL in seconds
});
```

## 3. Circuit Breaker Pattern

### States
- **CLOSED**: Normal operation
- **OPEN**: Service temporarily unavailable (after 5 consecutive failures)
- **HALF_OPEN**: Testing recovery (allows 3 test requests)

### Configuration
- **Failure Threshold**: 5 consecutive failures
- **Recovery Timeout**: 60 seconds
- **Half-Open Limit**: 3 test requests

### Usage
```typescript
const status = openaiService.getCircuitBreakerStatus();
console.log({
    state: status.state,        // CLOSED, OPEN, or HALF_OPEN
    failures: status.failures,  // Consecutive failure count
    lastFailure: status.lastFailure // Last failure timestamp
});
```

## 4. Enhanced Retry Logic

### Exponential Backoff with Jitter
- **Base Delay**: 1 second
- **Exponential Factor**: 2x per attempt
- **Maximum Delay**: 30 seconds
- **Jitter**: ±25% randomization to prevent thundering herd

### Rate Limit Aware Retries
- Uses `Retry-After` header when available
- Respects API rate limit signals
- No retry for authentication or validation errors

### Timeout Handling
```typescript
// Configurable timeouts per request
const response = await openaiService.chatCompletion(request, userId);
```

## 5. Performance Monitoring

### Comprehensive Metrics
```typescript
const metrics = openaiService.getMetrics();
console.log({
    totalRequests: metrics.totalRequests,
    successRate: metrics.successRate,           // Percentage
    avgResponseTime: metrics.avgResponseTime,   // Milliseconds
    cacheHitRate: metrics.cacheHitRate,        // Percentage
    totalTokensUsed: metrics.totalTokensUsed,
    estimatedCost: metrics.estimatedCost        // USD
});
```

### Real-time Monitoring
- Request success/failure tracking
- Response time measurement
- Token usage and cost estimation
- Cache performance analysis

## 6. Health Check Enhancements

### Detailed Health Status
```typescript
const health = await openaiService.healthCheck();
console.log({
    healthy: health.healthy,
    details: {
        circuitBreaker: health.details.circuitBreaker,
        rateLimit: health.details.rateLimit,
        cache: health.details.cache,
        metrics: health.details.metrics
    }
});
```

## 7. Configuration Options

### Environment Variables
```env
# Core Configuration
OPENAI_API_KEY="sk-your_api_key_here"
OPENAI_BASE_URL="https://api.openai.com/v1"
OPENAI_TIMEOUT="30000"
OPENAI_MAX_RETRIES="3"
OPENAI_DEFAULT_MODEL="gpt-3.5-turbo"

# Rate Limiting
OPENAI_REQUESTS_PER_MINUTE="60"
OPENAI_TOKENS_PER_MINUTE="90000"
```

### Service Configuration
```typescript
const service = new OpenAIService({
    apiKey: 'your-api-key',
    timeout: 30000,      // 30 seconds
    maxRetries: 3,       // Maximum retry attempts
    baseURL: 'https://api.openai.com/v1'
});
```

## 8. Usage Examples

### Basic Chat Completion with Monitoring
```typescript
const startTime = Date.now();
const response = await openaiService.chatCompletion({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: 'Hello!' }],
    temperature: 0.7,
    maxTokens: 150
});

if (response.success) {
    console.log('Response:', response.data.choices[0].message.content);
    console.log('Tokens used:', response.data.usage.totalTokens);
} else {
    console.error('Error:', response.error?.userMessage);
}

// Check performance metrics
const metrics = openaiService.getMetrics();
console.log('Service performance:', metrics);
```

### Streaming with Performance Monitoring
```typescript
const stream = await openaiService.streamChatCompletion({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: 'Tell me a story' }],
    stream: true
});

if (stream.success) {
    // Handle streaming response
    for await (const chunk of stream.data) {
        console.log(chunk.choices[0]?.delta?.content || '');
    }
}
```

## 9. Best Practices

### Rate Limit Management
- Monitor usage percentage regularly
- Implement graceful degradation when limits are approached
- Use caching for repeated requests

### Error Handling
- Always check circuit breaker status before making requests
- Implement proper fallback mechanisms
- Log performance metrics for monitoring

### Cost Optimization
- Use caching for frequently requested content
- Monitor token usage and estimated costs
- Implement request deduplication

### Performance Monitoring
- Set up alerts for high failure rates
- Monitor response times and cache hit rates
- Track token usage trends

## 10. Troubleshooting

### High Failure Rate
1. Check circuit breaker status
2. Verify API key and configuration
3. Monitor rate limit usage
4. Review error logs for patterns

### Poor Performance
1. Check cache hit rate
2. Monitor response times
3. Verify network connectivity
4. Review retry patterns

### Rate Limit Issues
1. Check current usage percentage
2. Verify rate limit configuration
3. Implement request queuing if needed
4. Consider upgrading API limits

## Conclusion

These performance optimizations provide a robust, scalable, and cost-effective OpenAI integration that can handle production workloads while maintaining high availability and performance standards.