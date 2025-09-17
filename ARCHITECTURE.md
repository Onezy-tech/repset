# 🏗️ Repset Architecture Documentation

This document provides a comprehensive guide to understanding the Repset codebase architecture, folder structure, and development patterns.

## 📋 Table of Contents
- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [API Architecture](#api-architecture)
- [Data Flow](#data-flow)
- [Development Patterns](#development-patterns)
- [Feature Implementation Guide](#feature-implementation-guide)
- [Best Practices](#best-practices)

---

## 🎯 Overview

Repset is a modern, full-stack gym management platform built with a **multi-tenant SaaS architecture**. The application follows a **feature-based organization** with clear separation between frontend, backend, and shared concerns.

### Core Principles
- **Type Safety**: End-to-end TypeScript with tRPC
- **Multi-Tenancy**: Gym-scoped data and operations
- **Feature-Based**: Organized by business domains
- **Separation of Concerns**: Clear boundaries between layers
- **Scalability**: Modular architecture for easy feature addition
- **Security-First**: Comprehensive RBAC with audit logging and monitoring
- **Real-time Capable**: WebSocket integration for live updates and communication
- **Performance Optimized**: Multi-level caching and bulk operation support

---

## 🛠️ Tech Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Radix UI** - Accessible component primitives
- **Framer Motion** - Animation library
- **React Query** - Server state management (via tRPC)

### Backend
- **tRPC** - End-to-end type-safe APIs
- **Prisma** - Next-generation ORM
- **PostgreSQL** - Robust relational database
- **Zod** - TypeScript-first schema validation

### Authentication & Security
- **Clerk** - Complete authentication solution
- **RBAC System** - Role-based access control with platform and gym-level permissions
- **Security Monitoring** - Comprehensive audit logging and threat detection
- **Permission Caching** - Optimized permission validation with caching layer

### Real-time & Integration
- **WebSocket** - Real-time communication for chat and updates
- **OpenAI API** - AI integration with streaming support
- **Bridge/IoT Integration** - Hardware device integration for attendance tracking
- **Google Maps API** - Location services

### Infrastructure
- **Vercel** - Deployment platform
- **Performance Monitoring** - Comprehensive error tracking and performance optimization
- **Caching Layer** - Multi-level caching with Redis-compatible storage

---

## 📁 Project Structure

```
repset/
├── src/                    # Main source code
│   ├── app/               # Next.js 14 App Router
│   │   ├── api/           # HTTP API routes & webhooks
│   │   │   ├── v1/        # Bridge/IoT integration endpoints
│   │   │   ├── realtime/  # WebSocket endpoints
│   │   │   └── cron/      # Scheduled maintenance tasks
│   │   ├── (main)/        # Public marketing pages
│   │   ├── [gymId]/       # Multi-tenant gym-specific pages
│   │   └── superadmin/    # Platform administration
│   ├── components/        # Reusable UI components
│   │   ├── admin/         # Admin-specific RBAC components
│   │   ├── auth/          # Authentication & access control
│   │   ├── common/        # Error boundaries & fallbacks
│   │   └── gym/           # IoT device management
│   ├── server/            # Backend logic (tRPC)
│   │   ├── api/           # tRPC routers & procedures
│   │   ├── services/      # Business logic layer
│   │   │   ├── permission/# RBAC permission service
│   │   │   ├── security/  # Security monitoring & auditing
│   │   │   ├── cache/     # Performance caching layer
│   │   │   └── monitoring/# System monitoring & alerting
│   │   ├── middleware/    # Security & validation middleware
│   │   └── decorators/    # Permission decorators
│   ├── lib/               # Utility libraries
│   │   ├── monitoring/    # Performance & error monitoring
│   │   ├── services/      # External service integrations
│   │   └── errors/        # Comprehensive error handling
│   ├── hooks/             # Custom React hooks
│   ├── types/             # TypeScript definitions
│   │   ├── permissions.ts # RBAC type definitions
│   │   └── security.ts    # Security audit types
│   └── db/                # Database configuration
├── prisma/                # Database schema & migrations
├── docs/                  # Architecture & integration docs
├── public/                # Static assets
├── .github/               # CI/CD workflows
└── config files          # Various configuration files
```

---

## 🎯 Detailed Folder Structure

### 📱 `src/app/` - Next.js App Router

```
src/app/
├── (auth)/                # Authentication pages group
│   ├── sign-in/          # Login pages
│   └── sign-up/          # Registration pages
├── (main)/               # Public marketing pages
│   ├── page.tsx          # Landing page
│   ├── about/            # About page
│   ├── pricing/          # Pricing page
│   └── features/         # Features page
├── [gymId]/              # Dynamic gym-specific pages
│   ├── admin/            # Gym admin area
│   ├── member/           # Member portal
│   └── staff/            # Staff area
├── api/                  # API routes & webhooks
│   ├── trpc/[trpc]/      # tRPC HTTP handler
│   ├── webhooks/         # External webhooks
│   └── cron/             # Scheduled tasks
├── globals.css           # Global styles
├── layout.tsx            # Root layout
├── not-found.tsx         # 404 page
└── error.tsx             # Error boundary
```

#### Route Groups Strategy
- **`(auth)/`** - Authentication pages with shared layout
- **`(main)/`** - Public marketing pages with different layout
- **`[gymId]/`** - Multi-tenant gym-specific pages

#### Dynamic Gym Routes
```
[gymId]/
├── admin/                # Gym administration
│   ├── dashboard/        # Admin dashboard
│   ├── management/       # Resource management
│   │   ├── members/      # Member management
│   │   ├── staff/        # Staff management
│   │   ├── plans/        # Subscription plans
│   │   └── equipment/    # Equipment management
│   ├── reports/          # Analytics & reports
│   ├── invites/          # Invitation management
│   └── support/          # Customer support
├── member/               # Member portal
│   ├── me/              # Personal member area
│   │   ├── dashboard/    # Member dashboard
│   │   ├── profile/      # Profile management
│   │   ├── membership/   # Subscription details
│   │   ├── workouts/     # Workout tracking
│   │   └── measurements/ # Body measurements
│   └── support/          # Member support
└── staff/               # Staff area (if implemented)
```

### 🧩 `src/components/` - Component Organization

```
src/components/
├── admin/                # Admin-specific components
│   ├── dashboard/        # Dashboard components
│   │   ├── charts/       # Chart components
│   │   ├── stats/        # Statistics cards
│   │   └── modals/       # Admin modals
│   ├── management/       # Resource management UI
│   │   ├── members/      # Member management components
│   │   │   ├── MembersDirectory.tsx
│   │   │   ├── MembersFilters.tsx
│   │   │   ├── MemberCard.tsx
│   │   │   ├── MemberTableRow.tsx
│   │   │   └── MemberProfile.tsx
│   │   ├── staff/        # Staff management components
│   │   └── equipment/    # Equipment components
│   └── layout/           # Admin layout components
├── main/                 # Public site components
│   ├── hero/             # Hero sections
│   ├── features/         # Feature showcases
│   └── pricing/          # Pricing components
├── register/             # Registration flow components
├── ui/                   # Base UI primitives
│   ├── button.tsx        # Base button
│   ├── card.tsx          # Card component
│   ├── modal.tsx         # Modal component
│   ├── table.tsx         # Table component
│   ├── form/             # Form components
│   ├── charts/           # Chart components
│   └── skeletons/        # Loading skeletons
└── providers/            # Context providers
    ├── TRPCProvider.tsx  # tRPC provider
    └── ThemeProvider.tsx # Theme provider
```

### 🔧 `src/server/` - Backend Architecture

```
src/server/
├── api/                  # tRPC API layer
│   ├── root.ts           # Main router combining all routers
│   ├── trpc.ts           # Procedure definitions & middleware
│   └── routers/          # Feature-specific routers
│       ├── gym/          # Gym-related endpoints
│       │   ├── members/  # Member operations
│       │   ├── staff/    # Staff operations
│       │   ├── plans/    # Subscription plans
│       │   ├── payments/ # Payment processing
│       │   └── index.ts  # Gym router aggregator
│       ├── user/         # User operations
│       ├── admin/        # Admin operations
│       ├── platform/     # Platform operations
│       └── superAdmin/   # Super admin operations
├── services/             # Business logic layer
│   ├── gym/              # Gym business logic
│   │   ├── members/      # Member service functions
│   │   │   ├── createMember.ts
│   │   │   ├── getMember.ts
│   │   │   ├── updateMember.ts
│   │   │   └── deleteMember.ts
│   │   ├── staff/        # Staff service functions
│   │   ├── plans/        # Plan management services
│   │   └── payments/     # Payment processing
│   ├── auth/             # Authentication logic
│   ├── email/            # Email services
│   └── notifications/    # Notification system
├── cron/                 # Background jobs
│   ├── cleanupMaintenanceCron.ts
│   ├── inviteExpirationCron.ts
│   └── monitoringCron.ts
├── utils/                # Server utilities
│   ├── errorHandling.ts  # Error handling utilities
│   └── amenities-parser.ts
└── trpc.ts              # tRPC configuration & context
```

### 🪝 `src/hooks/` - Custom React Hooks

```
src/hooks/
├── useAuth.ts            # Authentication hooks
├── useGym.ts             # Gym-related hooks
├── useGymMembers.ts      # Member management hooks
├── useGymStaff.ts        # Staff management hooks
├── useGymPlans.ts        # Plan management hooks
├── useSubscription.ts    # Subscription hooks
├── usePerformanceOptimization.ts # Performance hooks
├── useRetryLogic.ts      # Retry logic hooks
└── useRealTimeMessages.ts # Real-time messaging hooks
```

### 📚 `src/lib/` - Utility Libraries

```
src/lib/
├── auth.ts               # Authentication utilities
├── db.ts                 # Database client configuration
├── utils.ts              # General utilities
├── constants.ts          # Application constants
├── validations.ts        # Zod validation schemas
├── errors/               # Error handling system
│   ├── types.ts          # Error type definitions
│   ├── handlers.ts       # Error handlers
│   ├── error-handler.ts  # Centralized error handling
│   └── index.ts          # Error exports
├── email/                # Email utilities
│   ├── email-service.ts  # Email service
│   ├── email-templates.ts # Email templates
│   └── email.ts          # Email utilities
└── gym-security.ts       # Gym security utilities
```

### 🎨 `src/types/` - TypeScript Definitions

```
src/types/
├── api.ts                # API response types
├── auth.ts               # Authentication types
├── gym.ts                # Gym-related types
├── user.ts               # User types
├── member.ts             # Member types
├── staff.ts              # Staff types
├── database.ts           # Database types
├── service.ts            # Service context types
└── global.ts             # Global type definitions
```

---

## 🔐 Security & RBAC Architecture

### Role-Based Access Control (RBAC)

The platform implements a comprehensive two-tier RBAC system with platform-level and gym-specific permissions.

#### Permission Hierarchy

```
Platform Level:
SUPERADMIN → ADMIN → USER

Gym Level (per gym):
ADMIN → STAFF → MEMBER
```

#### Core RBAC Components

**Permission Service (`src/server/services/permission/permissionService.ts`)**
- Platform-level permission validation
- Gym-specific permission validation
- Cross-gym permission validation
- Resource-level permission validation
- Bulk permission operations for performance

**Security Middleware (`src/server/middleware/roleMiddlewareFactory.ts`)**
- tRPC procedure protection
- Platform role validation
- Permission-based access control
- Security audit logging

**Access Guards (`src/components/admin/AdminAccessGuard.tsx`)**
- Client-side route protection
- Role-based UI rendering
- Automatic redirection based on permissions

#### Permission Examples

```typescript
// Platform-level permission check
const hasPermission = await permissionService.hasPlatformPermission(
  userId,
  'admin_access'
);

// Gym-specific permission check
const hasGymPermission = await permissionService.hasGymPermission(
  userId,
  gymId,
  'member_management'
);

// Resource-level permission check
const canAccessWorkout = await permissionService.hasResourcePermission(
  userId,
  'workout',
  workoutId,
  'read'
);
```

### Security Monitoring & Auditing

**Security Auditor (`src/server/services/security/securityAuditor.ts`)**
- Comprehensive access logging
- Security violation detection
- Threat monitoring and alerting
- Audit trail maintenance

**Monitoring Components:**
- Real-time security event streaming
- Automated threat detection
- Security dashboard and reporting
- External security integration (alerts, SIEM)

**Security Features:**
- Row-level security for database operations
- SQL injection prevention
- Rate limiting and DDoS protection
- Penetration testing integration

### Performance Optimizations

**Permission Caching (`src/server/services/cache/permissionCache.ts`)**
- LRU cache for frequent permission checks
- Cache invalidation hooks
- Bulk operation optimization
- Database query reduction

**Bulk Permission Operations**
- Single query for multiple permission checks
- Database function optimization
- Materialized views for permission summaries
- Strategic indexing for permission lookup

**Performance Benefits:**
- 10x reduction in database queries for bulk operations
- Sub-millisecond permission validation with caching
- Optimized database indexes for common patterns

---

## 🌐 Real-time & Integration Architecture

### WebSocket Integration

**Real-time Communication (`src/app/api/realtime/route.ts`)**
- WebSocket-based live updates
- Real-time chat and messaging
- Live attendance tracking
- Payment status updates

**WebSocket Features:**
- Connection management and heartbeat
- Message queuing and delivery
- Room-based messaging (gym-specific)
- Authentication integration

### Bridge/IoT Device Integration

**Device Management (`src/app/api/v1/`)**
- Fingerprint enrollment and authentication
- RFID card management
- Device pairing and credentials
- Automated attendance tracking

**IoT Features:**
- Multi-device support (fingerprint, RFID, face recognition)
- Real-time device status monitoring
- Automatic member check-in/check-out
- Device health monitoring and alerts

### OpenAI Integration

**AI Services (`src/lib/services/openai.ts`)**
- Streaming chat completion
- Fallback to non-streaming
- Rate limiting and cost optimization
- Circuit breaker pattern

**AI Features:**
- Real-time AI responses via WebSocket
- Automatic retry with exponential backoff
- Token usage monitoring and alerts
- Performance metrics and optimization

---

## 🚀 Performance & Monitoring Architecture

### Comprehensive Error Handling

**Error Boundaries (`src/components/common/ErrorBoundary.tsx`)**
- React error boundary implementation
- Graceful degradation strategies
- Fallback UI components
- Error reporting and monitoring

**Error Management:**
- Centralized error handling
- Error classification and routing
- User-friendly error messages
- Developer debugging information

### Performance Monitoring

**Monitoring Services (`src/lib/monitoring/`)**
- Performance metrics collection
- Database query performance tracking
- API response time monitoring
- Memory usage optimization

**Optimization Features:**
- Request deduplication
- Bundle optimization
- Lazy loading and code splitting
- Cache warming strategies

### Caching Strategy

**Multi-Level Caching:**
1. **Browser Cache** - Static assets and API responses
2. **Server Cache** - Permission validation and database queries
3. **Database Cache** - Materialized views and indexed lookups
4. **External Cache** - Redis-compatible caching layer

**Cache Features:**
- Intelligent TTL calculation
- Cache invalidation hooks
- Hit rate monitoring
- Memory management

---

## 🔄 API Architecture

### Two-Layer API System

#### Layer 1: `src/app/api/` - HTTP Entry Points

```
src/app/api/
├── trpc/[trpc]/route.ts  # tRPC HTTP handler (bridge)
├── webhooks/             # External webhooks
│   ├── clerk/route.ts    # Clerk user events
│   └── stripe/route.ts   # Payment events
└── cron/                 # Scheduled tasks
    └── cleanup/route.ts  # Database cleanup
```

**Purpose:** 
- HTTP endpoints for external systems
- Webhooks from third-party services
- Scheduled tasks and cron jobs
- File uploads and downloads

**Example - Webhook Handler:**
```typescript
// src/app/api/webhooks/clerk/route.ts
export async function POST(req: Request) {
  const body = await req.json();
  await processClerkWebhook(body);
  return Response.json({ success: true });
}
```

#### Layer 2: `src/server/api/` - tRPC Internal API

```
src/server/api/routers/
├── gym/
│   ├── members/
│   │   └── gymMembers.ts     # Member CRUD operations
│   ├── staff/
│   │   ├── gymStaff.ts       # Staff CRUD operations
│   │   └── staffInvites.ts   # Staff invitation system
│   ├── plans/
│   │   └── getGymPlans.ts    # Subscription plans
│   └── index.ts              # Gym router aggregator
├── user/
│   └── user.ts               # User profile operations
└── admin/
    └── admin.ts              # Admin operations
```

**Purpose:**
- Type-safe internal API for React components
- Business logic orchestration
- Data validation and transformation
- Permission checking and security

**Example - tRPC Router:**
```typescript
// src/server/api/routers/gym/members/gymMembers.ts
export const gymMembersRouter = router({
  getMembers: gymProcedure
    .input(getMembersSchema)
    .query(async ({ ctx, input }) => {
      return await getMembersService(ctx, input);
    }),
    
  createMember: adminProcedure
    .input(createMemberSchema)
    .mutation(async ({ ctx, input }) => {
      return await createMemberService(ctx, input);
    })
});
```

### Procedure Types & Security

#### Basic Procedures
```typescript
// Available procedure types in src/server/trpc.ts
export const publicProcedure = t.procedure;           // No authentication required
export const authProcedure = t.procedure.use(auth);   // User must be authenticated  
export const protectedProcedure = t.procedure.use(isAuthed); // Enhanced auth middleware
```

#### RBAC-Enhanced Procedures
```typescript
// Role-based procedures with comprehensive security
export const memberProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireMemberRole);

export const staffProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireStaffRole);

export const adminProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireAdminRole);

export const superAdminProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(requireSuperAdminRole);
```

#### Secure Procedure Variants
```typescript
// Enhanced security with permission service integration
export const secureMemberProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(validateGymMembership);

export const secureAdminProcedure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(validateAdminPermissions);

export const gymMemberProcedureSecure = protectedProcedure
  .use(securePermissionMiddleware)
  .use(validateGymSpecificAccess);
```

#### Security Middleware Features
- **Audit Logging**: All procedure access is logged with security context
- **Permission Validation**: Integration with PermissionService for validation
- **Security Monitoring**: Automatic security violation detection
- **Performance Optimization**: Cached permission validation
- **Error Handling**: Comprehensive security error handling

---

## 🌊 Data Flow Architecture

### Complete Request Flow with Security

```
1. User Interaction (Frontend)
   ↓
2. React Component calls tRPC Hook
   api.gym.members.getMembers.useQuery()
   ↓
3. HTTP Request to /api/trpc/gym.members.getMembers
   ↓
4. Next.js API Route Handler
   src/app/api/trpc/[trpc]/route.ts
   ↓
5. tRPC Router Resolution
   src/server/api/routers/gym/members/gymMembers.ts
   ↓
6. Security Middleware Chain
   - Authentication verification (Clerk)
   - Permission service validation
   - Security audit logging
   - Rate limiting check
   ↓
7. Procedure Execution (Enhanced Security)
   - RBAC permission validation
   - Gym access validation
   - Input validation (Zod)
   - Cache lookup (if applicable)
   ↓
8. Service Layer Execution
   src/server/services/gym/members/getMembers.ts
   - Business logic validation
   - Resource permission validation
   - Security context verification
   ↓
9. Database Query (Prisma)
   PostgreSQL database with row-level security
   - Optimized indexes for permission checks
   - Query performance monitoring
   ↓
10. Response Processing
    - Data transformation
    - Permission-based filtering
    - Cache update (if applicable)
    - Performance metrics collection
    ↓
11. Security Audit & Monitoring
    - Access log creation
    - Performance metric recording
    - Error tracking (if applicable)
    ↓
12. Type-safe Response
    Validated response back to frontend
    ↓
13. React Component Re-render
    Updated UI with new data
```

### Enhanced Error Handling Flow

```
Error Occurs
↓
Error Classification & Security Check
- Determine error type (security, business, system)
- Check for security violations
- Sanitize error details
↓
Centralized Error Processing
- normalizeError() - Error standardization
- SecurityError handling for RBAC violations
- Performance error tracking
↓
Error Logging & Monitoring
- Structured logging with context
- Security audit logging (if applicable)
- Performance impact recording
- Alert triggering for critical errors
↓
Fallback Strategy Selection
- Graceful degradation strategies
- Fallback UI components
- Service fallback (e.g., OpenAI streaming → regular)
↓
User-Friendly Error Response
- Context-appropriate error messages
- Security-safe error details
- Recovery suggestions
↓
Frontend Error Boundary
- React error boundary processing
- Component-level error recovery
- Error reporting to monitoring service
↓
Error Recovery & Learning
- Automatic retry logic (where applicable)
- Error pattern analysis
- System optimization feedback
```

---

## 🔧 Development Patterns

### tRPC Hook Usage Patterns

```typescript
// Query pattern
const { data, isLoading, error, refetch } = api.gym.members.getMembers.useQuery({
  gymId: 'gym123',
  search: 'john',
  filters: { status: 'active' }
}, {
  enabled: !!gymId,
  refetchOnWindowFocus: false
});

// Mutation pattern
const createMember = api.gym.members.createMember.useMutation({
  onSuccess: (data) => {
    toast.success('Member created successfully!');
    router.push(`/gym/${gymId}/admin/management/members`);
  },
  onError: (error) => {
    toast.error(`Failed: ${error.message}`);
  }
});

// Usage in component
const handleCreateMember = (memberData) => {
  createMember.mutate({
    gymId,
    ...memberData
  });
};
```

### Component Structure Pattern

```typescript
export default function FeaturePage() {
  // 1. State management
  const [filters, setFilters] = useState(initialState);
  const [selected, setSelected] = useState<string[]>([]);
  
  // 2. Route parameters
  const params = useParams();
  const gymId = params.gymId as string;
  
  // 3. tRPC hooks
  const { data: items } = api.gym.feature.getItems.useQuery({
    gymId,
    ...filters
  });
  
  const { data: stats } = api.gym.feature.getStats.useQuery({
    gymId
  });
  
  // 4. Derived state
  const filteredItems = useMemo(() => {
    return items?.filter(/* filtering logic */);
  }, [items, filters]);
  
  // 5. Event handlers
  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };
  
  // 6. Render with loading/error states
  if (isLoading) return <LoadingSkeleton />;
  if (error) return <ErrorState error={error} />;
  
  return (
    <div>
      <StatsCards stats={stats} />
      <FiltersComponent filters={filters} onChange={handleFilterChange} />
      <ItemsDirectory items={filteredItems} />
    </div>
  );
}
```

### Service Layer Pattern

```typescript
// src/server/services/gym/feature/createFeature.ts
export async function createFeature(
  ctx: ServiceContext,
  gymId: string,
  input: CreateFeatureInput
) {
  return await withServiceErrorHandling(
    async () => {
      // 1. Validate permissions
      await validateGymAccess(ctx, gymId);
      
      // 2. Business logic validation
      await validateFeatureRules(input);
      
      // 3. Database operations
      const feature = await ctx.prisma.feature.create({
        data: {
          gymId,
          ...input,
          createdBy: ctx.user.id
        }
      });
      
      // 4. Side effects (optional)
      await sendNotification(feature);
      await updateCache(gymId);
      
      return feature;
    },
    {
      operationName: 'createFeature',
      userId: ctx.user.id,
      context: { gymId, featureName: input.name }
    }
  );
}
```

---

## 🚀 Feature Implementation Guide

### Step-by-Step Process for Adding New Features

#### 1. Database Schema (if needed)
```prisma
// prisma/schema.prisma
model Equipment {
  id          String   @id @default(cuid())
  gymId       String
  gym         Gym      @relation(fields: [gymId], references: [id])
  name        String
  category    String
  status      String   @default("active")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  @@index([gymId])
}
```

#### 2. TypeScript Types
```typescript
// src/types/equipment.ts
export interface Equipment {
  id: string;
  gymId: string;
  name: string;
  category: string;
  status: 'active' | 'maintenance' | 'broken';
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEquipmentInput {
  name: string;
  category: string;
  gymId: string;
}
```

#### 3. Service Layer
```typescript
// src/server/services/gym/equipment/getEquipment.ts
export async function getEquipment(
  ctx: ServiceContext,
  gymId: string,
  options: GetEquipmentOptions = {}
) {
  // Service implementation
}
```

#### 4. tRPC Router
```typescript
// src/server/api/routers/gym/equipment/gymEquipment.ts
export const gymEquipmentRouter = router({
  getEquipment: gymProcedure
    .input(getEquipmentSchema)
    .query(async ({ ctx, input }) => {
      return await getEquipmentService(ctx, input);
    }),
    
  createEquipment: adminProcedure
    .input(createEquipmentSchema)
    .mutation(async ({ ctx, input }) => {
      return await createEquipmentService(ctx, input);
    })
});
```

#### 5. Custom Hooks
```typescript
// src/hooks/useGymEquipment.ts
export function useGymEquipment(gymId: string, filters: EquipmentFilters) {
  return api.gym.equipment.getEquipment.useQuery({
    gymId,
    ...filters
  }, {
    enabled: !!gymId
  });
}
```

#### 6. Components
```typescript
// src/components/admin/management/equipment/EquipmentDirectory.tsx
export default function EquipmentDirectory({ filters, onEquipmentSelect }) {
  // Component implementation following members pattern
}
```

#### 7. Pages
```typescript
// src/app/[gymId]/admin/management/equipment/page.tsx
export default function EquipmentPage() {
  // Page implementation following members pattern
}
```

#### 8. Router Integration
```typescript
// src/server/api/routers/gym/index.ts
import { gymEquipmentRouter } from './equipment/gymEquipment';

export const gymRouter = router({
  // ... existing routers
  equipment: gymEquipmentRouter,
});
```

### Feature Implementation Checklist

- [ ] Database schema updated (if needed)
- [ ] TypeScript types defined
- [ ] Service functions implemented
- [ ] tRPC router created
- [ ] Custom hooks created
- [ ] Components implemented
- [ ] Pages created
- [ ] Router integrated
- [ ] Tests written (if applicable)
- [ ] Documentation updated

---

## 🎯 Best Practices

### Code Organization
1. **Feature-based folders**: Group related files together
2. **Consistent naming**: Use clear, descriptive names
3. **Index files**: Use index.ts files for clean imports
4. **Type safety**: Always use TypeScript types

### API Design
1. **Input validation**: Always validate inputs with Zod
2. **Error handling**: Use centralized error handling
3. **Permission checks**: Implement proper authorization
4. **Documentation**: Add JSDoc comments for complex logic

### Component Design
1. **Single responsibility**: Each component should have one purpose
2. **Prop types**: Always define and document props
3. **Error boundaries**: Implement error boundaries for robustness
4. **Loading states**: Handle loading and error states gracefully

### Performance
1. **Query optimization**: Use proper Prisma includes and selects
2. **Caching**: Implement appropriate caching strategies
3. **Code splitting**: Use dynamic imports for large components
4. **Memoization**: Use React.memo and useMemo appropriately

### Security
1. **Multi-layer RBAC**: Implement both platform and resource-level permissions
2. **Security Auditing**: Log all security-relevant actions with context
3. **Input sanitization**: Always sanitize and validate user inputs
4. **Permission checks**: Verify permissions at multiple layers (middleware, service, database)
5. **Rate limiting**: Implement intelligent rate limiting with burst capacity
6. **Error messages**: Sanitize error messages to prevent information leakage
7. **Row-level security**: Use database-level security constraints
8. **Security monitoring**: Implement real-time threat detection and alerting
9. **Circuit breakers**: Protect against service failures and attacks
10. **Cache security**: Ensure permission caches are user-specific and secure

### Real-time & Integration
1. **WebSocket security**: Authenticate and authorize WebSocket connections
2. **Device management**: Secure IoT device pairing and credential management
3. **Streaming fallbacks**: Implement graceful fallbacks for streaming services
4. **Connection monitoring**: Monitor and manage real-time connection health
5. **Message queuing**: Implement reliable message delivery with queuing

### Monitoring & Observability
1. **Comprehensive logging**: Structure logs with correlation IDs and context
2. **Performance tracking**: Monitor API response times and database performance
3. **Error boundaries**: Implement component-level error recovery
4. **Graceful degradation**: Design fallback strategies for service failures
5. **Metrics collection**: Track business and technical metrics
6. **Alert management**: Set up intelligent alerting with severity levels

---

## 🔍 Debugging Guide

### Common Issues and Solutions

#### tRPC Errors
```typescript
// Check router registration in root.ts
// Verify procedure type matches permissions needed
// Ensure input validation schema is correct
```

#### Database Errors
```typescript
// Check Prisma schema matches database
// Verify foreign key relationships
// Run prisma generate after schema changes
```

#### Authentication Issues
```typescript
// Check Clerk webhook configuration
// Verify user creation in tRPC context
// Check role assignments and permissions
```

### Development Tools
- **Prisma Studio**: Database GUI for development
- **tRPC DevTools**: Browser extension for API debugging
- **React DevTools**: Component debugging
- **Network Tab**: HTTP request inspection

---

## 📝 Architecture Summary

This enhanced architecture provides:

### Core Capabilities
- **Enterprise Security**: Comprehensive RBAC with platform and gym-level permissions, security auditing, and threat monitoring
- **Scalability**: Modular architecture with performance optimizations and multi-level caching
- **Real-time Features**: WebSocket integration, streaming AI responses, and live updates
- **IoT Integration**: Bridge device management for automated attendance and access control
- **Type Safety**: End-to-end TypeScript with comprehensive validation
- **Maintainability**: Clear structure, separation of concerns, and comprehensive error handling

### Security & Compliance
- **Multi-tier RBAC**: Platform (SUPERADMIN/ADMIN/USER) and gym-specific (ADMIN/STAFF/MEMBER) roles
- **Security Monitoring**: Real-time threat detection, audit logging, and security violation alerts
- **Performance Optimization**: Permission caching, bulk operations, and database optimization
- **Error Resilience**: Comprehensive error boundaries, graceful degradation, and fallback strategies

### Integration & Real-time
- **WebSocket Communication**: Real-time chat, notifications, and live updates
- **OpenAI Integration**: Streaming AI responses with automatic fallback
- **IoT Device Support**: Fingerprint, RFID, and face recognition integration
- **Performance Monitoring**: Comprehensive metrics, alerting, and optimization

### Developer Experience
- **Rich Tooling**: Enhanced debugging, monitoring, and development tools
- **Clear Patterns**: Established patterns for security, performance, and maintainability
- **Comprehensive Documentation**: Architecture guides and integration examples
- **Type-safe APIs**: End-to-end type safety with enhanced error handling

### Performance & Reliability
- **Multi-level Caching**: Browser, server, database, and external cache layers
- **Optimized Queries**: Strategic indexing and bulk operations for performance
- **Circuit Breakers**: Service protection and automatic recovery
- **Graceful Degradation**: Fallback strategies for service interruptions

The architecture emphasizes security, performance, and real-time capabilities while maintaining the core principles of type safety, scalability, and developer experience. The comprehensive RBAC system, security monitoring, and performance optimizations make this suitable for enterprise-grade gym management with advanced IoT integration and AI-powered features.
