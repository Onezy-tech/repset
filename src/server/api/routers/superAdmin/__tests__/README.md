# Super Admin Procedure Authentication Tests

This directory contains comprehensive unit and integration tests for super admin procedure authentication, addressing the requirements from task 5 of the tRPC super admin authentication fix specification.

## Test Coverage

This test suite provides comprehensive coverage of the tRPC authentication flow with 16 integration tests that verify end-to-end authentication behavior, JSON response formatting, and various authentication states.

### Unit Tests (`superAdminProcedure.test.ts`)

Tests the `superAdminProcedure` middleware directly to verify:

#### Super Admin Role Validation
- ✅ Allows access for valid super admin users
- ✅ Enhances context with super admin flags (`isSuperAdmin`, `isPlatformAdmin`)
- ✅ Rejects access for non-authenticated users
- ✅ Rejects access for regular users
- ✅ Rejects access for admin users (not super admin)

#### Authentication Error Response Format
- ✅ Returns `TRPCError` with `UNAUTHORIZED` code for missing users
- ✅ Returns `TRPCError` with `FORBIDDEN` code for insufficient roles
- ✅ Preserves error structure for JSON serialization (no circular references)

#### Role Hierarchy Testing
- ✅ Tests all platform roles: `USER`, `ADMIN`, `SUPERADMIN`
- ✅ Verifies only `SUPERADMIN` role grants access
- ✅ Confirms proper role-based access control

#### Context Enhancement
- ✅ Adds super admin specific context properties
- ✅ Preserves original context properties
- ✅ Enhances context with `gymRole`, `isPlatformAdmin`, `isSuperAdmin`

#### Authentication Logging
- ✅ Logs authentication attempts for super admin access
- ✅ Logs successful authentication for valid super admins
- ✅ Logs authentication failures with detailed context
- ✅ Logs role validation results

#### Edge Cases
- ✅ Handles null user gracefully
- ✅ Handles undefined platformRoles
- ✅ Handles empty string platformRoles
- ✅ Handles various input contexts

### Integration Tests (`superAdminEndpoints.integration.test.ts`)

Tests the complete tRPC authentication flow from client to server:

#### End-to-End Authentication Flow Tests
- ✅ Completes full authentication flow for super admin user
- ✅ Handles authentication failure in complete flow
- ✅ Handles authorization failure in complete flow

#### HTTP Response Format Validation
- ✅ Returns JSON response for successful authentication
- ✅ Returns JSON error response instead of HTML for authentication failures
- ✅ Returns JSON error response instead of HTML for authorization failures
- ✅ Ensures all responses are properly serializable to JSON

#### Authentication State Variations
- ✅ Handles expired session gracefully
- ✅ Handles invalid user ID gracefully
- ✅ Handles different platform roles correctly (USER, ADMIN, SUPERADMIN)

#### Performance and Reliability
- ✅ Handles concurrent requests properly
- ✅ Handles timeout scenarios gracefully
- ✅ Maintains authentication context across multiple calls

#### getAllPlatformPlans Endpoint Specific Tests
- ✅ Returns platform plans for authenticated super admin
- ✅ Rejects access for non-authenticated users
- ✅ Handles service errors gracefully
- ✅ Returns empty plans array when no plans exist

## Requirements Addressed

This test suite addresses the following requirements from the specification:

### Requirement 1.1
> WHEN a super admin user makes a request to `superAdmin.getPlatformPlans.getAllPlatformPlans` THEN the system SHALL return valid JSON data instead of HTML error pages

**Coverage**: Integration tests verify the endpoint returns JSON data for valid super admin users and JSON error responses (not HTML) for authentication failures. Specific tests validate that responses contain no HTML content and are properly serializable to JSON.

### Requirement 1.2
> WHEN the tRPC client sends authentication headers THEN the system SHALL properly validate the super admin role and permissions

**Coverage**: Integration tests verify the complete authentication flow from client to server, ensuring proper role validation and context enhancement for super admin users.

### Requirement 2.1
> WHEN tRPC authentication fails THEN the system SHALL return structured JSON error responses with appropriate error codes

**Coverage**: Integration tests specifically verify that authentication failures return proper `TRPCError` instances with correct codes (`UNAUTHORIZED`, `FORBIDDEN`) that serialize to JSON without HTML content.

### Requirement 2.2
> WHEN debugging authentication issues THEN the system SHALL provide clear error messages indicating the specific authentication failure reason

**Coverage**: Integration tests verify that error responses contain clear, specific error messages and can be properly serialized for client consumption without HTML formatting.

## Test Architecture

### Mocking Strategy
- **Authentication Logger**: Mocked to verify logging calls without side effects
- **Security Auditor**: Mocked to verify security event logging
- **Platform Plans Service**: Mocked to control service responses and test error handling
- **Prisma**: Mocked to avoid database dependencies

### Test Environment
- Uses custom Vitest configuration to avoid global setup conflicts
- Runs in Node.js environment for server-side testing
- Isolated test environment with proper cleanup between tests

### Error Testing
- Verifies `TRPCError` instances are thrown with correct codes
- Tests JSON serialization of errors to ensure no circular references
- Validates error messages match expected authentication failure messages

## Running the Tests

```bash
# Run all super admin tests
npx vitest run src/server/api/routers/superAdmin/__tests__/ --config src/server/api/routers/superAdmin/__tests__/vitest.config.ts

# Run unit tests only
npx vitest run src/server/api/routers/superAdmin/__tests__/superAdminProcedure.test.ts --config src/server/api/routers/superAdmin/__tests__/vitest.config.ts

# Run integration tests only
npx vitest run src/server/api/routers/superAdmin/__tests__/superAdminEndpoints.integration.test.ts --config src/server/api/routers/superAdmin/__tests__/vitest.config.ts
```

## Test Results

All tests pass, providing comprehensive coverage of:
- 22 unit tests for procedure authentication logic  
- 16 integration tests for end-to-end authentication flow behavior

The tests verify that the super admin authentication system correctly:
1. Validates super admin roles
2. Returns proper JSON error responses
3. Logs authentication events
4. Handles edge cases and error scenarios
5. Maintains performance under concurrent load

This test suite ensures the tRPC super admin authentication fix meets all specified requirements and provides reliable, secure access control for super admin endpoints.