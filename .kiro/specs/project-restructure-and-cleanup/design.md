# Design Document

## Overview

This design document outlines a comprehensive approach to restructuring and cleaning up the fitness application codebase. The solution addresses critical TypeScript errors, ESLint issues, removes unused dependencies and files, and reorganizes the project structure to follow industry best practices. The design focuses on improving maintainability, developer experience, and code quality while preserving existing functionality.

## Architecture

The restructuring will follow a layered architecture approach with clear separation of concerns:

```
src/
├── app/                    # Next.js App Router pages and layouts
├── components/             # Reusable UI components
│   ├── ui/                # Base UI components (shadcn/ui)
│   ├── forms/             # Form-specific components
│   ├── layout/            # Layout components
│   └── features/          # Feature-specific components
├── lib/                   # Utility libraries and configurations
│   ├── utils/             # General utilities
│   ├── validations/       # Zod schemas and validation
│   ├── constants/         # Application constants
│   └── config/            # Configuration files
├── hooks/                 # Custom React hooks
├── types/                 # TypeScript type definitions
├── server/                # Server-side code (tRPC, services)
│   ├── api/               # tRPC routers and procedures
│   ├── services/          # Business logic services
│   ├── middleware/        # Server middleware
│   └── utils/             # Server utilities
└── styles/                # Global styles and CSS
```

## Components and Interfaces

### 1. Type System Restructure

**Core Type Definitions:**
- Centralize all type definitions in `src/types/`
- Create barrel exports for clean imports
- Resolve enum conflicts between Prisma and custom types
- Implement proper type guards and utilities

**Key Interfaces:**
```typescript
// src/types/auth.ts
export interface User {
  id: string;
  platformRoles: PlatformRole[];
  // ... other properties
}

// src/types/permissions.ts
export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  scope: string;
}

// src/types/security.ts
export interface SecurityContext {
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  gymId?: string;
  requestId?: string;
}
```

### 2. Error Handling System

**Centralized Error Management:**
- Create custom error classes with proper inheritance
- Implement error boundaries for React components
- Standardize error logging and reporting
- Fix SecurityError import conflicts

**Error Classes:**
```typescript
// src/lib/errors/index.ts
export class SecurityError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'SecurityError';
  }
}

export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
```

### 3. Permission System Refactor

**Service Layer Restructure:**
- Fix type mismatches between Prisma enums and custom types
- Implement proper role hierarchy checking
- Resolve fallthrough cases in switch statements
- Add proper error handling for permission checks

**Key Services:**
- `PermissionService` - Core permission logic
- `CachedPermissionService` - Caching layer
- `BulkPermissionService` - Batch operations
- `SecurityAuditor` - Audit logging

### 4. Database Integration

**Database Service Layer:**
- Fix import path issues (`~/server/db`)
- Implement proper transaction handling
- Resolve Prisma client type conflicts
- Add proper connection management

### 5. Testing Infrastructure

**Test Configuration:**
- Fix vitest configuration and imports
- Resolve test utility functions
- Implement proper mocking strategies
- Add test environment setup

## Data Models

### 1. Role and Permission Models

```typescript
// Unified role definitions
export enum PlatformRole {
  SUPERADMIN = 'SUPERADMIN',
  ADMIN = 'ADMIN',
  USER = 'USER'
}

export enum GymRole {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF',
  MEMBER = 'MEMBER'
}
```

### 2. Security Context Models

```typescript
export interface DatabaseSecurityContext {
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  gymId?: string;
  requestId?: string;
}

export interface SecurityAuditEvent {
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  gymId?: string;
  result: 'ALLOWED' | 'DENIED';
  timestamp: Date;
  error?: string;
}
```

## Error Handling

### 1. Type Error Resolution Strategy

**Priority 1 - Critical Type Errors:**
1. Fix SecurityError import conflicts
2. Resolve enum type mismatches (Prisma vs custom types)
3. Fix missing type definitions and imports
4. Resolve Promise handling issues

**Priority 2 - Switch Statement Issues:**
1. Add break statements to prevent fallthrough
2. Implement proper default cases
3. Add type guards where necessary

**Priority 3 - Property Access Issues:**
1. Fix undefined property access
2. Add proper null checks
3. Implement type assertions where safe

### 2. ESLint Error Resolution

**Parsing Errors:**
1. Fix syntax errors in test files
2. Resolve bracket and parenthesis mismatches
3. Fix incomplete function definitions

### 3. Dependency Management

**Unused Dependencies to Remove:**
- `@clerk/themes`, `@clerk/types` (if not used)
- `@esbuild/win32-x64`, `@rollup/rollup-win32-x64-msvc`
- `@hookform/resolvers`, `react-hook-form` (if not used)
- `animate.css`, `chart.js`, `react-chartjs-2`
- `socket.io`, `@types/socket.io`
- Testing utilities not in use

**Missing Dependencies to Add:**
- `@eslint/eslintrc`
- `webpack-bundle-analyzer`

## Testing Strategy

### 1. Type Safety Testing

**Compile-time Checks:**
- Ensure all TypeScript errors are resolved
- Implement strict type checking
- Add type tests for critical interfaces

### 2. Linting and Formatting

**Code Quality Checks:**
- Fix all ESLint errors and warnings
- Implement consistent formatting with Prettier
- Add pre-commit hooks for quality gates

### 3. Unit Testing

**Test Infrastructure:**
- Fix vitest configuration issues
- Resolve test utility imports
- Implement proper mocking for external dependencies

## Implementation Phases

### Phase 1: Critical Error Resolution
1. Fix TypeScript compilation errors
2. Resolve import path issues
3. Fix enum type conflicts
4. Add missing type definitions

### Phase 2: Code Quality Improvements
1. Fix ESLint parsing errors
2. Resolve switch statement fallthrough issues
3. Add proper error handling
4. Implement consistent formatting

### Phase 3: Dependency Cleanup
1. Remove unused dependencies
2. Add missing dependencies
3. Update package.json scripts
4. Clean up configuration files

### Phase 4: Project Restructuring
1. Reorganize directory structure
2. Implement barrel exports
3. Update import paths
4. Add proper documentation

### Phase 5: Testing and Validation
1. Fix test configuration
2. Ensure all tests pass
3. Validate build process
4. Performance testing

## Security Considerations

### 1. Permission System Security
- Ensure proper role validation
- Implement secure default permissions
- Add audit logging for security events
- Validate all permission checks

### 2. Type Safety Security
- Prevent type coercion vulnerabilities
- Implement proper input validation
- Add runtime type checking where necessary
- Ensure secure defaults

## Performance Considerations

### 1. Build Performance
- Optimize TypeScript compilation
- Reduce bundle size through tree shaking
- Implement proper code splitting
- Optimize dependency loading

### 2. Runtime Performance
- Implement efficient caching strategies
- Optimize database queries
- Reduce memory leaks through proper cleanup
- Implement lazy loading where appropriate

## Migration Strategy

### 1. Backward Compatibility
- Maintain existing API contracts
- Preserve database schema compatibility
- Ensure gradual migration path
- Implement feature flags for new functionality

### 2. Rollback Plan
- Version control all changes
- Implement database migration rollbacks
- Maintain configuration backups
- Document rollback procedures