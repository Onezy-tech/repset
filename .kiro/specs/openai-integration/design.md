# Design Document

## Overview

The OpenAI integration will be implemented as a centralized service that follows the existing project architecture patterns. The integration will consist of a tRPC router for API endpoints, a service layer for OpenAI interactions, proper TypeScript types, and comprehensive error handling that integrates with the existing error management system.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[Client Components] --> B[tRPC Client]
    B --> C[OpenAI Router]
    C --> D[OpenAI Service]
    D --> E[OpenAI API]
    
    C --> F[Error Handler]
    D --> G[Rate Limiter]
    D --> H[Response Cache]
    
    I[Environment Config] --> D
    J[Logger] --> F
```

### Integration Points

- **tRPC Router**: New `openaiRouter` added to the existing `appRouter`
- **Service Layer**: Centralized `OpenAIService` class for API interactions
- **Error Handling**: Integration with existing error handling system in `src/lib/errors/`
- **Environment**: OpenAI API key added to environment configuration
- **Types**: TypeScript definitions for all OpenAI interactions

## Components and Interfaces

### 1. Environment Configuration

**File**: Update `.env.example` and environment validation
- Add `OPENAI_API_KEY` environment variable
- Integrate with existing environment validation patterns

### 2. OpenAI Service Layer

**File**: `src/lib/services/openai.ts`

```typescript
interface OpenAIServiceConfig {
  apiKey: string;
  baseURL?: string;
  timeout?: number;
  maxRetries?: number;
}

interface ChatCompletionRequest {
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

interface ChatCompletionResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finishReason: string;
  }>;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

class OpenAIService {
  // Core methods for API interaction
  async chatCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse>
  async streamChatCompletion(request: ChatCompletionRequest): Promise<ReadableStream>
  // Error handling and retry logic
  // Rate limiting and caching
}
```

### 3. tRPC Router

**File**: `src/server/api/routers/openai.ts`

```typescript
export const openaiRouter = router({
  chatCompletion: protectedProcedure
    .input(chatCompletionSchema)
    .mutation(async ({ input, ctx }) => {
      // Implementation with error handling
    }),
    
  streamChatCompletion: protectedProcedure
    .input(streamChatCompletionSchema)
    .subscription(async ({ input, ctx }) => {
      // Streaming implementation
    }),
    
  getModels: protectedProcedure
    .query(async ({ ctx }) => {
      // Available models endpoint
    }),
});
```

### 4. Type Definitions

**File**: `src/types/openai.ts`

Complete TypeScript definitions for:
- OpenAI API request/response types
- Service configuration types
- Error types specific to OpenAI operations
- Streaming response types

### 5. Error Handling Integration

**File**: `src/lib/errors/openai-errors.ts`

Custom error classes that extend the existing error handling system:
- `OpenAIAPIError` - API-specific errors
- `OpenAIRateLimitError` - Rate limiting errors
- `OpenAIAuthenticationError` - Authentication failures
- `OpenAITimeoutError` - Request timeout errors

## Data Models

### Request/Response Models

```typescript
// Chat completion request
interface ChatCompletionRequest {
  model: 'gpt-3.5-turbo' | 'gpt-4' | 'gpt-4-turbo';
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  user?: string; // For tracking and abuse prevention
}

// Chat message
interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  name?: string;
}

// Usage tracking
interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost?: number;
}
```

### Configuration Models

```typescript
interface OpenAIConfig {
  apiKey: string;
  baseURL: string;
  timeout: number;
  maxRetries: number;
  defaultModel: string;
  rateLimits: {
    requestsPerMinute: number;
    tokensPerMinute: number;
  };
}
```

## Error Handling

### Error Categories

1. **Authentication Errors**
   - Invalid API key
   - Expired API key
   - Insufficient permissions

2. **Rate Limiting Errors**
   - Requests per minute exceeded
   - Tokens per minute exceeded
   - Daily quota exceeded

3. **API Errors**
   - Invalid request format
   - Model not available
   - Content policy violations

4. **Network Errors**
   - Connection timeout
   - Network unreachable
   - Service unavailable

### Error Response Format

Following the existing error handling pattern:

```typescript
interface OpenAIErrorResponse {
  code: string;
  userMessage: string;
  requestId: string;
  context: {
    model?: string;
    tokensUsed?: number;
    retryAfter?: number;
  };
}
```

### Retry Strategy

- Exponential backoff for rate limit errors
- Immediate retry for network timeouts (up to 3 attempts)
- No retry for authentication or validation errors
- Configurable retry limits per error type

## Testing Strategy

### Unit Tests

**File**: `src/lib/services/__tests__/openai.test.ts`

Test coverage for:
- Service initialization and configuration
- API request/response handling
- Error scenarios and error handling
- Rate limiting behavior
- Caching functionality
- Retry logic

### Integration Tests

**File**: `src/server/api/routers/__tests__/openai.test.ts`

Test coverage for:
- tRPC router endpoints
- Authentication and authorization
- Input validation
- Error propagation
- Context handling

### Mock Strategy

- Mock OpenAI API responses for consistent testing
- Test both success and error scenarios
- Validate error handling integration
- Test streaming responses

### Test Data

- Sample chat completion requests/responses
- Various error response scenarios
- Rate limit simulation data
- Performance benchmarking data

## Performance Considerations

### Caching Strategy

- Cache frequently requested completions (with TTL)
- Cache model information and capabilities
- Implement cache invalidation for user-specific content
- Use Redis or in-memory cache based on deployment

### Rate Limiting

- Implement client-side rate limiting to prevent API quota exhaustion
- Track usage per user/session
- Provide usage feedback to users
- Implement graceful degradation when limits are approached

### Streaming Support

- Support streaming responses for real-time AI interactions
- Implement proper cleanup for interrupted streams
- Handle backpressure in streaming scenarios
- Provide fallback to non-streaming for compatibility

### Monitoring and Observability

- Log API usage and costs
- Monitor response times and error rates
- Track token usage and costs per user/feature
- Alert on quota approaching or errors spiking

## Security Considerations

### API Key Management

- Store API key in environment variables only
- Never log or expose API key in responses
- Implement key rotation capability
- Use different keys for different environments

### Input Validation

- Validate all inputs before sending to OpenAI
- Sanitize user content to prevent prompt injection
- Implement content filtering for inappropriate requests
- Rate limit per user to prevent abuse

### Data Privacy

- Don't log user messages or AI responses containing PII
- Implement data retention policies
- Provide user control over data usage
- Comply with privacy regulations (GDPR, etc.)

## Configuration

### Environment Variables

```bash
# OpenAI Configuration
OPENAI_API_KEY="sk-..."
OPENAI_BASE_URL="https://api.openai.com/v1"  # Optional, defaults to OpenAI
OPENAI_TIMEOUT="30000"  # Optional, defaults to 30 seconds
OPENAI_MAX_RETRIES="3"  # Optional, defaults to 3
OPENAI_DEFAULT_MODEL="gpt-3.5-turbo"  # Optional

# Rate Limiting
OPENAI_REQUESTS_PER_MINUTE="60"  # Optional
OPENAI_TOKENS_PER_MINUTE="90000"  # Optional
```

### Runtime Configuration

- Model selection per request
- Temperature and creativity settings
- Token limits per request type
- User-specific rate limits
- Feature flags for different AI capabilities