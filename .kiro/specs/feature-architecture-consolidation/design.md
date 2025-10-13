# Design Document

## Overview

This design outlines the consolidation of the feature management system from a basic/advanced separation pattern to a unified single-feature-with-limitations approach. The current system has architectural inconsistency where some features use separate basic/advanced variants (e.g., MEMBER_MANAGEMENT_BASIC, MEMBER_MANAGEMENT_ADVANCED) while newer features use a sophisticated limitations system with metadata.

**Development Context: Complete Architectural Overhaul**
Since the platform is still in development with no production users, we can perform a complete architectural refactor without migration concerns. This allows us to:
- Remove all legacy basic/advanced feature variants immediately
- Implement the consolidated architecture from scratch
- Update all code references in one comprehensive refactor
- Establish the clean architecture as the foundation going forward

The consolidation will create a cleaner, more maintainable architecture that provides better developer experience and simplified SuperAdmin management while establishing consistent patterns for all future development.

## Architecture

### Current State Analysis

**Existing Basic/Advanced Pattern:**
- `MEMBER_MANAGEMENT_BASIC` vs `MEMBER_MANAGEMENT_ADVANCED`
- `ATTENDANCE_TRACKING_BASIC` vs `ATTENDANCE_TRACKING_SMART`
- `PAYMENT_COLLECTION_BASIC` vs `PAYMENT_PROCESSING_AUTOMATED`

**Existing Limitations System:**
- Features have `metadata` field with tier-specific configurations
- `requiredPlanTier` determines minimum access level
- `PermissionLevel` enum controls access granularity
- `PlatformPlanFeature` junction table manages plan-feature relationships

### Target Architecture

**Consolidated Feature Pattern:**
- Single feature per functionality area (e.g., `MEMBER_MANAGEMENT`)
- Tier-specific capabilities controlled through `metadata` and `limitations`
- Consistent permission checking through `FeatureAccessService`
- Unified feature codes throughout the codebase

## Components and Interfaces

### 1. Database Schema Changes

**FeatureDefinition Updates:**
```typescript
// Enhanced metadata structure for consolidated features
interface ConsolidatedFeatureMetadata {
  // Tier-based limitations
  tierLimitations: {
    [tier: number]: {
      maxMembers?: number;
      maxStaff?: number;
      maxLocations?: number;
      features: string[]; // Available sub-features at this tier
      restrictions: string[]; // Disabled capabilities
    };
  };
  
  // Feature capabilities mapping
  capabilities: {
    [capability: string]: {
      requiredTier: number;
      description: string;
      dependsOn?: string[];
    };
  };
}
```

**Implementation Strategy:**
- Replace all basic/advanced feature definitions with consolidated versions
- Update all `PlatformPlanFeature` assignments to use consolidated features
- Remove all legacy feature codes from the system
- Implement clean consolidated architecture from the ground up

### 2. Feature Access Service Enhancement

**Updated FeatureAccessService:**
```typescript
interface ConsolidatedFeatureAccess {
  hasAccess: boolean;
  permissionLevel: PermissionLevel;
  availableCapabilities: string[];
  restrictedCapabilities: string[];
  limitations: Record<string, any>;
  tierInfo: {
    currentTier: number;
    requiredTierForFullAccess: number;
  };
}

class EnhancedFeatureAccessService {
  async checkConsolidatedFeatureAccess(
    adminId: string,
    featureCode: string,
    requestedCapability?: string
  ): Promise<ConsolidatedFeatureAccess>;
  
  async getAvailableCapabilities(
    adminId: string,
    featureCode: string
  ): Promise<string[]>;
  
  async checkCapabilityAccess(
    adminId: string,
    featureCode: string,
    capability: string
  ): Promise<boolean>;
}
```

### 3. Feature Code Mapping

**Consolidation Mapping:**
```typescript
const FEATURE_CONSOLIDATION_MAP = {
  // Member Management
  'MEMBER_MANAGEMENT_BASIC': 'MEMBER_MANAGEMENT',
  'MEMBER_MANAGEMENT_ADVANCED': 'MEMBER_MANAGEMENT',
  
  // Attendance Tracking
  'ATTENDANCE_TRACKING_BASIC': 'ATTENDANCE_TRACKING',
  'ATTENDANCE_TRACKING_SMART': 'ATTENDANCE_TRACKING',
  
  // Payment Processing
  'PAYMENT_COLLECTION_BASIC': 'PAYMENT_PROCESSING',
  'PAYMENT_PROCESSING_AUTOMATED': 'PAYMENT_PROCESSING',
  
  // Staff Management (already consolidated)
  'STAFF_MANAGEMENT': 'STAFF_MANAGEMENT',
  
  // Analytics (already consolidated)
  'REVENUE_ANALYTICS': 'ANALYTICS',
  'MEMBER_ENGAGEMENT_INSIGHTS': 'ANALYTICS',
  'ATTENDANCE_PATTERN_ANALYSIS': 'ANALYTICS',
};
```

### 4. Plan Features Configuration

**Updated Plan Features Structure:**
```typescript
// Replace src/lib/pricing/planFeatures.ts structure
export const CONSOLIDATED_PLAN_FEATURES = {
  starter: {
    tier: 1,
    features: [
      {
        code: "MEMBER_MANAGEMENT",
        name: "Member Management",
        category: "core",
        description: "Complete member management system",
        isCore: true,
        requiredPlanTier: 1,
        metadata: {
          tierLimitations: {
            1: {
              maxMembers: 100,
              features: ["basic_profiles", "contact_management"],
              restrictions: ["custom_fields", "document_upload", "photo_support"]
            },
            2: {
              maxMembers: 1000,
              features: ["basic_profiles", "contact_management", "custom_fields", "document_upload", "photo_support"],
              restrictions: []
            }
          }
        }
      }
    ]
  }
};
```

## Data Models

### 1. Enhanced Feature Definition

```typescript
interface ConsolidatedFeatureDefinition {
  id: string;
  code: string; // Consolidated code (e.g., "MEMBER_MANAGEMENT")
  name: string;
  description: string;
  category: string;
  isCore: boolean;
  requiredPlanTier: number;
  
  // Enhanced metadata for tier-based capabilities
  metadata: {
    tierLimitations: Record<number, TierLimitation>;
    capabilities: Record<string, CapabilityDefinition>;
    legacyMapping?: LegacyFeatureMapping;
  };
  
  createdAt: DateTime;
  updatedAt: DateTime;
}

interface TierLimitation {
  maxMembers?: number;
  maxStaff?: number;
  maxLocations?: number;
  features: string[];
  restrictions: string[];
}

interface CapabilityDefinition {
  requiredTier: number;
  description: string;
  dependsOn?: string[];
}

interface LegacyFeatureMapping {
  basicFeatureCode?: string;
  advancedFeatureCode?: string;
}
```

### 2. Consolidated Feature Structure

```typescript
interface ConsolidatedFeature {
  code: string; // e.g., "MEMBER_MANAGEMENT"
  name: string; // e.g., "Member Management"
  category: string;
  description: string;
  isCore: boolean;
  requiredPlanTier: number;
  metadata: ConsolidatedFeatureMetadata;
}

interface PlanFeatureAssignment {
  planId: string;
  featureCode: string;
  isEnabled: boolean;
  permissionLevel: PermissionLevel;
  limitations: Record<string, any>;
}
```

## Error Handling

### 1. Migration Error Handling

**Migration Validation:**
```typescript
interface MigrationValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  affectedUsers: number;
  affectedPlans: number;
}

class MigrationValidator {
  async validateConsolidation(
    migrationPlan: FeatureMigrationPlan
  ): Promise<MigrationValidationResult>;
  
  async validateUserAccess(
    userId: string,
    beforeFeatures: string[],
    afterFeatures: string[]
  ): Promise<boolean>;
}
```

**Rollback Strategy:**
```typescript
interface MigrationRollbackPlan {
  migrationId: string;
  rollbackSteps: {
    step: string;
    action: 'restore_feature' | 'update_assignment' | 'revert_metadata';
    data: any;
  }[];
  
  validationChecks: {
    userAccessCheck: boolean;
    planIntegrityCheck: boolean;
    featureConsistencyCheck: boolean;
  };
}
```

### 2. Runtime Error Handling

**Feature Access Errors:**
```typescript
class ConsolidatedFeatureError extends TRPCError {
  constructor(
    public featureCode: string,
    public requestedCapability: string,
    public userTier: number,
    public requiredTier: number
  ) {
    super({
      code: "FORBIDDEN",
      message: `Capability '${requestedCapability}' requires tier ${requiredTier} (current: ${userTier})`,
    });
  }
}
```

## Testing Strategy

### 1. Migration Testing

**Pre-Migration Tests:**
- Validate current feature assignments
- Test user access patterns
- Verify plan-feature relationships
- Check feature usage analytics

**Migration Tests:**
- Test migration scripts with sample data
- Validate data integrity during migration
- Test rollback procedures
- Verify user access preservation

**Post-Migration Tests:**
- Validate consolidated feature access
- Test tier-based limitations
- Verify UI functionality
- Check API compatibility

### 2. Feature Access Testing

**Unit Tests:**
```typescript
describe('ConsolidatedFeatureAccess', () => {
  test('should grant basic capabilities to tier 1 users', async () => {
    const result = await featureAccessService.checkConsolidatedFeatureAccess(
      'user-id',
      'MEMBER_MANAGEMENT'
    );
    
    expect(result.hasAccess).toBe(true);
    expect(result.availableCapabilities).toContain('basic_profiles');
    expect(result.restrictedCapabilities).toContain('custom_fields');
  });
  
  test('should grant advanced capabilities to tier 2 users', async () => {
    // Test implementation
  });
});
```

**Integration Tests:**
```typescript
describe('FeatureMigration', () => {
  test('should preserve user access after migration', async () => {
    // Test user access before migration
    const beforeAccess = await checkUserFeatureAccess(userId, 'MEMBER_MANAGEMENT_BASIC');
    
    // Run migration
    await runFeatureMigration('MEMBER_MANAGEMENT');
    
    // Test user access after migration
    const afterAccess = await checkUserFeatureAccess(userId, 'MEMBER_MANAGEMENT');
    
    expect(afterAccess.capabilities).toEqual(beforeAccess.capabilities);
  });
});
```

### 3. Performance Testing

**Load Testing:**
- Test feature access service performance with consolidated features
- Validate database query performance with new schema
- Test drag-and-drop interface with consolidated features

**Scalability Testing:**
- Test with large numbers of users and plans
- Validate metadata query performance
- Test concurrent feature access checks

## Implementation Phases

### Phase 1: Foundation (Week 1)
- Create consolidated feature definitions
- Implement enhanced FeatureAccessService
- Update database schema with new metadata structure
- Remove all legacy basic/advanced feature codes

### Phase 2: Code Refactor (Week 2)
- Update all feature code references throughout the codebase
- Implement consolidated feature checking
- Update plan features configuration
- Refactor feature guards and middleware

### Phase 3: Interface Updates (Week 3)
- Update drag-and-drop feature management interface
- Update SuperAdmin feature management components
- Update any user-facing feature displays
- Implement consolidated feature presentation

### Phase 4: Testing & Validation (Week 4)
- Comprehensive testing of consolidated system
- Performance optimization
- Validate all feature access patterns work correctly
- Final integration testing and deployment

## Risk Mitigation

### 1. Data Integrity Risks
- **Risk:** User access changes during migration
- **Mitigation:** Comprehensive pre-migration validation and rollback procedures

### 2. Performance Risks
- **Risk:** Slower feature access checks with complex metadata
- **Mitigation:** Database indexing optimization and caching strategies

### 3. User Experience Risks
- **Risk:** Confusion during transition period
- **Mitigation:** Clear communication and gradual rollout with feature flags

### 4. Development Risks
- **Risk:** Breaking existing functionality
- **Mitigation:** Extensive testing, feature flags, and staged deployment

## Success Metrics

### 1. Technical Metrics
- Zero user access regressions after migration
- <100ms feature access check response time
- 100% test coverage for consolidated features
- Zero data integrity issues

### 2. User Experience Metrics
- Reduced support tickets related to feature confusion
- Improved SuperAdmin feature management efficiency
- Consistent feature presentation across all interfaces

### 3. Maintenance Metrics
- Reduced codebase complexity (fewer feature variants)
- Faster new feature implementation
- Improved developer onboarding time