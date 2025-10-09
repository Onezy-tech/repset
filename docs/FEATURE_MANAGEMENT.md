# Feature Management System

## Overview

The Repset platform uses a sophisticated feature management system that controls access to different functionalities based on subscription plans, permission levels, and user roles. This document explains how features, plans, permissions, and access control work together.

## Core Components

### 1. Feature Definition (`FeatureDefinition`)

**Purpose**: Defines all available features in the platform.

```typescript
interface FeatureDefinition {
  id: string;
  code: string;                // Machine-readable identifier (e.g., "MEMBER_MANAGEMENT")
  name: string;               // Human-readable name (e.g., "Member Management")
  description?: string;       // Feature description
  category: string;          // Feature category (core, analytics, staff, etc.)
  isCore: boolean;           // Whether this is a core feature (always included)
  requiredPlanTier: number;  // Minimum plan tier required (1=Basic, 2=Pro, 3=Enterprise)
  metadata?: any;            // Additional configuration and limits
}
```

**Key Properties**:
- `code`: Used for programmatic checks (case-sensitive)
- `isCore`: Core features are available to all users regardless of subscription
- `requiredPlanTier`: Minimum plan tier needed to access this feature
- `category`: Groups related features together

### 2. Platform Plans (`PlatformPlan`)

**Purpose**: Define subscription tiers with different pricing and feature sets.

```typescript
interface PlatformPlan {
  id: string;
  name: string;              // Plan name (e.g., "Basic", "Pro", "Enterprise")
  description?: string;      // Plan description
  price: Decimal;           // Monthly/yearly cost
  duration: number;         // Duration in days
  trialDuration: number;    // Trial period in days
  gymLimit: number;         // Maximum gyms allowed (-1 = unlimited)
  tier: number;             // Plan tier (1=Basic, 2=Pro, 3=Enterprise)
  status: PlatformPlanStatus; // ACTIVE or INACTIVE
  platformPlanFeatures: PlatformPlanFeature[]; // Features included in this plan
}
```

**Key Properties**:
- `tier`: Determines feature availability hierarchy
- `gymLimit`: Controls how many gyms an admin can create
- `platformPlanFeatures`: Junction table linking plans to features

### 3. Platform Plan Features (`PlatformPlanFeature`)

**Purpose**: Junction table that links plans to features with specific permission levels and limitations.

```typescript
interface PlatformPlanFeature {
  id: string;
  planId: string;
  featureId: string;
  isEnabled: boolean;           // Whether this feature is enabled for this plan
  permissionLevel: PermissionLevel; // Level of access (NONE, READ, LIMITED, FULL)
  limitations?: any;            // Feature-specific restrictions
}
```

**Permission Levels**:
- `NONE`: No access to this feature
- `READ`: Read-only access
- `LIMITED`: Limited access with restrictions
- `FULL`: Full access to the feature

### 4. Permission Levels (`PermissionLevel`)

**Hierarchy** (lowest to highest):
```typescript
enum PermissionLevel {
  NONE = 0,     // No access
  READ = 1,     // View-only
  LIMITED = 2,  // Partial functionality
  FULL = 3      // Complete access
}
```

## How It Works

### 1. Feature Access Check Flow

```typescript
async function checkFeatureAccess(adminId: string, featureCode: string): Promise<FeaturePermission> {
  // 1. Get admin's subscription and plan
  const adminInfo = await getAdminPermissionInfo(adminId);
  
  // 2. Check if subscription is active
  if (!adminInfo.subscription || adminInfo.subscription.status !== 'ACTIVE') {
    return { hasAccess: false, permissionLevel: PermissionLevel.NONE };
  }
  
  // 3. Find feature in the plan
  const planFeature = adminInfo.subscription.plan.features.find(f => f.feature.code === featureCode);
  
  // 4. Check if it's a core feature (always available)
  if (!planFeature) {
    const feature = await prisma.featureDefinition.findUnique({ where: { code: featureCode } });
    if (feature?.isCore) {
      return { hasAccess: true, permissionLevel: PermissionLevel.FULL };
    }
    return { hasAccess: false, permissionLevel: PermissionLevel.NONE };
  }
  
  // 5. Check if feature is enabled and return permission level
  return {
    hasAccess: planFeature.isEnabled,
    permissionLevel: planFeature.permissionLevel,
    limitations: planFeature.limitations
  };
}
```

### 2. Subscription-Feature Relationship

```mermaid
graph TD
    A[AdminProfile] --> B[PlatformSubscription]
    B --> C[PlatformPlan]
    C --> D[PlatformPlanFeature]
    D --> E[FeatureDefinition]
    D --> F[PermissionLevel]
    D --> G[Limitations]
```

### 3. Permission Service Usage

The `PermissionService` provides methods for feature access control:

```typescript
// Check if admin has access to a feature
const permission = await permissionService.checkFeatureAccess(adminId, 'MEMBER_MANAGEMENT');
if (!permission.hasAccess) {
  throw new Error('Access denied');
}

// Require specific permission level
await permissionService.requireFeatureAccess(adminId, 'ANALYTICS', PermissionLevel.READ);

// Check multiple features at once
const permissions = await permissionService.checkMultipleFeatures(adminId, [
  'MEMBER_MANAGEMENT',
  'STAFF_MANAGEMENT',
  'ANALYTICS'
]);
```

### 4. Resource Limitations

Features can have limitations that restrict usage:

```typescript
interface FeatureLimitations {
  maxMembers?: number;        // Maximum members allowed
  maxStaff?: number;         // Maximum staff members
  maxClasses?: number;       // Maximum classes per month
  storageLimit?: number;     // Storage limit in MB
  apiCallsPerMonth?: number; // API rate limits
}

// Example: Check if admin can create more members
const canCreate = await permissionService.checkResourceLimit(
  adminId, 
  'MEMBER_MANAGEMENT', 
  'members', 
  currentMemberCount
);

if (!canCreate.canCreate) {
  throw new Error(`Member limit reached (${canCreate.limit})`);
}
```

## Feature Categories

### Core Features (Always Available)
- Basic profile management
- Basic gym information
- Essential member operations

### Premium Features (Plan-Dependent)
- **Analytics**: `ANALYTICS_DASHBOARD`, `REPORTS`, `INSIGHTS`
- **Staff Management**: `STAFF_MANAGEMENT`, `PAYROLL`, `ATTENDANCE_TRACKING`
- **Advanced Member Management**: `MEMBER_ANALYTICS`, `AUTOMATED_BILLING`
- **Communication**: `SMS_NOTIFICATIONS`, `EMAIL_CAMPAIGNS`, `WHATSAPP_INTEGRATION`
- **API Access**: `API_ACCESS`, `WEBHOOKS`, `THIRD_PARTY_INTEGRATIONS`

## Implementation Examples

### 1. Feature-Gated Route Protection

```typescript
// In tRPC procedures
const memberManagementRouter = router({
  createMember: protectedProcedure
    .use(async (opts) => {
      const adminId = await getAdminIdFromUser(opts.ctx.user.id);
      await permissionService.requireFeatureAccess(adminId, 'MEMBER_MANAGEMENT', PermissionLevel.FULL);
      return opts.next();
    })
    .mutation(async ({ ctx, input }) => {
      // Create member logic
    }),

  listMembers: protectedProcedure
    .use(async (opts) => {
      const adminId = await getAdminIdFromUser(opts.ctx.user.id);
      await permissionService.requireFeatureAccess(adminId, 'MEMBER_MANAGEMENT', PermissionLevel.READ);
      return opts.next();
    })
    .query(async ({ ctx }) => {
      // List members logic
    })
});
```

### 2. Frontend Feature Checks

```typescript
// React component example
function MemberManagementPage() {
  const { data: permissions } = api.permissions.getAdminFeatures.useQuery();
  
  const memberManagement = permissions?.find(p => p.code === 'MEMBER_MANAGEMENT');
  
  if (!memberManagement?.hasAccess) {
    return <UpgradePrompt feature="Member Management" />;
  }
  
  return (
    <div>
      <MemberList />
      {memberManagement.permissionLevel === 'FULL' && (
        <CreateMemberButton />
      )}
    </div>
  );
}
```

### 3. Seeding Features and Plans

```typescript
// Database seeding example
const features = [
  {
    code: 'MEMBER_MANAGEMENT',
    name: 'Member Management',
    category: 'core',
    isCore: true,
    requiredPlanTier: 1
  },
  {
    code: 'ANALYTICS_DASHBOARD',
    name: 'Analytics Dashboard',
    category: 'analytics',
    isCore: false,
    requiredPlanTier: 2
  },
  {
    code: 'API_ACCESS',
    name: 'API Access',
    category: 'integration',
    isCore: false,
    requiredPlanTier: 3
  }
];

const planFeatures = [
  // Basic Plan (Tier 1) - Core features only
  { planId: 'basic', featureId: 'MEMBER_MANAGEMENT', permissionLevel: 'FULL', limitations: { maxMembers: 100 } },
  
  // Pro Plan (Tier 2) - Core + analytics
  { planId: 'pro', featureId: 'MEMBER_MANAGEMENT', permissionLevel: 'FULL', limitations: { maxMembers: 500 } },
  { planId: 'pro', featureId: 'ANALYTICS_DASHBOARD', permissionLevel: 'FULL', limitations: {} },
  
  // Enterprise Plan (Tier 3) - All features
  { planId: 'enterprise', featureId: 'MEMBER_MANAGEMENT', permissionLevel: 'FULL', limitations: {} },
  { planId: 'enterprise', featureId: 'ANALYTICS_DASHBOARD', permissionLevel: 'FULL', limitations: {} },
  { planId: 'enterprise', featureId: 'API_ACCESS', permissionLevel: 'FULL', limitations: {} }
];
```

## Performance Optimizations

### 1. Database Indexes

The system includes optimized indexes for frequently queried columns:

```sql
-- Performance indexes for feature queries
CREATE INDEX "PlatformPlanFeature_planId_isEnabled_idx" ON "PlatformPlanFeature"("planId", "isEnabled");
CREATE INDEX "FeatureDefinition_category_isCore_idx" ON "FeatureDefinition"("category", "isCore");
CREATE INDEX "PlatformSubscription_adminProfileId_status_idx" ON "PlatformSubscription"("adminProfileId", "status");
```

### 2. Caching

- Admin permission information is cached for 5 minutes
- Feature definitions are cached until deployment
- Plan features are cached per plan

### 3. Bulk Operations

The permission service supports bulk feature checks:

```typescript
const permissions = await permissionService.checkMultipleFeatures(adminId, [
  'MEMBER_MANAGEMENT',
  'STAFF_MANAGEMENT', 
  'ANALYTICS_DASHBOARD'
]);
```

## Best Practices

### 1. Feature Naming
- Use SCREAMING_SNAKE_CASE for feature codes
- Be descriptive but concise
- Group related features with prefixes (e.g., `ANALYTICS_`, `MEMBER_`)

### 2. Permission Levels
- Use `READ` for view-only access
- Use `LIMITED` for restricted functionality
- Use `FULL` for complete access
- Consider limitations for fine-grained control

### 3. Error Handling
- Always check feature access before operations
- Provide clear error messages for access denials
- Guide users to upgrade when appropriate

### 4. Testing
- Test feature access at subscription level
- Verify permission level enforcement
- Test limitation constraints
- Validate upgrade/downgrade scenarios

This feature management system provides flexible, scalable access control while maintaining performance and user experience.