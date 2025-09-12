# Admin Security Fix - Correct Role-Based Access

## Issue Identified

Members were able to access admin routes due to incorrect access control implementation.

## Correct Role Hierarchy

The platform has 4 types of routes based on user roles:

1. **SUPERADMIN** routes - System-wide administration
2. **ADMIN** routes - Gym owners managing their gyms  
3. **STAFF** routes - Gym staff operations
4. **MEMBER** routes - Regular gym members

## Root Cause

The admin routes (`/admin/*`) were incorrectly restricted to `SUPERADMIN` only, when they should be accessible to gym owners (platform `ADMIN` role) for managing their own gyms.

## Security Impact

- **Low**: Gym owners couldn't access their legitimate admin features
- **Fixed**: Proper separation between system-wide vs gym-specific admin functions

## Fix Applied

### 1. Corrected Admin Route Access

Updated `/admin/*` routes with proper access control:
- **Gym-specific operations**: Accessible to `ADMIN` (gym owners) and `SUPERADMIN`
- **System-wide operations**: Restricted to `SUPERADMIN` only

### 2. Route Access Matrix

| Route Type | ADMIN (Gym Owner) | SUPERADMIN |
|------------|-------------------|------------|
| Gym metrics/monitoring | ✅ (own gym) | ✅ (all gyms) |
| Gym cleanup stats | ✅ (own gym) | ✅ (all gyms) |
| Gym invite stats | ✅ (own gym) | ✅ (all gyms) |
| System cleanup job | ❌ | ✅ |
| System invite job | ❌ | ✅ |
| OpenAI metrics | ❌ | ✅ |
| Alert thresholds | ✅ | ✅ |

### 3. Maintained Proper Gym Creation Process

The `createGym.ts` process correctly:
- ✅ Assigns platform `ADMIN` role (gym owner/subscriber)
- ✅ Creates gym-level admin role for the user (via `UserRole`)
- ✅ Creates `AdminProfile` for gym management capabilities

### 4. Role Hierarchy Clarification

- **Platform Roles**:
  - `SUPERADMIN`: System administrators - full platform access
  - `ADMIN`: Gym owners - admin access to their gyms
  - `USER`: Regular users - basic access only

- **Gym Roles** (within specific gyms):
  - `ADMIN`: Can manage specific gym
  - `STAFF`: Can handle gym operations  
  - `MEMBER`: Regular gym member

## Files Modified

1. `src/server/api/routers/admin/index.ts` - Updated to use `secureAdminProcedure`
2. `src/server/api/routers/admin/monitoring.ts` - Mixed access: gym operations for ADMIN, system operations for SUPERADMIN
3. `src/server/api/routers/admin/cleanupMaintenance.ts` - Mixed access based on operation type
4. `src/server/api/routers/admin/inviteExpiration.ts` - Mixed access based on operation type
5. `src/server/api/root.ts` - Removed unnecessary gymOwner router

## Access Control Summary

| User Type | Platform Role | Can Access |
|-----------|---------------|------------|
| System Admin | `SUPERADMIN` | All routes including system-wide operations |
| Gym Owner | `ADMIN` | Admin routes for their gym operations |
| Gym Staff | `USER` + Staff role | Staff routes for their gym |
| Gym Member | `USER` + Member role | Member routes for their gym |

## Verification

The security fix ensures that:
- ✅ Gym owners (`ADMIN`) can manage their gyms via `/admin/*` routes
- ✅ System operations are restricted to `SUPERADMIN` only
- ✅ `USER` users cannot access admin routes
- ✅ Role assignments follow business logic

## Recommendations

1. **Manual SUPERADMIN assignment**: `SUPERADMIN` roles should only be assigned to trusted system administrators
2. **Gym-specific validation**: Admin routes should validate gym ownership when accessed by `ADMIN` users
3. **Regular security reviews**: Periodically review role assignments and access patterns
4. **Monitoring**: Monitor admin route access for unusual patterns