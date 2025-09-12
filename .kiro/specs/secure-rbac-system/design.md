# Secure RBAC System Design

## Overview

This design document outlines a comprehensive Role-Based Access Control (RBAC) system that addresses the current security vulnerability where members can access admin routes. The system implements multi-layered security with platform-level roles, gym-specific roles, and resource-level permissions.

The current implementation has several security gaps:
1. Role middleware doesn't properly validate role hierarchies
2. Missing comprehensive permission checks for gym-specific operations
3. Inconsistent role validation across different endpoints
4. Lack of audit logging for security events
5. No proper role inheritance or permission composition

## Architecture

### Security Layers

```mermaid
graph TB
    A[Request] --> B[Authentication Layer]
    B --> C[Platform Role Layer]
    C --> D[Gym Role Layer]
    D --> E[Resource Permission Layer]
    E --> F[Audit Layer]
    F --> G[Response]
    
    B --> H[Unauthorized - 401]
    C --> I[Forbidden - 403]
    D --> J[Forbidden - 403]
    E --> K[Forbidden - 403]
```

### Role Hierarchy

```mermaid
graph TD
    A[SUPERADMIN] --> B[Platform Level]
    C[ADMIN] --> B
    D[USER] --> B
    
    E[GYM_ADMIN] --> F[Gym Level]
    G[GYM_STAFF] --> F
    H[GYM_MEMBER] --> F
    
    B --> I[Cross-Platform Operations]
    F --> J[Gym-Specific Operations]
```

## Components and Interfaces

### 1. Permission System Core

```typescript
// Core permission types
interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  scope: 'PLATFORM' | 'GYM' | 'RESOURCE';
}

interface RolePermission {
  roleType: PlatformRole | GymRole;
  permissions: Permission[];
  inheritsFrom?: RolePermission[];
}

// Permission context for validation
interface PermissionContext {
  userId: string;
  platformRole: PlatformRole;
  gymId?: string;
  gymRole?: GymRole;
  resourceId?: string;
  action: string;
  resource: string;
}
```

### 2. Enhanced Middleware System

```typescript
// Base permission validator
interface PermissionValidator {
  validate(context: PermissionContext): Promise<ValidationResult>;
}

// Validation result
interface ValidationResult {
  allowed: boolean;
  reason?: string;
  requiredRole?: string;
  requiredPermissions?: string[];
}

// Middleware factory for role-based procedures
interface RoleMiddlewareFactory {
  createPlatformRoleMiddleware(requiredRole: PlatformRole): Middleware;
  createGymRoleMiddleware(requiredRole: GymRole): Middleware;
  createPermissionMiddleware(requiredPermissions: string[]): Middleware;
  createResourceMiddleware(resourceType: string): Middleware;
}
```

### 3. Audit and Logging System

```typescript
interface SecurityAuditEvent {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  gymId?: string;
  result: 'ALLOWED' | 'DENIED';
  reason?: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

interface SecurityAuditor {
  logAccess(event: SecurityAuditEvent): Promise<void>;
  logSecurityViolation(event: SecurityAuditEvent): Promise<void>;
  getSecurityEvents(filters: SecurityEventFilters): Promise<SecurityAuditEvent[]>;
}
```

### 4. Permission Service

```typescript
interface PermissionService {
  // Platform-level permissions
  hasplatformPermission(userId: string, permission: string): Promise<boolean>;
  
  // Gym-level permissions
  hasGymPermission(userId: string, gymId: string, permission: string): Promise<boolean>;
  
  // Resource-level permissions
  hasResourcePermission(userId: string, resourceType: string, resourceId: string, action: string): Promise<boolean>;
  
  // Role validation
  validatePlatformRole(userId: string, requiredRole: PlatformRole): Promise<boolean>;
  validateGymRole(userId: string, gymId: string, requiredRole: GymRole): Promise<boolean>;
  
  // Permission composition
  getUserPermissions(userId: string, gymId?: string): Promise<Permission[]>;
  
  // Role hierarchy
  getRoleHierarchy(role: PlatformRole | GymRole): Promise<(PlatformRole | GymRole)[]>;
}
```

## Data Models

### Enhanced User Role Model

```typescript
// Extended UserRole with permissions
interface EnhancedUserRole {
  id: string;
  userId: string;
  gymId: string;
  role: GymRole;
  permissions: string[]; // Additional specific permissions
  grantedBy: string; // Admin who granted this role
  grantedAt: Date;
  expiresAt?: Date; // Optional role expiration
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Permission definitions
interface PermissionDefinition {
  id: string;
  name: string;
  description: string;
  resource: string;
  action: string;
  scope: 'PLATFORM' | 'GYM' | 'RESOURCE';
  isSystemPermission: boolean; // Cannot be modified
  createdAt: Date;
}

// Role-Permission mapping
interface RolePermissionMapping {
  id: string;
  roleType: string; // PlatformRole or GymRole
  roleName: string;
  permissionId: string;
  isInherited: boolean; // Inherited from parent role
  createdAt: Date;
}
```

### Security Audit Model

```typescript
interface SecurityAuditLog {
  id: string;
  userId: string;
  sessionId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  gymId?: string;
  result: 'ALLOWED' | 'DENIED';
  reason?: string;
  ipAddress: string;
  userAgent: string;
  requestId: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  metadata: Json; // Additional context
  timestamp: Date;
}
```

## Error Handling

### Standardized Security Errors

```typescript
enum SecurityErrorCode {
  AUTHENTICATION_REQUIRED = 'AUTHENTICATION_REQUIRED',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  INVALID_ROLE = 'INVALID_ROLE',
  GYM_ACCESS_DENIED = 'GYM_ACCESS_DENIED',
  RESOURCE_ACCESS_DENIED = 'RESOURCE_ACCESS_DENIED',
  ROLE_EXPIRED = 'ROLE_EXPIRED',
  ACCOUNT_SUSPENDED = 'ACCOUNT_SUSPENDED'
}

interface SecurityError {
  code: SecurityErrorCode;
  message: string;
  requiredRole?: string;
  requiredPermissions?: string[];
  currentRole?: string;
  currentPermissions?: string[];
  gymId?: string;
  resourceId?: string;
}
```

### Error Response Format

```typescript
interface SecurityErrorResponse {
  error: {
    code: SecurityErrorCode;
    message: string;
    details: {
      requiredRole?: string;
      requiredPermissions?: string[];
      currentRole?: string;
      currentPermissions?: string[];
      gymContext?: string;
      resourceContext?: string;
    };
    timestamp: string;
    requestId: string;
  };
}
```

## Testing Strategy

### 1. Unit Tests

- **Permission Validation Tests**: Test individual permission checks for all role combinations
- **Middleware Tests**: Test each middleware component in isolation
- **Role Hierarchy Tests**: Verify role inheritance and permission composition
- **Error Handling Tests**: Test all security error scenarios

### 2. Integration Tests

- **End-to-End Security Tests**: Test complete request flows with different user roles
- **Cross-Gym Permission Tests**: Test permissions across multiple gyms
- **Role Transition Tests**: Test permission changes when roles are modified
- **Audit Logging Tests**: Verify all security events are properly logged

### 3. Security Tests

- **Privilege Escalation Tests**: Attempt to access higher-privilege resources
- **Cross-Gym Access Tests**: Attempt to access resources from unauthorized gyms
- **Token Manipulation Tests**: Test with modified or expired authentication tokens
- **Boundary Condition Tests**: Test edge cases in permission validation

### 4. Performance Tests

- **Permission Check Performance**: Measure latency of permission validation
- **Concurrent Access Tests**: Test system under high concurrent load
- **Database Query Optimization**: Ensure efficient permission queries
- **Cache Performance Tests**: Test permission caching effectiveness

## Implementation Phases

### Phase 1: Core Permission System
- Implement PermissionService with basic validation
- Create enhanced middleware system
- Add security audit logging
- Update existing procedures to use new middleware

### Phase 2: Advanced Role Management
- Implement role hierarchy and inheritance
- Add resource-level permissions
- Create permission management interfaces
- Add role expiration and lifecycle management

### Phase 3: Security Hardening
- Implement comprehensive audit logging
- Add security monitoring and alerting
- Create security dashboard for administrators
- Add automated security policy enforcement

### Phase 4: Performance Optimization
- Implement permission caching
- Optimize database queries
- Add performance monitoring
- Create permission preloading strategies

## Security Considerations

### 1. Defense in Depth
- Multiple validation layers prevent single points of failure
- Database-level security policies as backup
- Audit logging for all security events
- Regular security assessments and penetration testing

### 2. Principle of Least Privilege
- Users granted minimum necessary permissions
- Role-based access with explicit permission grants
- Regular permission audits and cleanup
- Automatic permission expiration where appropriate

### 3. Secure by Default
- All endpoints require explicit permission grants
- New features default to most restrictive permissions
- Security middleware applied by default
- Comprehensive error handling prevents information leakage

### 4. Monitoring and Alerting
- Real-time security event monitoring
- Automated alerts for suspicious activity
- Regular security reports and analytics
- Integration with external security tools

## Migration Strategy

### 1. Backward Compatibility
- Existing endpoints continue to work during migration
- Gradual rollout of new security middleware
- Feature flags for new security features
- Comprehensive testing before production deployment

### 2. Data Migration
- Migrate existing roles to new permission system
- Preserve existing user access patterns
- Validate data integrity throughout migration
- Rollback procedures for migration issues

### 3. User Communication
- Clear communication about security improvements
- Documentation updates for developers
- Training for administrators on new features
- Support for users experiencing access issues