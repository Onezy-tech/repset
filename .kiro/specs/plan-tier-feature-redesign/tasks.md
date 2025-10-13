# Implementation Plan

- [ ] 1. Database schema updates and migrations
  - Create new database tables for resource limits and plan tier management
  - Add tier column to PlatformPlan table if not exists
  - Create migration scripts to preserve existing data
  - _Requirements: 2.1, 2.2, 7.1, 7.2_

  - [ ] 1.1 Create ResourceTypeDefinition table and seed data
    - Write Prisma schema for ResourceTypeDefinition table
    - Create migration file for the new table
    - Seed common resource types (maxMembers, maxStaff, apiCallsPerMonth, etc.)
    - _Requirements: 5.1, 5.2_

  - [ ] 1.2 Create PlanFeatureResourceLimit table
    - Write Prisma schema for PlanFeatureResourceLimit table with tier-based limits
    - Add foreign key constraints to PlatformPlan and FeatureDefinition
    - Create indexes for optimal query performance
    - _Requirements: 4.1, 4.2, 4.3_

  - [ ] 1.3 Create PlanTierTemplate table for template management
    - Write Prisma schema for PlanTierTemplate table
    - Add validation for tier levels and feature assignments
    - Create indexes for template queries
    - _Requirements: 9.1, 9.2, 9.3_

  - [ ] 1.4 Add tier column to PlatformPlan table
    - Create migration to add tier column with default value 1
    - Update existing plans with appropriate tier levels based on naming
    - Add validation constraints for tier values (1, 2, 3)
    - _Requirements: 2.1, 2.2, 2.3_

  - [ ]* 1.5 Write database migration tests
    - Test migration scripts with sample data
    - Verify foreign key constraints work correctly
    - Test rollback scenarios
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 2. Update core services to remove tier restrictions from features
  - Modify FeatureAccessService to ignore tier requirements on features
  - Create new ResourceLimitService for tier-based resource checking
  - Update existing feature access logic to use plan-based assignments only
  - _Requirements: 1.1, 1.2, 3.1, 3.2_

  - [ ] 2.1 Create ResourceLimitService for tier-based resource management
    - Implement service to check resource limits based on plan tier
    - Add methods for getting, setting, and validating resource limits
    - Include caching for frequently accessed resource limits
    - _Requirements: 4.1, 4.2, 4.3, 8.1_

  - [ ] 2.2 Update FeatureAccessService to remove tier validation
    - Remove tier requirement checking from checkFeatureAccess method
    - Update feature access to only check plan-feature assignments
    - Maintain backward compatibility for existing API calls
    - _Requirements: 1.1, 1.2, 1.3, 11.1_

  - [ ] 2.3 Create PlanTierManagementService
    - Implement service for managing plan tier assignments
    - Add methods for assigning features to plans without tier restrictions
    - Include validation for core feature assignments
    - _Requirements: 3.1, 3.2, 3.3, 6.1_

  - [ ]* 2.4 Write unit tests for updated services
    - Test resource limit checking with different tier levels
    - Test feature access without tier restrictions
    - Test plan tier management operations
    - _Requirements: 1.1, 3.1, 4.1_

- [ ] 3. Create new TRPC API endpoints for plan-tier management
  - Build planTierManagementRouter with endpoints for superadmin management
  - Add endpoints for resource limit configuration
  - Create template management endpoints
  - _Requirements: 6.1, 6.2, 6.3, 9.1_

  - [ ] 3.1 Create planTierManagementRouter with basic plan operations
    - Implement createPlan, updatePlanTier, and deletePlan mutations
    - Add getPlansByTier and getAllPlansWithFeatures queries
    - Include input validation schemas for all endpoints
    - _Requirements: 2.1, 2.2, 6.1, 6.2_

  - [ ] 3.2 Add feature assignment endpoints to planTierManagementRouter
    - Implement assignFeatureToPlan and removeFeatureFromPlan mutations
    - Add bulkAssignFeatures mutation for multiple feature assignments
    - Include validation to prevent removal of core features
    - _Requirements: 3.1, 3.2, 3.3, 6.1_

  - [ ] 3.3 Create resource limit management endpoints
    - Implement setResourceLimits and getResourceLimits mutations/queries
    - Add validateResourceLimits query for tier progression validation
    - Include bulk resource limit update capabilities
    - _Requirements: 4.1, 4.2, 4.3, 5.1_

  - [ ] 3.4 Add template management endpoints
    - Implement createPlanTemplate, applyPlanTemplate mutations
    - Add getPlanTemplates query with filtering options
    - Include template validation and preview functionality
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [ ]* 3.5 Write API endpoint tests
    - Test all TRPC endpoints with various input scenarios
    - Test error handling and validation
    - Test superadmin permission requirements
    - _Requirements: 6.1, 9.1, 4.1_

- [ ] 4. Build superadmin UI components for plan-tier-feature management
  - Create main PlanTierFeatureManager component
  - Build PlanTierSelector for plan and tier management
  - Implement FeatureAssignmentPanel with drag-and-drop
  - _Requirements: 6.1, 6.2, 6.3_

  - [ ] 4.1 Create PlanTierFeatureManager main container component
    - Build main layout with plan selection and feature management sections
    - Add state management for selected plan and features
    - Include loading states and error handling
    - _Requirements: 6.1, 6.2, 6.3_

  - [ ] 4.2 Build PlanTierSelector component
    - Create plan selection dropdown with tier indicators
    - Add tier change controls with impact preview
    - Include plan statistics display (users, features, usage)
    - _Requirements: 2.1, 2.2, 2.3, 6.1_

  - [ ] 4.3 Implement FeatureAssignmentPanel with drag-and-drop
    - Create draggable feature cards for assignment
    - Add drop zones for plan feature assignment
    - Include search and filtering for available features
    - _Requirements: 3.1, 3.2, 3.3, 6.1_

  - [ ] 4.4 Create ResourceLimitEditor component
    - Build tier-specific limit input controls (1, 2, 3)
    - Add visual comparison of limits across tiers
    - Include validation for tier progression (tier 3 >= tier 2 >= tier 1)
    - _Requirements: 4.1, 4.2, 4.3, 5.1_

  - [ ]* 4.5 Write component tests
    - Test component rendering and user interactions
    - Test drag-and-drop functionality
    - Test form validation and error states
    - _Requirements: 6.1, 3.1, 4.1_

- [ ] 5. Implement template system for quick plan setup
  - Create template creation and management UI
  - Build template application logic
  - Add template validation and preview
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [ ] 5.1 Create PlanTemplateManager component
    - Build template creation form with feature selection
    - Add template list with preview and edit capabilities
    - Include template validation and error handling
    - _Requirements: 9.1, 9.2, 9.4_

  - [ ] 5.2 Implement template application logic
    - Create applyTemplate function with merge capabilities
    - Add preview mode to show changes before applying
    - Include conflict resolution for existing configurations
    - _Requirements: 9.2, 9.3, 9.4_

  - [ ] 5.3 Add template import/export functionality
    - Create JSON import/export for template configurations
    - Add validation for imported template data
    - Include template sharing between environments
    - _Requirements: 9.1, 9.4_

  - [ ]* 5.4 Write template system tests
    - Test template creation and application
    - Test import/export functionality
    - Test conflict resolution scenarios
    - _Requirements: 9.1, 9.2, 9.3_

- [ ] 6. Create data migration system for existing tier-based features
  - Build migration service to convert existing feature-tier assignments
  - Create migration UI for superadmin to review and execute
  - Add rollback capabilities for migration
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [ ] 6.1 Create FeatureTierMigrationService
    - Implement analysis of existing tier-based feature assignments
    - Create mapping logic to convert to plan-based assignments
    - Add validation for migration results
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ] 6.2 Build migration preview and execution UI
    - Create migration preview showing planned changes
    - Add step-by-step migration execution with progress tracking
    - Include rollback UI for undoing migrations
    - _Requirements: 7.1, 7.2, 7.4_

  - [ ] 6.3 Implement migration validation and testing
    - Add pre-migration validation checks
    - Create post-migration verification
    - Include data integrity checks throughout process
    - _Requirements: 7.2, 7.3, 7.4_

  - [ ]* 6.4 Write migration system tests
    - Test migration logic with various data scenarios
    - Test rollback functionality
    - Test data integrity validation
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 7. Add analytics and monitoring for plan-tier usage
  - Create analytics service for plan tier usage tracking
  - Build analytics dashboard for superadmin
  - Add resource utilization monitoring
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [ ] 7.1 Create PlanTierAnalyticsService
    - Implement usage tracking by plan tier and feature
    - Add resource utilization calculation methods
    - Include trend analysis and forecasting
    - _Requirements: 10.1, 10.2, 10.3_

  - [ ] 7.2 Build analytics dashboard components
    - Create charts for plan tier distribution
    - Add feature usage analytics by tier
    - Include resource utilization visualizations
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [ ] 7.3 Add real-time monitoring and alerts
    - Implement resource limit monitoring
    - Add alerts for unusual usage patterns
    - Include performance monitoring for new system
    - _Requirements: 10.2, 10.3, 10.4_

  - [ ]* 7.4 Write analytics tests
    - Test analytics calculation accuracy
    - Test dashboard component rendering
    - Test alert triggering logic
    - _Requirements: 10.1, 10.2, 10.3_

- [ ] 8. Update existing feature access APIs for backward compatibility
  - Modify existing endpoints to work with new plan-tier system
  - Add compatibility layer for legacy tier-based checks
  - Update API documentation
  - _Requirements: 11.1, 11.2, 11.3, 11.4_

  - [ ] 8.1 Create compatibility layer for legacy API calls
    - Implement wrapper functions for existing feature access methods
    - Add translation logic from old tier-based to new plan-based system
    - Maintain existing API response formats
    - _Requirements: 11.1, 11.2, 11.3_

  - [ ] 8.2 Update existing TRPC routers to use new services
    - Modify feature management router to use new plan-tier logic
    - Update user access checking to use resource limits
    - Maintain backward compatibility for client applications
    - _Requirements: 11.1, 11.2, 11.4_

  - [ ] 8.3 Add feature flags for gradual rollout
    - Implement feature flags to control new system activation
    - Add A/B testing capabilities for comparing systems
    - Include rollback mechanisms via feature flags
    - _Requirements: 11.4_

  - [ ]* 8.4 Write backward compatibility tests
    - Test existing API endpoints continue to work
    - Test legacy client applications
    - Test feature flag switching between systems
    - _Requirements: 11.1, 11.2, 11.3_

- [ ] 9. Implement comprehensive error handling and validation
  - Add validation for all plan-tier configurations
  - Create user-friendly error messages
  - Implement error recovery mechanisms
  - _Requirements: 1.4, 2.4, 4.4, 6.4_

  - [ ] 9.1 Create validation schemas for all plan-tier operations
    - Add Zod schemas for plan tier assignments
    - Create resource limit validation rules
    - Include template configuration validation
    - _Requirements: 2.4, 4.4, 9.4_

  - [ ] 9.2 Implement comprehensive error handling
    - Create custom error classes for plan-tier operations
    - Add user-friendly error messages with recovery suggestions
    - Include error logging and monitoring
    - _Requirements: 1.4, 6.4_

  - [ ] 9.3 Add data integrity checks and constraints
    - Implement database constraints for tier progression
    - Add business logic validation for feature assignments
    - Include automated data consistency checks
    - _Requirements: 2.4, 4.4, 7.4_

  - [ ]* 9.4 Write error handling tests
    - Test all validation scenarios
    - Test error recovery mechanisms
    - Test data integrity constraints
    - _Requirements: 1.4, 2.4, 4.4_

- [ ] 10. Performance optimization and caching
  - Implement caching for plan-tier configurations
  - Optimize database queries for resource limit checks
  - Add performance monitoring
  - _Requirements: 8.1, 8.2, 8.3_

  - [ ] 10.1 Implement caching layer for plan-tier data
    - Add Redis caching for frequently accessed plan configurations
    - Create cache invalidation strategies for configuration changes
    - Include cache warming for critical data
    - _Requirements: 8.1, 8.2_

  - [ ] 10.2 Optimize database queries and indexes
    - Add composite indexes for plan-feature-tier queries
    - Optimize resource limit checking queries
    - Include query performance monitoring
    - _Requirements: 8.1, 8.2, 8.3_

  - [ ] 10.3 Add performance monitoring and metrics
    - Implement performance tracking for new system
    - Add metrics for cache hit rates and query performance
    - Include alerting for performance degradation
    - _Requirements: 8.2, 8.3_

  - [ ]* 10.4 Write performance tests
    - Test system performance under load
    - Test cache effectiveness
    - Test database query optimization
    - _Requirements: 8.1, 8.2, 8.3_

- [ ] 11. Integration testing and deployment preparation
  - Create comprehensive integration tests
  - Prepare deployment scripts and rollback procedures
  - Add monitoring and alerting for production deployment
  - _Requirements: All requirements_

  - [ ] 11.1 Create end-to-end integration tests
    - Test complete plan-tier-feature workflows
    - Test migration scenarios with real data
    - Test backward compatibility with existing systems
    - _Requirements: All requirements_

  - [ ] 11.2 Prepare deployment and rollback procedures
    - Create deployment scripts for database migrations
    - Add rollback procedures for each deployment step
    - Include data backup and recovery procedures
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [ ] 11.3 Add production monitoring and alerting
    - Implement comprehensive logging for new system
    - Add alerts for system errors and performance issues
    - Include business metrics monitoring
    - _Requirements: 8.2, 8.3, 10.1_

  - [ ] 11.4 Conduct user acceptance testing
    - Test superadmin interface with real users
    - Validate migration results with stakeholders
    - Gather feedback and iterate on improvements
    - _Requirements: 6.1, 6.2, 6.3, 7.1_