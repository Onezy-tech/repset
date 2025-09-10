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

### Authentication & Services
- **Clerk** - Complete authentication solution
- **Google Maps API** - Location services
- **Vercel** - Deployment platform

---

## 📁 Project Structure

```
repset/
├── src/                    # Main source code
│   ├── app/               # Next.js 14 App Router
│   ├── components/        # Reusable UI components
│   ├── server/            # Backend logic (tRPC)
│   ├── lib/               # Utility libraries
│   ├── hooks/             # Custom React hooks
│   ├── types/             # TypeScript definitions
│   └── db/                # Database configuration
├── prisma/                # Database schema & migrations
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

```typescript
// Available procedure types in src/server/trpc.ts
export const publicProcedure = t.procedure;           // No authentication required
export const authProcedure = t.procedure.use(auth);   // User must be authenticated  
export const gymProcedure = t.procedure.use(gymAuth); // User must have gym access
export const adminProcedure = t.procedure.use(adminAuth); // User must be gym admin
export const superAdminProcedure = t.procedure.use(superAdminAuth); // Platform admin
```

---

## 🌊 Data Flow Architecture

### Complete Request Flow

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
6. Procedure Execution (with middleware)
   - Authentication check
   - Gym access validation
   - Input validation (Zod)
   ↓
7. Service Layer Execution
   src/server/services/gym/members/getMembers.ts
   ↓
8. Database Query (Prisma)
   PostgreSQL database
   ↓
9. Response Transformation
   Type-safe response back to frontend
   ↓
10. React Component Re-render
    Updated UI with new data
```

### Error Handling Flow

```
Error Occurs
↓
normalizeError() - Centralized error processing
↓
logError() - Structured error logging
↓
User-friendly error message returned
↓
Frontend error boundary catches and displays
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
1. **Input sanitization**: Always sanitize user inputs
2. **Permission checks**: Verify permissions at multiple layers
3. **Rate limiting**: Implement rate limiting for public APIs
4. **Error messages**: Don't leak sensitive information in errors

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

## 📝 Summary

This architecture provides:
- **Scalability**: Easy to add new features and scale
- **Maintainability**: Clear structure and separation of concerns
- **Type Safety**: End-to-end TypeScript integration
- **Developer Experience**: Rich tooling and clear patterns
- **Performance**: Optimized data fetching and caching
- **Security**: Multi-layered permission system

The key to working effectively with this codebase is understanding the flow from React components through tRPC to services and the database, and following the established patterns for consistency and maintainability.
