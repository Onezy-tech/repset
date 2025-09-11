# OpenAI Streaming Integration

This document describes the streaming functionality added to the OpenAI integration, including real-time AI responses, error handling, cleanup mechanisms, and fallback support.

## Overview

The streaming integration provides:
- Real-time streaming responses from OpenAI's chat completion API
- Automatic fallback to non-streaming when streaming fails
- Proper cleanup and error handling for interrupted streams
- Enhanced tRPC subscription endpoints for client integration
- Comprehensive error handling and monitoring

## Features

### 1. Streaming Chat Completion

The `streamChatCompletion` method provides real-time streaming responses:

```typescript
const request: StreamCompletionRequest = {
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: 'Hello!' }],
    stream: true,
    temperature: 0.7,
    maxTokens: 100,
};

const response = await openaiService.streamChatCompletion(request, userId);

if (response.success && response.data) {
    for await (const chunk of response.data) {
        if (chunk.choices?.[0]?.delta?.content) {
            console.log(chunk.choices[0].delta.content);
        }
    }
}
```

### 2. Automatic Fallback

The `chatCompletionWithFallback` method attempts streaming first, then falls back to regular completion:

```typescript
const response = await openaiService.chatCompletionWithFallback(
    request,
    userId,
    true // prefer streaming
);
```

### 3. Stream Cleanup

Streams provide an `abort()` method for proper cleanup:

```typescript
const stream = response.data;
if (typeof stream.abort === 'function') {
    stream.abort(); // Clean up resources
}
```

## API Endpoints

### tRPC Streaming Subscription

```typescript
// Client usage
const subscription = trpc.openai.streamChatCompletion.useSubscription({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: 'Hello!' }],
    stream: true,
});
```

### tRPC Fallback Mutation

```typescript
// Client usage
const mutation = trpc.openai.chatCompletionWithFallback.useMutation();

const result = await mutation.mutateAsync({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: 'Hello!' }],
    preferStreaming: true,
});
```

## Error Handling

### Stream Errors

The streaming implementation handles various error scenarios:

1. **Network Errors**: Automatic retry with exponential backoff
2. **Rate Limiting**: Proper rate limit handling with retry-after headers
3. **Authentication Errors**: Clear error messages without retry
4. **Stream Interruption**: Graceful cleanup and error reporting

### Error Response Format

```typescript
interface StreamError {
    error: {
        message: string;
        type: 'stream_error' | 'subscription_error' | 'api_error';
        requestId: string;
    };
}
```

## Performance Features

### Rate Limiting

- Sliding window rate limiting with burst capacity
- Per-user rate tracking
- Automatic backoff when limits are approached

### Caching

- Smart TTL calculation based on request characteristics
- LRU eviction for memory management
- Cache hit rate monitoring

### Circuit Breaker

- Automatic service protection during outages
- Configurable failure thresholds
- Recovery detection and state management

### Metrics Collection

- Request success/failure rates
- Response time tracking
- Token usage monitoring
- Cost estimation

## Configuration

### Environment Variables

```bash
# OpenAI Configuration
OPENAI_API_KEY="sk-..."
OPENAI_BASE_URL="https://api.openai.com/v1"
OPENAI_TIMEOUT="30000"
OPENAI_MAX_RETRIES="3"

# Rate Limiting
OPENAI_REQUESTS_PER_MINUTE="60"
OPENAI_TOKENS_PER_MINUTE="90000"
```

### Service Configuration

```typescript
const openaiService = new OpenAIService({
    apiKey: 'your-api-key',
    timeout: 30000,
    maxRetries: 3,
});
```

## Usage Examples

### Basic Streaming

```typescript
import { openaiService } from '@/lib/services/openai';

async function streamExample() {
    const response = await openaiService.streamChatCompletion({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'Tell me a story' }],
        stream: true,
    });

    if (response.success && response.data) {
        for await (const chunk of response.data) {
            if (chunk.choices?.[0]?.delta?.content) {
                process.stdout.write(chunk.choices[0].delta.content);
            }
        }
    }
}
```

### Fallback with Error Handling

```typescript
async function fallbackExample() {
    try {
        const response = await openaiService.chatCompletionWithFallback(
            {
                model: 'gpt-4o-mini',
                messages: [{ role: 'user', content: 'Hello!' }],
            },
            'user123',
            true // prefer streaming
        );

        if (response.success && response.data) {
            console.log(response.data.choices[0]?.message.content);
        } else {
            console.error('Request failed:', response.error?.userMessage);
        }
    } catch (error) {
        console.error('Unexpected error:', error);
    }
}
```

### Stream Cleanup

```typescript
async function cleanupExample() {
    const response = await openaiService.streamChatCompletion(request);
    
    if (response.success && response.data) {
        const stream = response.data;
        
        // Set up cleanup on user cancellation
        const cleanup = () => {
            if (typeof stream.abort === 'function') {
                stream.abort();
            }
        };
        
        // Listen for cancellation events
        process.on('SIGINT', cleanup);
        
        try {
            for await (const chunk of stream) {
                // Process chunks
            }
        } finally {
            process.off('SIGINT', cleanup);
        }
    }
}
```

## Testing

### Unit Tests

The streaming functionality includes comprehensive unit tests:

```bash
npm test src/lib/services/__tests__/openai-streaming.test.ts
```

### Integration Tests

tRPC router integration tests:

```bash
npm test src/server/api/routers/__tests__/openai-streaming.test.ts
```

### Test Coverage

- Stream creation and iteration
- Error handling scenarios
- Cleanup functionality
- Fallback mechanisms
- Rate limiting behavior
- Authentication requirements

## Monitoring

### Health Checks

```typescript
const health = await openaiService.healthCheck();
console.log('Service healthy:', health.healthy);
console.log('Rate limits:', health.details.rateLimit);
console.log('Metrics:', health.details.metrics);
```

### Performance Metrics

```typescript
const metrics = openaiService.getMetrics();
console.log('Success rate:', metrics.successRate);
console.log('Average response time:', metrics.avgResponseTime);
console.log('Cache hit rate:', metrics.cacheHitRate);
```

## Best Practices

### Client Implementation

1. **Handle Stream Interruption**: Always implement cleanup for user cancellation
2. **Error Recovery**: Provide fallback mechanisms for failed streams
3. **Rate Limiting**: Respect rate limits and implement client-side throttling
4. **User Feedback**: Show streaming progress and handle loading states

### Server Implementation

1. **Resource Cleanup**: Always clean up streams on client disconnect
2. **Error Logging**: Log errors with sufficient context for debugging
3. **Monitoring**: Track metrics for performance and cost optimization
4. **Security**: Validate inputs and sanitize outputs

### Performance Optimization

1. **Caching**: Use caching for repeated requests
2. **Rate Limiting**: Implement proper rate limiting to avoid quota exhaustion
3. **Circuit Breaking**: Use circuit breakers to handle service outages
4. **Monitoring**: Track performance metrics and optimize based on usage patterns

## Troubleshooting

### Common Issues

1. **Stream Hangs**: Check network connectivity and timeout settings
2. **Rate Limit Errors**: Implement proper backoff and retry logic
3. **Memory Leaks**: Ensure proper stream cleanup on client disconnect
4. **Authentication Failures**: Verify API key configuration and permissions

### Debug Information

Enable debug logging to troubleshoot issues:

```typescript
import { logger } from '@/lib/logger';

// Check service health
const health = await openaiService.healthCheck();
logger.info('OpenAI service health', health);

// Monitor rate limits
const rateLimits = openaiService.getRateLimitUsage();
logger.info('Rate limit usage', rateLimits);
```

## Security Considerations

1. **API Key Protection**: Never expose API keys in client-side code
2. **Input Validation**: Validate all inputs before sending to OpenAI
3. **Rate Limiting**: Implement per-user rate limiting to prevent abuse
4. **Content Filtering**: Consider implementing content filtering for user inputs
5. **Logging**: Avoid logging sensitive information or API responses

## Future Enhancements

Potential improvements for the streaming integration:

1. **WebSocket Support**: Direct WebSocket connections for lower latency
2. **Multi-Model Support**: Parallel requests to multiple models
3. **Advanced Caching**: Semantic caching based on content similarity
4. **Cost Optimization**: Dynamic model selection based on cost/performance
5. **Real-time Monitoring**: Live dashboards for usage and performance metrics