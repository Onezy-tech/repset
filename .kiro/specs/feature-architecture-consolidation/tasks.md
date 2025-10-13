# Implementation Plan

- [x] 1. Create consolidated feature definitions and database structure





  - Replace basic/advanced feature variants with single consolidated features
  - Update FeatureDefinition model to use enhanced metadata structure
  - Create consolidated feature codes (MEMBER_MANAGEMENT, ATTENDANCE_TRACKING, PAYMENT_PROCESSING)
  - _Requirements: 2.1, 2.2, 3.1, 3.2_

- [x] 1.1 Update database schema for consolidated features


  - Modify FeatureDefinition metadata field to support tier-based limitations
  - Update PlatformPlanFeature to work with consolidated features
  - Remove legacy basic/advanced feature definitions from database
  - _Requirements: 4.1, 4.2_

- [x] 1.2 Create consolidated feature metadata structure


  - Define tierLimitations interface for different plan tiers
  - Define capabilities mapping for feature sub-components
  - Implement metadata validation for consolidated features
  - _Requirements: 2.2, 3.3_

- [x] 2. Refactor FeatureAccessService for consolidated architecture





  - Update checkFeatureAccess to work with consolidated features and tier limitations
  - Implement capability-based access checking within features
  - Remove hardcoded basic/advanced feature lists
  - _Requirements: 3.2, 3.3, 5.1, 5.2_

- [x] 2.1 Implement enhanced feature access methods


  - Create checkConsolidatedFeatureAccess method with tier-based capability checking
  - Implement getAvailableCapabilities method for feature sub-components
  - Create checkCapabilityAccess method for granular permission checking
  - _Requirements: 7.2, 7.3_

- [x] 2.2 Update resource limitation checking



  - Modify getCurrentResourceCount to work with consolidated features
  - Update limitation enforcement to use metadata-based restrictions
  - Implement tier-based limitation validation
  - _Requirements: 7.2, 7.4_

- [x] 3. Update plan features configuration





  - Replace src/lib/pricing/planFeatures.ts with consolidated structure
  - Remove all basic/advanced feature variants (MEMBER_MANAGEMENT_BASIC, etc.)
  - Implement consolidated features with tier-based metadata
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 3.1 Create consolidated plan feature definitions


  - Define MEMBER_MANAGEMENT with tier 1 and tier 2 capabilities
  - Define ATTENDANCE_TRACKING with basic and advanced capabilities
  - Define PAYMENT_PROCESSING with manual and automated capabilities
  - _Requirements: 2.1, 2.2_

- [x] 3.2 Update helper functions for consolidated features


  - Modify getFeaturesForTier to work with consolidated features and limitations
  - Update isFeatureAvailableForTier to check tier-based capabilities
  - Remove getPlanByTier function or update for consolidated structure
  - _Requirements: 5.1, 5.2_

- [x] 4. Update feature guard middleware





  - Modify featureGuards to use consolidated feature codes
  - Update createFeatureGuard to work with capability-based checking
  - Remove hardcoded basic/advanced feature references
  - _Requirements: 5.1, 5.2, 5.4_

- [x] 4.1 Refactor predefined feature guards


  - Update memberManagement guard to use MEMBER_MANAGEMENT
  - Update staffManagement guard to use consolidated STAFF_MANAGEMENT
  - Update all other guards to use consolidated feature codes
  - _Requirements: 5.1, 5.2_

- [x] 4.2 Implement capability-based guard options


  - Add capability parameter to feature guard options
  - Implement capability checking within guard middleware
  - Update guard error messages for consolidated features
  - _Requirements: 5.4, 7.2_

- [x] 5. Update drag-and-drop feature management interface





  - Modify DragDropFeatureManagementPage to display consolidated features
  - Update feature pool to show single features instead of basic/advanced variants
  - Implement tier-based limitation display for consolidated features
  - _Requirements: 6.1, 6.2, 6.3_

- [x] 5.1 Update FeaturePool component


  - Remove basic/advanced feature filtering
  - Display consolidated features with tier-based capability indicators
  - Update feature cards to show limitation information
  - _Requirements: 6.1, 6.3_

- [x] 5.2 Update PlanDropZones component


  - Modify plan feature display to show consolidated features
  - Implement tier-based limitation indicators for assigned features
  - Update drag-and-drop logic for consolidated features
  - _Requirements: 6.2, 6.4_

- [x] 6. Update all code references to use consolidated feature codes





  - Search and replace all MEMBER_MANAGEMENT_BASIC references with MEMBER_MANAGEMENT
  - Search and replace all ATTENDANCE_TRACKING_BASIC references with ATTENDANCE_TRACKING
  - Search and replace all PAYMENT_COLLECTION_BASIC references with PAYMENT_PROCESSING
  - _Requirements: 5.1, 5.2_

- [x] 6.1 Update server-side feature references


  - Update all tRPC procedures using feature guards
  - Update feature checking in service classes
  - Update any hardcoded feature code references
  - _Requirements: 5.1, 5.2_

- [x] 6.2 Update client-side feature references


  - Update React components that check feature access
  - Update any feature-based conditional rendering
  - Update feature display components
  - _Requirements: 5.1, 5.2_

- [x] 7. Update feature management services





  - Modify featureManagementService to work with consolidated features
  - Update feature creation/editing to use consolidated structure
  - Remove basic/advanced feature management logic
  - _Requirements: 2.1, 2.2, 4.3_

- [x] 7.1 Update SuperAdmin feature management API


  - Modify feature CRUD operations for consolidated structure
  - Update plan-feature assignment logic
  - Implement tier-based limitation management
  - _Requirements: 2.3, 2.4, 6.4_

- [x] 7.2 Update feature initialization and seeding


  - Create database seed scripts for consolidated features
  - Update server initialization to create consolidated features
  - Remove legacy basic/advanced feature seeding
  - _Requirements: 4.1, 4.4_

- [-] 8. Comprehensive testing and validation



  - Update all feature access tests to use consolidated feature codes
  - Test tier-based limitation enforcement
  - Validate drag-and-drop interface with consolidated features
  - _Requirements: 8.1, 8.2, 8.4_

- [x] 8.1 Update unit tests for feature access


  - Modify FeatureAccessService tests for consolidated features
  - Test capability-based access checking
  - Test tier-based limitation enforcement
  - _Requirements: 8.1, 8.2_

- [ ] 8.2 Update integration tests






  - Test consolidated features in tRPC procedures
  - Test drag-and-drop interface functionality
  - Test SuperAdmin feature management workflows
  - _Requirements: 8.4_

- [ ] 8.3 Performance testing and optimization
  - Test feature access performance with consolidated structure
  - Optimize database queries for tier-based limitations
  - Validate drag-and-drop interface performance
  - _Requirements: 8.4_