# Design Document

## Overview

This design addresses critical infrastructure issues preventing proper Razorpay payment processing and subscription management. The solution focuses on two main problems:

1. **Content Security Policy (CSP) violations** blocking Razorpay checkout scripts
2. **Redis connection failures** causing tRPC subscription queries to fail

The design provides a comprehensive approach to resolve these infrastructure issues while maintaining security best practices and ensuring reliable payment processing capabilities.

## Architecture

### Current System Analysis

Based on the console errors and codebase analysis, the current system has:

- **CSP Configuration**: Blocks `https://checkout.razorpay.com/v1/checkout.js` due to missing domain in script-src directive
- **Redis Integration**: Undefined Redis connection causing tRPC subscription queries to fail
- **Payment Processing**: Razorpay integration exists but is blocked by infrastructure issues
- **Error Handling**: Limited error handling for infrastructure failures

### Proposed Architecture Changes

```mermaid
graph TB
    A[Application Startup] --> B[Environment Validation]
    B --> C{Redis Config Valid?}
    C -->|No| D[Log Error & Exit]
    C -->|Yes| E[Initialize Redis Connection]
    
    E --> F{Redis Connected?}
    F -->|No| G[Log Warning & Continue]
    F -->|Yes| H[Enable Redis Caching]
    
    I[CSP Configuration] --> J[Load CSP Headers]
    J --> K[Add Razorpay Domains]
    K --> L[Validate CSP Security]
    
    M[Payment Page Load] --> N{CSP Allows Razorpay?}
    N -->|No| O[CSP Violation Error]
    N -->|Yes| P[Load Razorpay Scripts]
    
    P --> Q[Initialize Payment Interface]
    
    R[Subscription Query] --> S{Redis Available?}
    S -->|Yes| T[Check Cache First]
    S -->|No| U[Direct Database Query]
    
    T --> V{Cache Hit?}
    V -->|Yes| W[Return Cached Data]
    V -->|No| X[Query Database & Cache]
    
    U --> Y[Return Database Data]
    X --> Y
```

## Components and Interfaces

### 1. CSP Configuration Manager

**Purpose**: Manage Content Security Policy configuration for Razorpay integration

**Implementation Location**: `src/lib/csp/csp-config.ts`

**Key Methods**:
```typescript
interface CSPConfigManager {
  // Get CSP headers with Razorpay domains
  getCSPHeaders(): Record<string, string>
  
  // Validate CSP configuration
  validateCSPConfig(): CSPValidationResult
  
  // Add Razorpay-specific CSP directives
  addRazorpayDirectives(config: CSPConfig): CSPConfig
  
  // Log CSP violations for monitoring
  logCSPViolation(violation: CSPViolation): void
}
```

**CSP Configuration Structure**:
```typescript
interface CSPConfig {
  'script-src': string[]
  'connect-src': string[]
  'frame-src': string[]
  'img-src': string[]
  'style-src': string[]
}

interface RazorpayCSPDirectives {
  scriptSrc: ['https://checkout.razorpay.com']
  connectSrc: ['https://api.razorpay.com', 'https://checkout.razorpay.com']
  frameSrc: ['https://api.razorpay.com']
}
```

### 2. Redis Connection Manager

**Purpose**: Manage Redis connection lifecycle and provide fallback behavior

**Implementation Location**: `src/server/services/cache/redisManager.ts`

**Key Methods**:
```typescript
interface RedisConnectionManager {
  // Initialize Redis connection with validation
  initializeConnection(): Promise<RedisConnectionResult>
  
  // Check Redis connection health
  checkConnectionHealth(): Promise<boolean>
  
  // Get Redis client instance (with fallback)
  getClient(): RedisClient | null
  
  // Handle connection failures gracefully
  handleConnectionFailure(error: Error): void
  
  // Validate Redis environment configuration
  validateRedisConfig(): ConfigValidationResult
}
```

**Redis Configuration Structure**:
```typescript
interface RedisConfig {
  host: string
  port: number
  password?: string
  db?: number
  retryDelayOnFailover?: number
  maxRetriesPerRequest?: number
  lazyConnect?: boolean
}

interface RedisConnectionResult {
  success: boolean
  client?: RedisClient
  error?: Error
  fallbackMode: boolean
}
```

### 3. Enhanced Cache Service

**Purpose**: Provide caching with Redis fallback capabilities

**Implementation Location**: `src/server/services/cache/enhancedCacheService.ts`

**Key Methods**:
```typescript
interface EnhancedCacheService {
  // Get cached data with fallback to database
  get<T>(key: string, fallbackFn?: () => Promise<T>): Promise<T | null>
  
  // Set cache data (no-op if Redis unavailable)
  set(key: string, value: any, ttl?: number): Promise<boolean>
  
  // Delete cache entry
  delete(key: string): Promise<boolean>
  
  // Check if caching is available
  isCacheAvailable(): boolean
  
  // Get cache statistics
  getCacheStats(): CacheStats
}
```

### 4. Environment Configuration Validator

**Purpose**: Validate required environment variables on startup

**Implementation Location**: `src/server/config/environmentValidator.ts`

**Key Methods**:
```typescript
interface EnvironmentValidator {
  // Validate all required environment variables
  validateEnvironment(): ValidationResult
  
  // Validate Redis-specific configuration
  validateRedisEnvironment(): RedisValidationResult
  
  // Validate payment-related configuration
  validatePaymentEnvironment(): PaymentValidationResult
  
  // Get missing environment variables
  getMissingVariables(): string[]
}
```

### 5. Infrastructure Health Monitor

**Purpose**: Monitor Redis and CSP health with logging

**Implementation Location**: `src/server/services/monitoring/infrastructureMonitor.ts`

**Key Methods**:
```typescript
interface InfrastructureMonitor {
  // Monitor Redis connection health
  monitorRedisHealth(): Promise<HealthStatus>
  
  // Log CSP violations with context
  logCSPViolation(violation: CSPViolationEvent): void
  
  // Check overall infrastructure health
  checkInfrastructureHealth(): Promise<InfrastructureHealth>
  
  // Get health metrics for monitoring
  getHealthMetrics(): HealthMetrics
}
```

## Data Models

### CSP Violation Event

```typescript
interface CSPViolationEvent {
  blockedURI: string
  violatedDirective: string
  originalPolicy: string
  timestamp: Date
  userAgent?: string
  sourceFile?: string
  lineNumber?: number
}
```

### Redis Health Status

```typescript
interface RedisHealthStatus {
  connected: boolean
  lastConnectionAttempt: Date
  connectionError?: string
  latency?: number
  memoryUsage?: number
}
```

### Infrastructure Health

```typescript
interface InfrastructureHealth {
  redis: RedisHealthStatus
  csp: CSPStatus
  overall: 'healthy' | 'degraded' | 'unhealthy'
  lastChecked: Date
}
```

## Error Handling

### 1. CSP Violation Handling

**Implementation Strategy**:
```typescript
class CSPViolationHandler {
  handleViolation(violation: CSPViolationEvent): void {
    // Log violation details
    this.logger.warn('CSP Violation detected', {
      blockedURI: violation.blockedURI,
      directive: violation.violatedDirective,
      timestamp: violation.timestamp
    })
    
    // Check if it's a known Razorpay violation
    if (this.isRazorpayViolation(violation)) {
      this.handleRazorpayViolation(violation)
    }
    
    // Send to monitoring system
    this.monitoringService.recordCSPViolation(violation)
  }
  
  private handleRazorpayViolation(violation: CSPViolationEvent): void {
    // Provide user-friendly error message
    this.notificationService.showPaymentError(
      'Payment system temporarily unavailable. Please try again.'
    )
    
    // Log specific Razorpay CSP issue
    this.logger.error('Razorpay CSP violation - payment processing blocked', {
      violation,
      suggestedFix: 'Add https://checkout.razorpay.com to script-src CSP directive'
    })
  }
}
```

### 2. Redis Connection Error Handling

**Implementation Strategy**:
```typescript
class RedisErrorHandler {
  handleConnectionError(error: Error): void {
    this.logger.error('Redis connection failed', {
      error: error.message,
      stack: error.stack,
      timestamp: new Date()
    })
    
    // Enable fallback mode
    this.cacheService.enableFallbackMode()
    
    // Notify monitoring
    this.monitoringService.recordRedisFailure(error)
  }
  
  handleQueryError(operation: string, error: Error): void {
    this.logger.warn(`Redis operation failed: ${operation}`, {
      error: error.message,
      fallbackEnabled: true
    })
    
    // Continue with database query
    return this.performDatabaseFallback(operation)
  }
}
```

### 3. Environment Configuration Errors

**Implementation Strategy**:
```typescript
class ConfigurationErrorHandler {
  handleMissingRedisConfig(): void {
    const requiredVars = ['REDIS_HOST', 'REDIS_PORT', 'REDIS_PASSWORD']
    const missing = this.getMissingVariables(requiredVars)
    
    this.logger.error('Redis configuration incomplete', {
      missingVariables: missing,
      suggestion: 'Please set required Redis environment variables'
    })
    
    // Provide clear setup instructions
    this.logSetupInstructions()
  }
  
  private logSetupInstructions(): void {
    this.logger.info('Redis Setup Instructions', {
      steps: [
        'Install Redis server locally or use cloud Redis service',
        'Set REDIS_HOST environment variable',
        'Set REDIS_PORT environment variable (default: 6379)',
        'Set REDIS_PASSWORD if authentication is required',
        'Restart the application'
      ]
    })
  }
}
```

## Testing Strategy

### 1. CSP Configuration Tests

**Unit Tests**:
```typescript
describe('CSP Configuration', () => {
  test('should include Razorpay domains in script-src', () => {
    const config = cspManager.getCSPHeaders()
    expect(config['Content-Security-Policy']).toContain('https://checkout.razorpay.com')
  })
  
  test('should validate CSP configuration security', () => {
    const result = cspManager.validateCSPConfig()
    expect(result.isSecure).toBe(true)
    expect(result.vulnerabilities).toHaveLength(0)
  })
  
  test('should handle CSP violations gracefully', () => {
    const violation = createMockCSPViolation()
    expect(() => cspManager.logCSPViolation(violation)).not.toThrow()
  })
})
```

**Integration Tests**:
```typescript
describe('CSP Integration', () => {
  test('should allow Razorpay script loading', async () => {
    const response = await request(app)
      .get('/payment')
      .expect(200)
    
    // Verify CSP headers allow Razorpay
    const cspHeader = response.headers['content-security-policy']
    expect(cspHeader).toContain('https://checkout.razorpay.com')
  })
})
```

### 2. Redis Connection Tests

**Unit Tests**:
```typescript
describe('Redis Connection Manager', () => {
  test('should initialize Redis connection successfully', async () => {
    const result = await redisManager.initializeConnection()
    expect(result.success).toBe(true)
    expect(result.client).toBeDefined()
  })
  
  test('should handle Redis connection failures gracefully', async () => {
    mockRedisFailure()
    const result = await redisManager.initializeConnection()
    expect(result.success).toBe(false)
    expect(result.fallbackMode).toBe(true)
  })
  
  test('should validate Redis environment configuration', () => {
    const result = redisManager.validateRedisConfig()
    expect(result.isValid).toBe(true)
  })
})
```

**Integration Tests**:
```typescript
describe('Redis Integration', () => {
  test('should cache subscription data when Redis is available', async () => {
    const subscriptionData = await subscriptionService.getSubscription('test-id')
    
    // Verify data was cached
    const cached = await cacheService.get('subscription:test-id')
    expect(cached).toEqual(subscriptionData)
  })
  
  test('should fallback to database when Redis is unavailable', async () => {
    await redisManager.disconnect()
    
    const subscriptionData = await subscriptionService.getSubscription('test-id')
    expect(subscriptionData).toBeDefined()
  })
})
```

### 3. Error Handling Tests

**Unit Tests**:
```typescript
describe('Error Handling', () => {
  test('should handle CSP violations without crashing', () => {
    const violation = createCSPViolation('https://checkout.razorpay.com/v1/checkout.js')
    expect(() => cspHandler.handleViolation(violation)).not.toThrow()
  })
  
  test('should provide fallback behavior for Redis failures', async () => {
    mockRedisError()
    const result = await cacheService.get('test-key', () => Promise.resolve('fallback'))
    expect(result).toBe('fallback')
  })
})
```

### 4. Environment Configuration Tests

**Unit Tests**:
```typescript
describe('Environment Validation', () => {
  test('should detect missing Redis configuration', () => {
    delete process.env.REDIS_HOST
    const result = environmentValidator.validateRedisEnvironment()
    expect(result.isValid).toBe(false)
    expect(result.missingVariables).toContain('REDIS_HOST')
  })
  
  test('should validate complete environment configuration', () => {
    setValidEnvironmentVariables()
    const result = environmentValidator.validateEnvironment()
    expect(result.isValid).toBe(true)
  })
})
```

## Implementation Notes

### 1. CSP Configuration

**Next.js Configuration**:
```typescript
// next.config.mjs
const cspConfig = {
  'script-src': [
    "'self'",
    "'unsafe-inline'",
    "'unsafe-eval'",
    "https://maps.googleapis.com",
    "https://maps.gstatic.com",
    "https://*.clerk.accounts.dev",
    "https://clerk.com",
    "https://clerk.repset.onezy.in",
    "https://challenges.cloudflare.com",
    "https://checkout.razorpay.com" // Add Razorpay domain
  ],
  'connect-src': [
    "'self'",
    "https://api.razorpay.com",
    "https://checkout.razorpay.com"
  ],
  'frame-src': [
    "'self'",
    "https://api.razorpay.com"
  ]
}
```

**Middleware Implementation**:
```typescript
// src/middleware.ts
export function middleware(request: NextRequest) {
  const response = NextResponse.next()
  
  // Add CSP headers
  const cspHeader = cspManager.getCSPHeaders()['Content-Security-Policy']
  response.headers.set('Content-Security-Policy', cspHeader)
  
  return response
}
```

### 2. Redis Configuration

**Environment Variables**:
```bash
# Required Redis configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
REDIS_DB=0

# Optional Redis configuration
REDIS_RETRY_DELAY=100
REDIS_MAX_RETRIES=3
REDIS_LAZY_CONNECT=true
```

**Connection Initialization**:
```typescript
// src/server/services/cache/redisManager.ts
export class RedisManager {
  private client: RedisClient | null = null
  
  async initializeConnection(): Promise<RedisConnectionResult> {
    try {
      const config = this.validateAndGetConfig()
      this.client = new Redis(config)
      
      await this.client.ping()
      
      return {
        success: true,
        client: this.client,
        fallbackMode: false
      }
    } catch (error) {
      this.logger.error('Redis connection failed', { error })
      
      return {
        success: false,
        error: error as Error,
        fallbackMode: true
      }
    }
  }
}
```

### 3. Fallback Behavior

**Cache Service with Fallback**:
```typescript
export class EnhancedCacheService {
  async get<T>(key: string, fallbackFn?: () => Promise<T>): Promise<T | null> {
    if (this.redisManager.isConnected()) {
      try {
        const cached = await this.redisManager.getClient()?.get(key)
        if (cached) {
          return JSON.parse(cached)
        }
      } catch (error) {
        this.logger.warn('Redis get failed, using fallback', { key, error })
      }
    }
    
    // Fallback to provided function or return null
    return fallbackFn ? await fallbackFn() : null
  }
}
```

### 4. Monitoring and Logging

**Infrastructure Health Monitoring**:
```typescript
export class InfrastructureMonitor {
  async checkInfrastructureHealth(): Promise<InfrastructureHealth> {
    const redisHealth = await this.monitorRedisHealth()
    const cspStatus = this.checkCSPStatus()
    
    return {
      redis: redisHealth,
      csp: cspStatus,
      overall: this.calculateOverallHealth(redisHealth, cspStatus),
      lastChecked: new Date()
    }
  }
  
  logCSPViolation(violation: CSPViolationEvent): void {
    this.logger.warn('CSP Violation', {
      blockedURI: violation.blockedURI,
      violatedDirective: violation.violatedDirective,
      timestamp: violation.timestamp,
      category: 'CSP_VIOLATION',
      severity: 'MEDIUM',
      actionability: 'ACTIONABLE'
    })
  }
}
```

### 5. Security Considerations

**CSP Security**:
- Only allow specific Razorpay domains, not wildcards
- Regularly review and update CSP configuration
- Monitor CSP violations for potential security issues
- Use nonce-based CSP for inline scripts where possible

**Redis Security**:
- Use authentication for Redis connections
- Encrypt Redis connections in production
- Implement proper access controls for Redis
- Regular security updates for Redis server

### 6. Performance Optimization

**Redis Caching Strategy**:
- Cache frequently accessed subscription data
- Implement cache invalidation on data updates
- Use appropriate TTL values for different data types
- Monitor cache hit rates and optimize accordingly

**CSP Performance**:
- Minimize CSP header size
- Use efficient CSP directives
- Avoid overly complex CSP rules
- Cache CSP headers where appropriate