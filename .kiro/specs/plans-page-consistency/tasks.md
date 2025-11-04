# Implementation Plan

- [x] 1. Enhance CreatePlanModal to support multiple modes





  - Add mode prop ('create' | 'edit' | 'view') to component interface
  - Implement conditional rendering based on mode
  - Add planId prop for edit and view modes
  - Create data fetching logic for edit/view modes using existing API
  - _Requirements: 3.1, 3.2, 4.1, 4.2_

- [x] 1.1 Implement edit mode functionality


  - Pre-populate form fields with existing plan data
  - Update form submission to use edit API endpoint
  - Handle loading states during data fetching
  - Add proper error handling for edit operations
  - _Requirements: 3.2, 4.4_


- [x] 1.2 Implement view mode functionality

  - Create read-only form display with plan details
  - Show comprehensive plan information including stats
  - Disable form inputs and hide action buttons appropriately
  - Display plan metadata (creation date, last modified, etc.)
  - _Requirements: 3.3, 4.3, 4.5_

- [x] 1.3 Update modal header and actions based on mode


  - Change modal title based on operation (Create, Edit, View)
  - Show appropriate action buttons for each mode
  - Add edit button in view mode to switch to edit mode
  - Handle mode transitions within the modal
  - _Requirements: 4.1, 4.2_

- [x] 2. Create statistics calculation utilities





  - Write functions to calculate total revenue from plans array
  - Implement active subscriptions aggregation
  - Create average revenue calculation logic
  - Add top performing plan identification
  - _Requirements: 2.1, 2.2_


- [x] 2.1 Implement stats dashboard component

  - Create reusable StatCard component for individual metrics
  - Build StatsGrid component to display all statistics
  - Add loading skeleton states for statistics
  - Implement error handling for stats calculation
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 3. Convert PlansContent to card-based layout





  - Replace existing table/grid with card-based design from GymPlans
  - Implement responsive card grid layout
  - Add popular plan badges and visual indicators
  - Include benefits preview in card display
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 3.1 Add action buttons to plan cards


  - Implement Edit and View buttons on each plan card
  - Connect buttons to enhanced CreatePlanModal
  - Add hover effects and visual feedback
  - Handle button click events with proper plan ID passing
  - _Requirements: 1.3, 3.1, 3.2_

- [x] 3.2 Integrate stats dashboard into PlansContent


  - Add StatsGrid component to PlansContent header
  - Connect statistics calculation to plans data
  - Implement loading states for stats display
  - Add error handling for statistics failures
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 4. Fix GymPlans component action buttons










  - Update Edit button to open CreatePlanModal in edit mode
  - Update View button to open CreatePlanModal in view mode
  - Add proper event handlers with plan ID parameter
  - Implement modal state management in GymPlans component

  - _Requirements: 6.1, 6.2, 6.3_


- [x] 4.1 Add CreatePlanModal integration to GymPlans


  - Import and configure enhanced CreatePlanModal
  - Add modal state management (isOpen, mode, selectedPlanId)
  - Connect action buttons to modal opening functions
  - Handle modal close and data refresh after operations
  - _Requirements: 6.4, 6.5_

- [x] 5. Apply consistent visual styling








  - Update PlansContent to match GymPlans visual design
  - Implement consistent animations and transitions
  - Add proper loading skeleton components
  - Apply consistent color scheme and typography
  - _Requirements: 1.1, 1.2, 1.4, 1.5_


- [x] 5.1 Implement responsive design improvements



  - Ensure card layout works on mobile devices
  - Add proper breakpoints for different screen sizes
  - Optimize modal display for mobile screens
  - Test and fix any layout issues across devices
  - _Requirements: 1.1, 1.2_

- [x] 6. Add comprehensive error handling





  - Implement error boundaries for component failures
  - Add proper error states for API failures
  - Create user-friendly error messages
  - Add retry mechanisms for failed operations
  - _Requirements: 2.4, 4.4_

- [ ]* 6.1 Write unit tests for enhanced CreatePlanModal
  - Test mode switching functionality
  - Test form validation in different modes
  - Test API integration for create/edit operations
  - Test error handling and loading states
  - _Requirements: 3.1, 3.2, 4.4_

- [ ]* 6.2 Write integration tests for component interactions
  - Test modal opening from PlansContent cards
  - Test modal opening from GymPlans action buttons
  - Test data flow between components
  - Test statistics calculation and display
  - _Requirements: 6.1, 6.2, 2.1, 2.2_

- [ ] 7. Final integration and testing
  - Test complete user flow from plans page to modal operations
  - Verify consistency between PlansContent and GymPlans
  - Test all modal modes with real data
  - Perform cross-browser compatibility testing
  - _Requirements: 1.1, 1.2, 3.1, 6.5_