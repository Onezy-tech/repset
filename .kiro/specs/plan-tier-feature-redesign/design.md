# Design Document

## Overview

The Plan-Tier-Feature Redesign fundamentally restructures the Repset platform's feature management system by removing tier restrictions from features and implementing a plan-based tier system. This design eliminates the current feature-tier coupling and introduces a flexible system where:

1. **Features are tier-agnostic** - Any feature can be assigned to any plan
2. **Plans have tier levels** (1, 2, 3) - Establishing clear hierarchy
3. **Resource limits are tier-specific** - Same feature, different limits based on plan tier
4. **Superadmin controls everything** - Unified interface for complete system management

This approach provides maximum flexibility for business model changes while maintaining clear resource boundaries and user expectations.

## Architecture

### High-Level Architecture Changes

```mermaid
graph TB
    subgraph "Current System (Tier-Based Features)"
        CF[Features] --> CT[Tier Requirements]
        CT --> CP1[Plans]
        CP1 --> CU[Users]
    end
    
    subgraph "New System (Plan-Based Tiers)"
        NF[Features] --> NPF[Plan-Feature Assignments]
        NP[Plans] --> NT[Tier Levels 1,2,3]
        NT --> NRL[Resource Limits]
        NPF --> NP
        NP --> NU[Users]
        NRL --> NU
    end
```

### Core Architectural Principles

1. **Separation of Concerns**: Features define functionality, plans define access, tiers define limits
2. **Flexibility First**: Any feature can be assigned to any plan regardless of tier
3. **Resource-Based Limitations**: Tiers control resource usage, not feature access
4. **Database-Driven Configuration**: All configurations stored in database for runtime flexibility
5. **Backward Compatibility**: Existing APIs continue to work during transition

## Components and Interfaces

### Database Schema Changes

#### Modified Tables

**PlatformPlan** (Enhanced)
```sql
-- Add tier column if not exists
ALTER TABLE "PlatformPlan" ADD COLUMN IF NOT EXISTS "tier" INTEGER DEFAULT 1;
-- Remove tier validation from features
-- Tier now only affects resource limits, not feature access
```

**FeatureDefinition** (Modified)
```sql
-- Remove or ignore requiredPlanTier column
-- Features no longer have tier requirements
ALTER TABLE "FeatureDefinition" ALTER COLUMN "requiredPlanTier" SET DEFAULT 1;
-- This column becomes unused but kept for migration compatibility
```

#### New Tables

**PlanFeatureResourceLimit** (New)
```sql
CREATE TABLE "PlanFeatureResourceLimit" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  "planId" TEXT NOT NULL,
  "featureId" TEXT NOT NULL,
  "resourceType" TEXT NOT NULL, -- 'maxMembers', 'apiCalls', 'storage', etc.
  "tierLimits" JSONB NOT NULL, -- {1: 100, 2: 1000, 3: -1}
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  
  CONSTRAINT "PlanFeatureResourceLimit_planId_fkey" 
    FOREIGN KEY ("planId") REFERENCES "PlatformPlan"("id") ON DELETE CASCADE,
  CONSTRAINT "PlanFeatureResourceLimit_featureId_fkey" 
    FOREIGN KEY ("featureId") REFERENCES "FeatureDefinition"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX "PlanFeatureResourceLimit_planId_featureId_resourceType_key" 
  ON "PlanFeatureResourceLimit"("planId", "featureId", "resourceType");
```

**ResourceTypeDefinition** (New)
```sql
CREATE TABLE "ResourceTypeDefinition" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL UNIQUE, -- 'maxMembers', 'apiCallsPerMonth', etc.
  "name" TEXT NOT NULL, -- 'Maximum Members', 'API Calls per Month'
  "description" TEXT,
  "unit" TEXT, -- 'members', 'calls', 'GB', etc.
  "dataType" TEXT NOT NULL DEFAULT 'number', -- 'number', 'boolean', 'string'
  "defaultValue" JSONB, -- Default value for new configurations
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
```

**PlanTierTemplate** (New)
```sql
CREATE TABLE "PlanTierTemplate" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL, -- 'Standard Gym Package', 'Enterprise Setup'
  "description" TEXT,
  "tierLevel" INTEGER NOT NULL,
  "featureIds" TEXT[], -- Array of feature IDs to include
  "resourceLimits" JSONB NOT NULL, -- Default resource limits for this template
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
```

### API Layer Changes

#### New TRPC Router: `planTierManagementRouter`

```typescript
export const planTierManagementRouter = router({
  // Plan Management
  createPlan: superAdminProcedure
    .input(createPlanSchema)
    .mutation(async ({ input }) => {
      // Create plan with tier level
      // Auto-assign core features
      // Set default resource limits based on tier
    }),

  updatePlanTier: superAdminProcedure
    .input(updatePlanTierSchema)
    .mutation(async ({ input }) => {
      // Update plan tier level
      // Recalculate resource limits
      // Notify affected users
    }),

  // Feature Assignment
  assignFeatureToPlan: superAdminProcedure
    .input(assignFeatureSchema)
    .mutation(async ({ input }) => {
      // Assign feature to plan (no tier validation)
      // Set default resource limits for all tiers
    }),

  removeFeatureFromPlan: superAdminProcedure
    .input(removeFeatureSchema)
    .mutation(async ({ input }) => {
      // Remove feature from plan
      // Clean up resource limit configurations
    }),

  // Resource Limit Management
  setResourceLimits: superAdminProcedure
    .input(resourceLimitsSchema)
    .mutation(async ({ input }) => {
      // Set tier-specific resource limits for feature
      // Validate limits make sense (tier 3 >= tier 2 >= tier 1)
    }),

  getResourceLimits: superAdminProcedure
    .input(getResourceLimitsSchema)
    .query(async ({ input }) => {
      // Get current resource limits for plan-feature combination
    }),

  // Template Management
  createPlanTemplate: superAdminProcedure
    .input(createTemplateSchema)
    .mutation(async ({ input }) => {
      // Create reusable plan template
    }),

  applyPlanTemplate: superAdminProcedure
    .input(applyTemplateSchema)
    .mutation(async ({ input }) => {
      // Apply template to existing plan
      // Merge with existing configurations
    }),

  // Analytics
  getPlanTierAnalytics: superAdminProcedure
    .input(analyticsSchema)
    .query(async ({ input }) => {
      // Return usage analytics by plan tier
      // Feature adoption rates
      // Resource utilization
    })
});
```

#### Enhanced Feature Access Service

```typescript
export class EnhancedFeatureAccessService {
  /**
   * Check feature access (no tier validation)
   */
  async checkFeatureAccess(
    userId: string,
    featureCode: string
  ): Promise<FeatureAccessResult> {
    // Get user's plan
    // Check if feature is assigned to plan
    // Return access result (no tier checking)
  }

  /**
   * Get resource limits for user's plan tier
   */
  async getResourceLimits(
    userId: string,
    featureCode: string,
    resourceType: string
  ): Promise<ResourceLimitResult> {
    // Get user's plan and tier
    // Return tier-specific resource limits
  }

  /**
   * Check resource usage against limits
   */
  async checkResourceUsage(
    userId: string,
    featureCode: string,
    resourceType: string,
    currentUsage: number
  ): Promise<ResourceUsageResult> {
    // Get tier-specific limits
    // Compare with current usage
    // Return usage status and recommendations
  }
}
```

### UI Components

#### Superadmin Plan-Tier-Feature Management Interface

```typescript
// Main management interface
interface PlanTierFeatureManagerProps {
  plans: PlatformPlan[];
  features: FeatureDefinition[];
  resourceTypes: ResourceTypeDefinition[];
}

// Component hierarchy:
// PlanTierFeatureManager
// ├── PlanTierSelector (select plan and view tier)
// ├── FeatureAssignmentPanel (assign/remove features)
// ├── ResourceLimitEditor (set tier-specific limits)
// ├── TemplateManager (create/apply templates)
// └── AnalyticsPanel (view usage analytics)
```

**PlanTierSelector Component**
```typescript
interface PlanTierSelectorProps {
  plans: PlatformPlan[];
  selectedPlan: PlatformPlan | null;
  onPlanSelect: (plan: PlatformPlan) => void;
  onTierChange: (planId: string, newTier: number) => void;
}

// Features:
// - Visual tier indicator (1, 2, 3)
// - Plan statistics (users, features, usage)
// - Tier change controls with impact preview
```

**FeatureAssignmentPanel Component**
```typescript
interface FeatureAssignmentPanelProps {
  plan: PlatformPlan;
  availableFeatures: FeatureDefinition[];
  assignedFeatures: FeatureDefinition[];
  onAssignFeature: (featureId: string) => void;
  onRemoveFeature: (featureId: string) => void;
}

// Features:
// - Drag-and-drop feature assignment
// - Feature search and filtering
// - Bulk assignment operations
// - Assignment impact preview
```

**ResourceLimitEditor Component**
```typescript
interface ResourceLimitEditorProps {
  plan: PlatformPlan;
  feature: FeatureDefinition;
  resourceTypes: ResourceTypeDefinition[];
  currentLimits: PlanFeatureResourceLimit[];
  onUpdateLimits: (limits: ResourceLimitUpdate[]) => void;
}

// Features:
// - Tier-specific limit inputs (1, 2, 3)
// - Visual limit comparison across tiers
// - Validation (tier 3 >= tier 2 >= tier 1)
// - Usage impact calculator
```

## Data Models

### Core Data Structures

```typescript
// Enhanced plan with tier information
interface EnhancedPlatformPlan extends PlatformPlan {
  tier: number; // 1, 2, or 3
  assignedFeatures: FeatureDefinition[];
  resourceLimits: PlanFeatureResourceLimit[];
  userCount: number;
  usageStats: PlanUsageStats;
}

// Resource limit configuration
interface PlanFeatureResourceLimit {
  id: string;
  planId: string;
  featureId: string;
  resourceType: string;
  tierLimits: Record<number, number | -1>; // {1: 100, 2: 1000, 3: -1}
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Resource type definition
interface ResourceTypeDefinition {
  id: string;
  code: string; // 'maxMembers', 'apiCallsPerMonth'
  name: string; // 'Maximum Members'
  description?: string;
  unit: string; // 'members', 'calls', 'GB'
  dataType: 'number' | 'boolean' | 'string';
  defaultValue: any;
  isActive: boolean;
}

// Plan template for quick setup
interface PlanTierTemplate {
  id: string;
  name: string;
  description?: string;
  tierLevel: number;
  featureIds: string[];
  resourceLimits: Record<string, Record<number, number>>;
  isActive: boolean;
}

// Resource usage result
interface ResourceUsageResult {
  withinLimit: boolean;
  currentUsage: number;
  limit: number;
  tierLevel: number;
  resourceType: string;
  utilizationPercentage: number;
  recommendedAction?: 'upgrade' | 'optimize' | 'none';
}
```

### Migration Data Structures

```typescript
// Migration mapping for existing tier-based features
interface FeatureTierMigrationMap {
  featureCode: string;
  currentTierRequirement: number;
  targetPlanAssignments: {
    planId: string;
    shouldAssign: boolean;
    reason: string;
  }[];
  resourceLimitMappings: {
    resourceType: string;
    currentLimits: Record<number, number>;
    newLimits: Record<number, number>;
  }[];
}

// Migration result tracking
interface MigrationResult {
  totalFeatures: number;
  migratedFeatures: number;
  failedFeatures: string[];
  planAssignments: number;
  resourceLimitConfigurations: number;
  warnings: string[];
  errors: string[];
}
```

## Error Handling

### Error Types and Handling Strategy

```typescript
// Plan-tier specific errors
export class PlanTierError extends TRPCError {
  constructor(
    public planId: string,
    public tierLevel: number,
    public reason: string
  ) {
    super({
      code: "BAD_REQUEST",
      message: `Plan tier error (Plan: ${planId}, Tier: ${tierLevel}): ${reason}`,
    });
  }
}

export class ResourceLimitError extends TRPCError {
  constructor(
    public featureCode: string,
    public resourceType: string,
    public tierLevel: number,
    public limit: number,
    public attempted: number
  ) {
    super({
      code: "FORBIDDEN",
      message: `Resource limit exceeded: ${attempted}/${limit} ${resourceType} (Tier ${tierLevel})`,
    });
  }
}

export class InvalidTierConfigurationError extends TRPCError {
  constructor(
    public configType: string,
    public details: string
  ) {
    super({
      code: "BAD_REQUEST",
      message: `Invalid tier configuration for ${configType}: ${details}`,
    });
  }
}
```

### Validation Rules

1. **Tier Progression Validation**: Higher tiers must have equal or greater limits
2. **Feature Assignment Validation**: Core features cannot be removed from plans
3. **Resource Limit Validation**: Limits must be positive numbers or -1 (unlimited)
4. **Plan Tier Validation**: Plans must have valid tier levels (1, 2, or 3)

## Testing Strategy

### Unit Tests

```typescript
// Service layer tests
describe('PlanTierManagementService', () => {
  describe('assignFeatureToPlan', () => {
    it('should assign feature to plan regardless of tier');
    it('should create default resource limits');
    it('should handle core feature assignment');
  });

  describe('setResourceLimits', () => {
    it('should validate tier progression');
    it('should update existing limits');
    it('should handle unlimited (-1) values');
  });
});

// Access service tests
describe('EnhancedFeatureAccessService', () => {
  describe('checkFeatureAccess', () => {
    it('should grant access if feature assigned to plan');
    it('should deny access if feature not assigned');
    it('should ignore tier requirements');
  });

  describe('getResourceLimits', () => {
    it('should return tier-specific limits');
    it('should handle missing configurations');
    it('should return unlimited for tier 3');
  });
});
```

### Integration Tests

```typescript
describe('Plan-Tier-Feature Integration', () => {
  it('should create plan with tier and assign features');
  it('should update tier and recalculate limits');
  it('should apply template to existing plan');
  it('should migrate existing tier-based features');
});
```

### E2E Tests

```typescript
describe('Superadmin Plan Management', () => {
  it('should create new plan with tier selection');
  it('should assign features using drag-and-drop');
  it('should configure resource limits for all tiers');
  it('should apply template and customize');
});
```

## Performance Considerations

### Optimization Strategies

1. **Caching Layer**
   - Cache plan-feature assignments
   - Cache resource limit configurations
   - Cache user plan information

2. **Database Optimization**
   - Index on plan tier levels
   - Index on feature assignments
   - Composite indexes for resource limit queries

3. **Query Optimization**
   - Batch resource limit queries
   - Preload plan configurations
   - Use database views for complex analytics

### Monitoring and Metrics

```typescript
// Performance metrics to track
interface PlanTierMetrics {
  featureAccessLatency: number;
  resourceLimitCheckLatency: number;
  planConfigurationLoadTime: number;
  cacheHitRate: number;
  migrationProgress: number;
}
```

## Security Considerations

### Access Control

1. **Superadmin Only**: All plan-tier management restricted to superadmin role
2. **Audit Logging**: All configuration changes logged with user and timestamp
3. **Validation**: All inputs validated and sanitized
4. **Rate Limiting**: API endpoints rate-limited to prevent abuse

### Data Protection

1. **Encryption**: Sensitive configuration data encrypted at rest
2. **Backup**: Regular backups of configuration data
3. **Rollback**: Ability to rollback configuration changes
4. **Compliance**: Ensure changes comply with data protection regulations

## Migration Strategy

### Phase 1: Database Schema Updates
1. Add tier column to PlatformPlan table
2. Create new resource limit tables
3. Create migration tracking tables

### Phase 2: Service Layer Updates
1. Update feature access service to ignore tier requirements
2. Implement resource limit checking
3. Create plan-tier management service

### Phase 3: API Layer Updates
1. Create new TRPC router for plan-tier management
2. Update existing endpoints to use new logic
3. Maintain backward compatibility

### Phase 4: UI Implementation
1. Create superadmin plan-tier management interface
2. Update existing feature management UI
3. Add migration tools and status displays

### Phase 5: Data Migration
1. Migrate existing tier-based feature assignments
2. Create default resource limit configurations
3. Validate migration results

### Phase 6: Testing and Rollout
1. Comprehensive testing of new system
2. Gradual rollout with feature flags
3. Monitor performance and user feedback

## Rollback Plan

### Rollback Triggers
- Critical performance degradation
- Data integrity issues
- User experience problems
- Security vulnerabilities

### Rollback Process
1. **Immediate**: Switch feature flag to disable new system
2. **Database**: Restore previous schema if needed
3. **Code**: Deploy previous version of services
4. **Data**: Restore from backup if corruption occurred
5. **Validation**: Verify system functionality after rollback

### Recovery Strategy
- Maintain parallel systems during transition
- Keep detailed migration logs for troubleshooting
- Have automated rollback scripts ready
- Monitor key metrics continuously during rollout