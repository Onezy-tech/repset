/**
 * TypeScript type definitions for OpenAI integration
 * Provides comprehensive types for API requests, responses, configuration, and error handling
 */

// ============================================================================
// Configuration Types
// ============================================================================

export interface OpenAIServiceConfig {
    apiKey: string;
    baseURL?: string;
    timeout?: number;
    maxRetries?: number;
}

export interface OpenAIConfig {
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

// ============================================================================
// Chat Completion Types
// ============================================================================

export type ChatMessageRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
    role: ChatMessageRole;
    content: string;
    name?: string;
}

export type OpenAIModel =
    | 'gpt-3.5-turbo'
    | 'gpt-4'
    | 'gpt-4-turbo'
    | 'gpt-4o-mini'
    | 'gpt-4o';

export interface ChatCompletionRequest {
    model: OpenAIModel;
    messages: ChatMessage[];
    temperature?: number;
    maxTokens?: number;
    stream?: boolean;
    user?: string;
    topP?: number;
    frequencyPenalty?: number;
    presencePenalty?: number;
    stop?: string | string[];
}

export interface TokenUsage {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    estimatedCost?: number;
}

export interface ChatCompletionChoice {
    index: number;
    message: {
        role: ChatMessageRole;
        content: string;
    };
    finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls' | null;
}

export interface ChatCompletionResponse {
    id: string;
    object: 'chat.completion';
    created: number;
    model: string;
    choices: ChatCompletionChoice[];
    usage: TokenUsage;
    systemFingerprint?: string;
}

// ============================================================================
// Streaming Types
// ============================================================================

export interface ChatCompletionStreamChoice {
    index: number;
    delta: {
        role?: ChatMessageRole;
        content?: string;
    };
    finishReason?: 'stop' | 'length' | 'content_filter' | 'tool_calls' | null;
}

export interface ChatCompletionStreamResponse {
    id: string;
    object: 'chat.completion.chunk';
    created: number;
    model: string;
    choices: ChatCompletionStreamChoice[];
    systemFingerprint?: string;
}

export interface StreamCompletionRequest extends Omit<ChatCompletionRequest, 'stream'> {
    stream: true;
}

// ============================================================================
// Error Types
// ============================================================================

export interface OpenAIErrorResponse {
    code: string;
    userMessage: string;
    requestId: string;
    context: {
        model?: string;
        tokensUsed?: number;
        retryAfter?: number;
        errorType?: OpenAIErrorType;
    };
}

export type OpenAIErrorType =
    | 'authentication'
    | 'rate_limit'
    | 'api_error'
    | 'network_error'
    | 'timeout'
    | 'invalid_request'
    | 'content_policy'
    | 'insufficient_quota';

export interface OpenAIAPIErrorDetails {
    message: string;
    type: string;
    param?: string;
    code?: string;
}

export interface OpenAIAPIError {
    error: OpenAIAPIErrorDetails;
}

// ============================================================================
// Service Response Types
// ============================================================================

export interface ServiceResponse<T> {
    success: boolean;
    data?: T;
    error?: OpenAIErrorResponse;
}

export interface ChatCompletionServiceResponse extends ServiceResponse<ChatCompletionResponse> { }

export interface StreamServiceResponse extends ServiceResponse<AsyncGenerator<ChatCompletionStreamResponse, void, unknown>> { }

export interface EnhancedStreamResponse extends AsyncGenerator<ChatCompletionStreamResponse, void, unknown> {
    abort?: () => void;
}

// ============================================================================
// Model Information Types
// ============================================================================

export interface ModelInfo {
    id: string;
    object: 'model';
    created: number;
    ownedBy: string;
}

export interface ModelsResponse {
    object: 'list';
    data: ModelInfo[];
}

// ============================================================================
// Rate Limiting Types
// ============================================================================

export interface RateLimitInfo {
    requestsRemaining: number;
    tokensRemaining: number;
    resetTime: Date;
    retryAfter?: number;
}

export interface RateLimitConfig {
    requestsPerMinute: number;
    tokensPerMinute: number;
    enableRetry: boolean;
    maxRetries: number;
    backoffMultiplier: number;
}

// ============================================================================
// Cache Types
// ============================================================================

export interface CacheEntry<T> {
    data: T;
    timestamp: number;
    ttl: number;
}

export interface CacheConfig {
    enabled: boolean;
    ttlSeconds: number;
    maxEntries: number;
}

// ============================================================================
// Utility Types
// ============================================================================

export type RequiredConfig = Required<Pick<OpenAIServiceConfig, 'apiKey'>>;
export type OptionalConfig = Partial<Omit<OpenAIServiceConfig, 'apiKey'>>;

export interface RequestMetadata {
    requestId: string;
    timestamp: number;
    model: string;
    tokensUsed?: number;
    responseTime?: number;
}

// ============================================================================
// Validation Schema Types (for tRPC integration)
// ============================================================================

export interface ChatCompletionInput {
    model: OpenAIModel;
    messages: ChatMessage[];
    temperature?: number;
    maxTokens?: number;
    user?: string;
}

export interface StreamChatCompletionInput extends ChatCompletionInput {
    stream: true;
}

// ============================================================================
// All types are exported individually above for easy importing
// ============================================================================
