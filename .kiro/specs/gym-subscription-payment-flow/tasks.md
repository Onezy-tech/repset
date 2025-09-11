# Implementation Plan

- [x] 1. Database Schema Enhancements






  - Enhance Payment model with manual payment fields and discount support
  - Add audit logging capabilities to GymSubscription model
  - Create PaymentMethodConfig model for gym-specific payment method configuration
  - Create SubscriptionAuditLog model for tracking all subscription changes
  - Add database indexes for performance optimization
  - _Requirements: 5.1, 2.1, 4.1_

- [x] 2. Core Service Layer Implementation





- [x] 2.1 Create Subscription Management Service


  - Implement SubscriptionManagementService class with CRUD operations
  - Add subscription status automation and lifecycle management
  - Implement subscription validation and business rules
  - Create methods for extending, suspending, and cancelling subscriptions
  - _Requirements: 1.1, 1.2, 1.3, 3.1, 3.2_

- [x] 2.2 Create Payment Processing Service


  - Implement PaymentProcessingService class for manual payment recording
  - Add discount calculation logic for percentage and fixed amount discounts
  - Create payment validation and receipt generation functionality
  - Implement payment-subscription linking automation
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 2.3 Create Financial Reporting Service


  - Implement FinancialReportingService class for accurate revenue calculations
  - Fix revenue calculation discrepancies between dashboard and member pages
  - Add methods for actual vs planned revenue comparison
  - Create subscription metrics and analytics calculations
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 3. tRPC API Layer Implementation







- [x] 3.1 Create Subscription Management Router



  - Implement admin subscription CRUD operations with proper validation
  - Add subscription status update endpoints with audit logging
  - Create subscription history and analytics endpoints
  - Implement proper error handling and permission checks
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_


- [x] 3.2 Create Payment Management Router

  - Implement manual payment recording endpoints with validation
  - Add payment history and search functionality
  - Create discount calculation and application endpoints
  - Implement receipt generation and download endpoints
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3.3 Create Financial Analytics Router


  - Implement revenue analytics endpoints with accurate calculations
  - Add subscription metrics and reporting endpoints
  - Create export functionality for financial data
  - Fix member page revenue calculation to show actual payments
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [-] 4. Frontend Component Development



- [x] 4.1 Enhance Members Directory Component


  - Add subscription status indicators and visual elements
  - Integrate subscription management actions in member rows
  - Add subscription-based filtering and search capabilities
  - Display payment status and next billing information
  - _Requirements: 1.1, 1.2, 7.1, 7.2_

- [x] 4.2 Create Subscription Management Modal






  - Build comprehensive subscription lifecycle management interface
  - Implement subscription creation, update, and cancellation flows
  - Add subscription history display and status change tracking
  - Create form validation and error handling for subscription operations
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 4.3 Create Payment Recording Modal





  - Build manual payment recording interface with payment type selection
  - Implement discount application with percentage and fixed amount options
  - Add payment validation and receipt generation functionality
  - Create payment history display and search capabilities
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 4.4 Fix Revenue Calculation Components





  - Update dashboard revenue cards to use unified calculation service
  - Fix member page revenue display to show actual payment amounts
  - Add revenue comparison displays (actual vs planned)
  - Implement discount impact analytics in financial displays
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [-] 5. Member Subscription Portal



- [-] 5.1 Create Member Subscription Display Component

  - Build member-facing subscription information display
  - Show current subscription status, plan details, and expiry information
  - Display payment history with clear transaction details
  - Add renewal reminders and contact information for assistance
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 5.2 Create Available Plans Display Component
  - Show all available gym plans with pricing and benefits
  - Display plan comparison functionality for members
  - Add contact information for plan changes and upgrades
  - Implement responsive design for mobile and desktop viewing
  - _Requirements: 6.1, 6.2, 6.5_

- [x] 6. Integration and Enhancement Tasks





- [x] 6.1 Enhance Member Invite System Integration


  - Update member invite flow to use new payment recording system
  - Integrate discount application in invite payment processing
  - Ensure subscription creation uses enhanced subscription management service
  - Add proper error handling and validation for invite-based subscriptions
  - _Requirements: 2.1, 2.2, 7.4, 7.5_

- [x] 6.2 Update Dashboard Statistics Integration


  - Integrate subscription metrics into existing gym dashboard
  - Fix revenue calculations to show actual payment amounts
  - Add subscription status distribution charts and analytics
  - Update member statistics to include subscription information
  - _Requirements: 4.1, 4.2, 7.1, 7.2, 7.3_


- [x] 6.3 Enhance Member Management System

  - Update member directory filters to include subscription status
  - Add subscription actions to member management workflows
  - Integrate payment recording into member management interface
  - Update member profile displays to show subscription information
  - _Requirements: 1.1, 7.1, 7.2, 7.3, 7.5_

- [ ] 7. Testing and Quality Assurance
- [ ] 7.1 Write Unit Tests for Service Layer
  - Create comprehensive tests for SubscriptionManagementService
  - Write tests for PaymentProcessingService with discount calculations
  - Add tests for FinancialReportingService revenue calculations
  - Implement error handling and edge case testing
  - _Requirements: All requirements validation_

- [ ] 7.2 Write Integration Tests for tRPC Routers
  - Test subscription management API endpoints with proper permissions
  - Validate payment recording endpoints with various scenarios
  - Test financial analytics endpoints for accuracy
  - Ensure proper error handling and validation across all endpoints
  - _Requirements: All requirements validation_

- [ ] 7.3 Write Component Tests for Frontend
  - Test subscription management modal functionality
  - Validate payment recording modal with discount calculations
  - Test member subscription portal display accuracy
  - Ensure responsive design and accessibility compliance
  - _Requirements: All requirements validation_

- [ ] 8. Documentation and Deployment Preparation
- [ ] 8.1 Create API Documentation
  - Document all new tRPC endpoints with examples
  - Create service layer documentation with usage patterns
  - Add database schema documentation for new models
  - Write integration guides for existing system components
  - _Requirements: All requirements documentation_

- [ ] 8.2 Create User Documentation
  - Write admin guides for subscription management workflows
  - Create payment recording documentation with examples
  - Document financial reporting and analytics features
  - Add troubleshooting guides for common scenarios
  - _Requirements: All requirements user guidance_

- [ ] 8.3 Performance Optimization and Monitoring
  - Implement database query optimization for subscription operations
  - Add performance monitoring for payment processing workflows
  - Create caching strategies for frequently accessed subscription data
  - Implement proper error logging and monitoring for production
  - _Requirements: System performance and reliability_