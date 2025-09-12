# Implementation Plan

- [x] 1. Create missing test files and resolve file system errors





  - Create placeholder test files that are referenced but missing
  - Ensure all file paths in tsconfig.json are valid
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 1.1 Create missing monitoring test file


  - Create `src/lib/monitoring/__tests__/run-error-handling-tests.ts` with basic test structure
  - Import necessary testing utilities from vitest
  - Add placeholder test cases to prevent compilation errors
  - _Requirements: 2.1, 2.2_

- [x] 1.2 Create missing mockContext helper file


  - Create `src/server/__tests__/helpers/mockContext.ts` with mock context utilities
  - Define mock context interfaces and factory functions
  - Ensure compatibility with existing test patterns
  - _Requirements: 2.1, 2.2_

- [x] 2. Fix type export and import issues





  - Add missing type exports to resolve import errors
  - Ensure consistent type definitions across modules
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 2.1 Add missing toPlatformRole export


  - Add `toPlatformRole` export to `src/types/types.ts` from database types
  - Update the re-export section to include all necessary type conversion functions
  - Verify import in `src/server/trpc.ts` resolves correctly
  - _Requirements: 3.1, 3.2_

- [x] 2.2 Fix Permission type compatibility issues


  - Align Permission type definitions between `src/types/security` and `src/server/types/permission`
  - Ensure scope property uses consistent union type across all modules
  - Update type imports in `cachedPermissionService.ts` to use compatible types
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 3. Fix null safety and undefined property access errors





  - Add proper null checks and optional chaining
  - Implement safe parsing with fallback values
  - _Requirements: 6.1, 6.2, 6.3_

- [x] 3.1 Fix string parsing null safety in permissionCache.ts


  - Add null checks before calling `split()` on potentially undefined strings
  - Use optional chaining and nullish coalescing for safe property access
  - Implement fallback values for failed parsing operations
  - _Requirements: 6.1, 6.2, 6.3_

- [x] 3.2 Fix optional property access in cache statistics


  - Add null checks before incrementing potentially undefined category counters
  - Use optional chaining for safe property access in statistics gathering
  - Ensure all category properties are properly initialized before use
  - _Requirements: 6.1, 6.3_

- [x] 4. Fix PrismaClient transaction type issues





  - Update DatabaseSecurityIntegration to handle transaction types correctly
  - Fix SecurityAuditEvent interface compatibility
  - _Requirements: 3.3, 3.4_

- [x] 4.1 Fix SecurityAuditor constructor parameter


  - Update SecurityAuditor constructor to not require parameters or make parameter optional
  - Fix instantiation in `databaseSecurityIntegration.ts` to match constructor signature
  - _Requirements: 3.3_

- [x] 4.2 Fix SecurityAuditEvent requestId property


  - Make `requestId` property optional in SecurityAuditEvent interface
  - Update all audit event creation to handle optional requestId
  - Ensure backward compatibility with existing audit logging
  - _Requirements: 3.3_



- [x] 4.3 Fix PrismaClient transaction type handling




  - Update DatabaseSecurityIntegration constructor to accept both PrismaClient and transaction types
  - Create proper type definitions for transaction parameters
  - Fix transaction operation type compatibility
  - _Requirements: 3.3, 3.4_

- [x] 5. Fix switch statement fallthrough cases





  - Add explicit break statements or fallthrough comments
  - Ensure proper control flow in permission checking logic
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 5.1 Fix fallthrough cases in bulkPermissionService.ts


  - Add explicit `break` statements or `// fallthrough` comments in switch cases
  - Review logic to determine if fallthrough is intentional or needs restructuring
  - Maintain existing permission checking behavior
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 5.2 Fix fallthrough cases in permissionService.ts


  - Add explicit `break` statements or `// fallthrough` comments in switch cases
  - Ensure platform role hierarchy checking logic remains correct
  - Verify gym role permission logic continues to work as expected
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 6. Fix test framework configuration and imports





  - Configure vitest imports properly in test files
  - Ensure test globals are available without compilation errors
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 6.1 Fix vitest imports in test.config.ts


  - Import `vi` and `expect` from vitest instead of relying on globals
  - Update mock implementations to use proper vitest syntax
  - Ensure test configuration doesn't interfere with production environment
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 6.2 Fix process.env assignment in test configuration


  - Use proper method to set environment variables in test context
  - Ensure NODE_ENV modification doesn't cause type errors
  - Implement safe environment variable handling for tests
  - _Requirements: 5.3_

- [x] 7. Fix missing method and property errors





  - Add missing methods to service classes
  - Fix property access on undefined objects
  - _Requirements: 3.4, 6.1_

- [x] 7.1 Fix missing getExercises method in ExerciseService


  - Add `getExercises` method to ExerciseService class or update method calls
  - Ensure method signature matches usage in cacheWarmingService.ts
  - Implement proper exercise filtering and pagination
  - _Requirements: 3.4_

- [x] 7.2 Fix array iteration type error in cacheWarmingService.ts


  - Fix type error in array destructuring for sortedFilters iteration
  - Ensure proper type handling for filter combination processing
  - Add proper type annotations for array operations
  - _Requirements: 6.1, 6.3_

- [x] 8. Fix utility function type errors




  - Fix type casting issues in permission helpers
  - Ensure proper type handling in utility functions
  - _Requirements: 3.4, 6.3_

- [x] 8.1 Fix permissionHelpers type casting


  - Fix type error with hierarchy includes check using proper type assertion
  - Ensure role hierarchy checking maintains type safety
  - Update type definitions to support proper role comparison
  - _Requirements: 3.4, 6.3_

- [x] 9. Validate all fixes and run type checking




  - Run TypeScript compilation to verify all errors are resolved
  - Ensure no new errors are introduced
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 9.1 Run comprehensive type checking


  - Execute `npm run type-check` to verify all 65 errors are resolved
  - Ensure no new TypeScript errors are introduced by the fixes
  - Validate that all imports and exports work correctly
  - _Requirements: 1.1, 1.2, 1.3, 1.4_