# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Repset is a modern, full-stack gym management platform built with Next.js 14, TypeScript, and tRPC. It provides comprehensive gym management capabilities including member management, class booking, payment processing, and multi-location support.

## Common Development Commands

### Development Server
```bash
# Start development server
npm run dev

# Start with host binding (accessible on network)
npm run dev:host

# Start with Turbopack (faster builds)
npm run dev:turbo
```

### Building
```bash
# Full production build with Prisma generation
npm run build

# CI build (skips linting)
npm run build:ci

# Build with bundle analyzer
npm run build:analyze
```

### Database Operations
```bash
# Generate Prisma client
npm run db:generate
# or
npx prisma generate

# Push schema changes to database
npm run db:push
# or
npx prisma db push

# Run database migrations
npm run db:migrate
# or
npx prisma migrate dev

# Open Prisma Studio (database GUI)
npm run db:studio
# or
npx prisma studio

# Seed the database
npm run db:seed
```

### Testing & Quality
```bash
# Run all tests
npm run test

# Run tests once (no watch)
npm run test:run

# Run tests in watch mode
npm run test:watch

# Lint code
npm run lint

# Lint and fix issues
npm run lint:fix

# Type checking
npm run type-check

# Format code
npm run format

# Check formatting
npm run format:check
```

### Testing Individual Components
```bash
# Run specific test file
npx vitest src/components/ui/Button.test.tsx

# Run tests matching pattern
npx vitest --reporter=verbose --run src/**/*.test.ts
```

## Architecture Overview

### Tech Stack Core
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript with strict configuration
- **Database**: PostgreSQL with Prisma ORM
- **API**: tRPC for type-safe APIs
- **Authentication**: Clerk with webhook integration
- **Styling**: Tailwind CSS with Radix UI primitives
- **State Management**: React Query (TanStack Query) via tRPC
- **Validation**: Zod schemas throughout

### Project Structure

```
src/
├── app/                    # Next.js 14 App Router
│   ├── (main)/            # Public pages (landing, auth)
│   ├── [gymId]/           # Gym-specific pages (dynamic routing)
│   ├── superadmin/        # Platform administration
│   └── api/               # API routes & webhooks
├── components/            # Reusable UI components
│   ├── admin/             # Gym admin components
│   ├── main/              # Public-facing components
│   ├── register/          # Registration flow components
│   └── ui/                # Base UI primitives
├── server/                # Server-side code
│   ├── api/               # tRPC routers
│   │   └── routers/       # Feature-specific routers
│   ├── cron/              # Background job handlers
│   └── utils/             # Server utilities
├── lib/                   # Shared utilities
├── hooks/                 # Custom React hooks
├── types/                 # TypeScript definitions
└── db/                    # Database configuration
```

### Key Architectural Patterns

#### tRPC Router Structure
The API follows a feature-based router organization:
- `gym` - Gym management operations
- `user` - User profile and auth operations  
- `memberProfile` - Member-specific functionality
- `admin` - Gym administration features
- `superAdmin` - Platform-level administration
- `simpleSupport` - Support ticket system
- `platform` - Platform-wide operations

#### Authentication & Authorization
- Uses Clerk for authentication with custom user creation logic
- Multi-level authorization: Platform roles (`SUPERADMIN`, `ADMIN`, `USER`) and Gym roles (`ADMIN`, `STAFF`, `MEMBER`)
- Context-aware procedures: `publicProcedure`, `authProcedure`, `gymProcedure`, `adminProcedure`, etc.
- Centralized permission checking via `checkUserGymPermission`

#### Database Design
- Multi-tenant architecture with gym-scoped data
- Comprehensive user profiles: `AdminProfile`, `MemberProfile`, `StaffProfile`
- Flexible membership and subscription system
- Measurement tracking with configurable `MeasurementType`
- Support system with tickets and messages
- Role-based access control via `UserRole` junction table

#### Error Handling
- Centralized error handling with `normalizeError` function
- Request ID tracking for debugging
- Structured error logging with context
- User-friendly error messages separate from technical details
- Development vs production error exposure

#### Performance Optimizations
- Bundle optimization configured in `next.config.mjs`
- Image optimization with multiple remote patterns
- Caching strategies for database queries
- Virtual scrolling for large datasets
- Memory management hooks for cleanup

## Development Guidelines

### Database Schema Changes
When modifying the database schema:
1. Update `prisma/schema.prisma`
2. Run `npx prisma migrate dev` to create migration
3. Update TypeScript types if needed
4. Test changes with `npx prisma studio`

### Adding New API Endpoints
1. Create router in `src/server/api/routers/`
2. Export from appropriate parent router
3. Add to `src/server/api/root.ts`
4. Use appropriate procedure type (`authProcedure`, `gymProcedure`, etc.)
5. Include proper error handling and validation

### Component Development
- Use Radix UI primitives for accessibility
- Follow existing component patterns in `src/components/ui/`
- Implement responsive design with Tailwind CSS
- Add proper TypeScript types and prop validation

### Authentication Context
The system automatically handles user creation/updates in the tRPC context:
- Matches Clerk users to database users
- Handles temporary clerk IDs from invitations
- Creates missing users automatically
- Maintains user profile synchronization

### Environment Variables
Essential environment variables (see `.env.example`):
- `DATABASE_URL` - PostgreSQL connection string
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk public key
- `CLERK_SECRET_KEY` - Clerk private key
- `CLERK_WEBHOOK_SECRET` - Webhook signature verification
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` - For location features

### Common Debugging Steps
1. Check database connection and schema sync
2. Verify environment variables are loaded
3. Examine tRPC context creation for auth issues
4. Use browser dev tools for client-side errors
5. Check server logs for API errors
6. Use Prisma Studio to inspect database state

### Deployment Notes
- Uses standalone output mode for containerization
- Requires Prisma client generation before build
- CI/CD configured in `.github/workflows/ci.yml`
- Optimized for Vercel deployment with automatic migrations
