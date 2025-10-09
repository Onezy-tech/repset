# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## 🎯 Project Overview

Repset is a comprehensive gym management SaaS platform built with Next.js 14, featuring multi-tenant architecture, comprehensive RBAC system, real-time features, IoT device integration, and AI-powered support.

### Key Technologies
- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Radix UI
- **Backend**: tRPC, Prisma, PostgreSQL, Clerk Auth
- **Real-time**: WebSocket, OpenAI streaming integration
- **Infrastructure**: Vercel deployment, comprehensive monitoring

## 🛠️ Essential Commands

### Development Setup
```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Start development server
npm run dev

# Start with host binding (for network access)
npm run dev:host

# Start with Turbopack (faster builds)
npm run dev:turbo
```

### Database Operations
```bash
# Open Prisma Studio (database GUI)
npx prisma studio

# Create and apply new migration
npx prisma migrate dev --name [migration-name]

# Reset database (development only)
npx prisma migrate reset

# Seed database with sample data
npm run db:seed

# Push schema changes without migration
npx prisma db:push
```

### Testing & Quality
```bash
# Run tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run specific test suites
npm run test:workout         # All workout tests
npm run test:workout:unit    # Unit tests only
npm run test:workout:integration  # Integration tests
npm run test:workout:e2e     # End-to-end tests
npm run test:workout:performance # Performance tests
npm run test:workout:cache   # Cache tests
npm run test:workout:load    # Load tests
npm run test:workout:all     # All workout tests

# Lint code
npm run lint

# Fix lint issues
npm run lint:fix

# Format code
npm run format

# Check formatting
npm run format:check

# Type check
npm run type-check

# Type check for CI
npm run type-check:ci
```

### Build & Deployment
```bash
# Build for production
npm run build

# Build for CI (without linting)
npm run build:ci

# Build with bundle analyzer
npm run build:analyze

# Start production server locally
npm run start

# Clean build artifacts
npm run clean

# Deploy to Vercel
vercel --prod
```

### Security Testing
```bash
# Test Razorpay CSP configuration
npm run test:csp

# Test CSP in development
npm run test:csp:dev
```

## 🏗️ Architecture Overview

### Multi-Tenant Structure
The application follows a sophisticated multi-tenant architecture with three main access levels:

**Route Organization:**
- `src/app/(main)/` - Public marketing pages
- `src/app/(auth)/` - Authentication flows
- `src/app/[gymId]/` - Tenant-specific pages per gym
- `src/app/superadmin/` - Platform administration
- `src/app/api/` - HTTP API routes and webhooks

### Core Architecture Layers

**1. tRPC API Layer (`src/server/api/`)**
- Type-safe API with end-to-end TypeScript
- Comprehensive RBAC middleware with platform and gym-level permissions
- Security-first design with audit logging
- Performance-optimized with caching and bulk operations

**Key routers:**
- `gym`: Gym management operations
- `platform`: Platform-wide operations
- `user`: User management
- `memberProfile`: Member profile operations
- `superAdmin`: Super admin operations
- `admin`: Admin operations
- `openai`: AI integration
- `workout`: Exercise and fitness features

**2. Service Layer (`src/server/services/`)**
- Business logic separated from API routes
- Modular services: gym/, platform/, permission/, security/
- Comprehensive error handling and monitoring
- Cache management and performance optimization

**3. Component Architecture (`src/components/`)**
- Feature-based organization (admin/, member/, staff/)
- Comprehensive error boundaries and graceful degradation
- Real-time UI updates via WebSocket integration
- Accessible design with Radix UI primitives

### Permission System (RBAC)

**Two-Tier Permission Model:**
```
Platform Level: SUPERADMIN → ADMIN → USER
Gym Level (per gym): ADMIN → STAFF → MEMBER
```

**Key Services:**
- `PermissionService`: Core permission validation with caching
- `SecurityAuditor`: Comprehensive audit logging and monitoring
- `CachedPermissionService`: Performance-optimized permission checks

### Real-time & Integration Features

**WebSocket Integration (`src/app/api/realtime/`)**
- Real-time chat and messaging
- Live attendance updates
- Payment status notifications


**AI Integration (`src/lib/services/openai.ts`)**
- Streaming AI responses with automatic fallback
- Rate limiting and cost optimization
- Circuit breaker patterns for reliability

## 🧩 Development Patterns

### tRPC Usage Patterns
```typescript
// Query pattern with proper error handling
const { data, isLoading, error } = api.gym.members.getMembers.useQuery({
  gymId,
  filters: { status: 'active' }
}, {
  enabled: !!gymId,
  retry: (failureCount, error) => {
    // Custom retry logic for different error types
    return failureCount < 3 && error.data?.code !== 'FORBIDDEN';
  }
});

// Mutation with optimistic updates
const createMember = api.gym.members.createMember.useMutation({
  onMutate: async (newMember) => {
    // Optimistic update
    await utils.gym.members.getMembers.cancel({ gymId });
    utils.gym.members.getMembers.setData({ gymId }, (old) => 
      old ? [...old, { ...newMember, id: 'temp-id' }] : [newMember]
    );
  },
  onSuccess: () => {
    utils.gym.members.getMembers.invalidate({ gymId });
  },
  onError: (err, variables, context) => {
    // Revert optimistic update on error
    utils.gym.members.getMembers.setData({ gymId }, context?.previousData);
  }
});
```

### Component Structure Pattern
```typescript
// Standard component structure with security and error handling
export default function FeaturePage() {
  const params = useParams();
  const gymId = params.gymId as string;
  
  // Security check at component level
  const { hasPermission } = useGymAccess(gymId, 'member_management');
  
  // Data fetching with error boundaries
  const { data, isLoading, error } = api.gym.feature.getItems.useQuery(
    { gymId },
    { enabled: !!gymId && hasPermission }
  );
  
  // Loading and error states
  if (isLoading) return <LoadingSkeleton />;
  if (error) return <ErrorDisplay error={error} />;
  if (!hasPermission) return <UnauthorizedAccess />;
  
  return (
    <ErrorBoundary fallback={<FeatureErrorFallback />}>
      <FeatureContent data={data} />
    </ErrorBoundary>
  );
}
```

### Service Layer Pattern
```typescript
// Service functions with comprehensive error handling and security
export async function createFeature(
  ctx: ServiceContext,
  input: CreateFeatureInput
) {
  return await withServiceErrorHandling(
    async () => {
      // 1. Permission validation
      await validateGymAccess(ctx, input.gymId);
      
      // 2. Business logic validation
      await validateFeatureRules(input);
      
      // 3. Database operation with transaction
      const result = await ctx.prisma.$transaction(async (tx) => {
        const feature = await tx.feature.create({
          data: { ...input, createdBy: ctx.user.id }
        });
        
        // Update related entities
        await updateFeatureMetrics(tx, input.gymId);
        
        return feature;
      });
      
      // 4. Cache invalidation
      await invalidateFeatureCache(input.gymId);
      
      return result;
    },
    {
      operationName: 'createFeature',
      userId: ctx.user.id,
      context: { gymId: input.gymId }
    }
  );
}
```

## 🔐 Security Best Practices

### Permission Checking
Always implement multi-layer permission checks:
```typescript
// 1. Middleware level (tRPC procedures)
export const adminProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireAdminRole);

// 2. Service level validation
await permissionService.hasGymPermission(userId, gymId, 'admin');

// 3. Component level guards
const { hasPermission } = useGymAccess(gymId, 'admin');
```

### Error Handling
Use the centralized error handling system:
```typescript
// Service errors with context
throw new SecurityError('Insufficient permissions', {
  userId,
  gymId,
  requiredPermission: 'admin'
});

// Client-side error boundaries
<ErrorBoundary 
  fallback={<ComponentErrorFallback />}
  onError={(error, errorInfo) => {
    logError(error, { component: 'FeatureComponent', ...errorInfo });
  }}
>
  <FeatureComponent />
</ErrorBoundary>
```

### Audit Logging
Security-sensitive operations are automatically logged:
```typescript
// Automatic logging via middleware for API calls
// Manual logging for custom operations
await securityAuditor.logAction({
  userId: ctx.user.id,
  action: 'custom_operation',
  resource: 'gym',
  resourceId: gymId,
  success: true,
  metadata: { operationDetails }
});
```

## 🚀 Performance Considerations

### Caching Strategy
The application uses multi-level caching:
```typescript
// 1. Permission caching (automatic)
const hasPermission = await cachedPermissionService.hasGymPermission(
  userId, gymId, 'admin'
); // Cached for performance

// 2. Query caching with proper invalidation
const { data } = api.gym.members.getMembers.useQuery(
  { gymId },
  { staleTime: 1000 * 60 * 5 } // 5 minutes
);

// 3. Service-level caching
await cacheService.get(`gym:${gymId}:stats`, async () => {
  return await calculateGymStats(gymId);
}, { ttl: 300 }); // 5 minutes TTL
```

### Database Optimization
- Use proper Prisma includes/selects to avoid over-fetching
- Leverage database indexes for common query patterns
- Implement row-level security for multi-tenant data isolation
- Use transactions for related operations

## 🧪 Testing Guidelines

### Running Tests
```bash
# Run all tests
npm run test

# Test specific features
npm run test:workout:unit           # Unit tests
npm run test:workout:integration    # Integration tests  
npm run test:workout:e2e           # End-to-end tests
npm run test:workout:performance   # Performance tests
```

### Test Structure
Tests are organized by feature with comprehensive coverage:
- Unit tests for service functions
- Integration tests for API endpoints
- Performance tests for critical paths
- Security tests for permission validation

## 🔧 Common Development Tasks

### Adding New Features
1. **Database**: Update Prisma schema if needed
2. **Types**: Define TypeScript interfaces
3. **Service**: Implement business logic in `src/server/services/`
4. **API**: Create tRPC router in `src/server/api/routers/`
5. **Hooks**: Create custom React hooks in `src/hooks/`
6. **Components**: Build UI components in `src/components/`
7. **Pages**: Create Next.js pages in `src/app/`

### Debugging
```bash
# Database debugging
npx prisma studio

# API debugging with enhanced logging
DEBUG=repset:* npm run dev

# Performance profiling
npm run build:analyze
```

### Environment Setup
Key environment variables required:
- `DATABASE_URL`: PostgreSQL connection string
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`: Clerk auth public key
- `CLERK_SECRET_KEY`: Clerk auth private key
- `OPENAI_API_KEY`: OpenAI integration (optional)
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`: Google Maps (optional)

## 📊 Monitoring & Error Handling

### Error Boundaries
Comprehensive error boundaries are implemented at multiple levels:
- Global error boundary for unhandled errors
- Feature-specific error boundaries with recovery options
- Component-level error boundaries for graceful degradation

### Performance Monitoring
- Automatic performance tracking for API calls
- Database query performance monitoring
- Real-time error tracking and alerting
- Memory usage optimization with cleanup hooks

### Security Monitoring
- Comprehensive audit logging for all operations
- Real-time security violation detection
- Permission access tracking and optimization
- Automated threat detection and response

## 🔄 Data Flow Architecture

**Request Flow:**
1. User interaction → React component
2. tRPC hook → HTTP request
3. Next.js API route → tRPC router
4. Security middleware → Permission validation
5. Service layer → Business logic
6. Database query → Response processing
7. Cache update → Client response

**Error Flow:**
1. Error occurs → Error classification
2. Security validation → Error sanitization
3. Logging & monitoring → Alert triggering
4. Fallback strategy → User-friendly response
5. Recovery & learning → System optimization

This architecture provides enterprise-grade security, performance, and maintainability while supporting complex multi-tenant gym management workflows with real-time features and comprehensive monitoring.