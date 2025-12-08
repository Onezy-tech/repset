# Requirements Document

## Introduction

This feature aims to unify the standalone plans management page with the gym-specific plans component to provide a consistent user experience. The standalone plans page should adopt the modern design, statistics display, and functionality patterns from the GymPlans component while maintaining its comprehensive management capabilities. Additionally, this feature will fix the non-functional action buttons in the GymPlans component and enhance the CreatePlanModal to support create, edit, and view operations.

## Glossary

- **Plans_Management_System**: The standalone plans page located at `/[gymId]/admin/management/plans`
- **GymPlans_Component**: The plans display component used within gym management pages
- **CreatePlanModal**: Unified modal component for creating, editing, and viewing plan information
- **Stats_Dashboard**: Statistics overview showing key metrics like revenue, active subscriptions, etc.
- **Plan_Card**: Individual plan display component with modern card-based design
- **Action_Buttons**: Edit and View buttons on plan cards that trigger modal operations

## Requirements

### Requirement 1

**User Story:** As a gym administrator, I want the standalone plans page to have the same modern design and layout as the gym plans component, so that I have a consistent experience across the application.

#### Acceptance Criteria

1. WHEN the Plans_Management_System loads, THE system SHALL display plans using the same card-based layout as GymPlans_Component
2. WHEN viewing plans, THE Plans_Management_System SHALL use the same visual styling, animations, and hover effects as GymPlans_Component
3. WHEN plans are displayed, THE system SHALL show the same plan information structure including popular badges, benefits, and action buttons
4. WHEN no plans exist, THE Plans_Management_System SHALL display the same empty state as GymPlans_Component
5. WHEN loading plans data, THE system SHALL show the same skeleton loading states as GymPlans_Component

### Requirement 2

**User Story:** As a gym administrator, I want to see comprehensive statistics on the plans page, so that I can monitor plan performance and revenue metrics.

#### Acceptance Criteria

1. WHEN the Plans_Management_System loads, THE system SHALL display a Stats_Dashboard with total revenue, active subscriptions, average revenue, and top plan metrics
2. WHEN statistics are calculated, THE system SHALL aggregate data from all plans to show totals and averages
3. WHEN revenue is displayed, THE system SHALL format amounts consistently using the same formatting as GymPlans_Component
4. WHEN loading statistics, THE system SHALL show skeleton loaders for each stat card
5. WHEN statistics fail to load, THE system SHALL display appropriate error states

### Requirement 3

**User Story:** As a gym administrator, I want to use the same CreatePlanModal for creating, editing, and viewing plan details, so that I have a unified and consistent plan management experience.

#### Acceptance Criteria

1. WHEN a user clicks create plan, THE system SHALL open the CreatePlanModal component in creation mode
2. WHEN a user clicks edit on a plan, THE system SHALL open the CreatePlanModal component with existing plan data pre-populated
3. WHEN a user clicks view on a plan, THE system SHALL open the CreatePlanModal component in view-only mode with plan details displayed
4. WHEN the CreatePlanModal is used for editing, THE system SHALL allow modifications to all plan fields and save changes
5. WHEN the CreatePlanModal is used for viewing, THE system SHALL display all plan information in read-only format

### Requirement 4

**User Story:** As a gym administrator, I want the CreatePlanModal to handle all plan operations seamlessly, so that I don't need to learn different interfaces for different actions.

#### Acceptance Criteria

1. WHEN the CreatePlanModal opens in any mode, THE system SHALL display appropriate modal title based on the operation (Create, Edit, or View)
2. WHEN plan operations complete successfully, THE system SHALL refresh the plans display and close the modal
3. WHEN viewing plan details in the modal, THE system SHALL show all plan information including benefits, pricing, and metadata
4. WHEN editing plans through the modal, THE system SHALL validate input and provide appropriate feedback
5. WHEN the modal is closed, THE system SHALL return to the plans grid with updated information if changes were made

### Requirement 6

**User Story:** As a gym administrator, I want the action buttons on plan cards in the GymPlans component to work properly, so that I can edit and view plan details directly from the gym management interface.

#### Acceptance Criteria

1. WHEN a user clicks the Edit button on a plan card in GymPlans_Component, THE system SHALL open the CreatePlanModal in edit mode with the selected plan data
2. WHEN a user clicks the View button on a plan card in GymPlans_Component, THE system SHALL open the CreatePlanModal in view mode with the selected plan details
3. WHEN Action_Buttons are clicked, THE system SHALL pass the correct plan ID and operation mode to the CreatePlanModal
4. WHEN plan operations complete in GymPlans_Component, THE system SHALL refresh the plans data and update the display
5. WHEN the CreatePlanModal is opened from GymPlans_Component, THE system SHALL maintain the same functionality as when opened from Plans_Management_System

### Requirement 5

**User Story:** As a gym administrator, I want the same sorting and filtering capabilities as the gym plans component, so that I can organize plans consistently across the application.

#### Acceptance Criteria

1. WHEN sorting options are available, THE Plans_Management_System SHALL provide the same sort options as GymPlans_Component (popular, price, duration, revenue)
2. WHEN sorting is applied, THE system SHALL reorder plans using the same logic as GymPlans_Component
3. WHEN filtering plans, THE system SHALL maintain existing filter functionality while adopting the visual style of GymPlans_Component
4. WHEN search is performed, THE system SHALL filter plans while maintaining the card-based display
5. WHEN view modes are changed, THE system SHALL support both grid and table views with consistent styling