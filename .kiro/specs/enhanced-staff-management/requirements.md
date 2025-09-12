# Requirements Document

## Introduction

This feature enhances the existing staff management system with comprehensive functionality for gym administrators to manage staff profiles, attendance tracking, payroll calculation, and improved user interface. The system will provide automated salary calculations based on attendance, leave management, and deduction policies while fixing existing UI/UX issues in the staff table and invitation modal.

## Requirements

### Requirement 1

**User Story:** As a gym admin, I want the staff table to have proper responsive design and scrolling behavior, so that I can view all staff information without UI elements overlapping or becoming inaccessible.

#### Acceptance Criteria

1. WHEN I scroll through the staff table THEN the table SHALL remain properly positioned and not go under the filter section
2. WHEN I view the staff table on different screen sizes THEN all columns SHALL be properly visible and accessible
3. WHEN I interact with table filters THEN they SHALL remain fixed and accessible during scrolling
4. WHEN I view staff data THEN the table SHALL have proper spacing and alignment for all columns

### Requirement 2

**User Story:** As a gym admin, I want the staff invitation modal to fit properly within the window viewport, so that I can access all action buttons and complete the invitation process without zooming out.

#### Acceptance Criteria

1. WHEN I open the staff invitation modal THEN it SHALL fit completely within the viewport without requiring scrolling
2. WHEN I navigate through modal steps THEN all action buttons SHALL be visible and accessible
3. WHEN I complete form fields THEN the modal SHALL adjust its height dynamically to accommodate content
4. WHEN I use the modal on different screen sizes THEN it SHALL remain fully functional and accessible

### Requirement 3

**User Story:** As a gym admin, I want to assign staff members only to staff roles (not admin), so that role assignments are appropriate and secure.

#### Acceptance Criteria

1. WHEN I invite a new staff member THEN the assignment section SHALL only show staff role options
2. WHEN I view role selection THEN admin roles SHALL be excluded from staff assignment options
3. WHEN I assign roles THEN the system SHALL validate that only staff-appropriate roles are selected
4. WHEN staff members are created THEN they SHALL have appropriate permissions based on their staff role

### Requirement 4

**User Story:** As a gym admin, I want role definitions to be managed through enums, so that roles are consistent, type-safe, and properly displayed throughout the system.

#### Acceptance Criteria

1. WHEN roles are defined THEN they SHALL be implemented as TypeScript enums with consistent naming
2. WHEN roles are displayed in the UI THEN they SHALL show user-friendly labels derived from enum values
3. WHEN roles are stored in the database THEN they SHALL use enum values for consistency
4. WHEN new roles are added THEN they SHALL be added to the enum definition and automatically available system-wide

### Requirement 5

**User Story:** As a gym admin, I want comprehensive employment details to be mandatory during staff invitation, so that I have complete information for payroll and management purposes.

#### Acceptance Criteria

1. WHEN I invite staff members THEN employment details SHALL be required and cannot be skipped
2. WHEN I enter employment details THEN I SHALL provide salary, working hours/shifts, holiday entitlements, and deduction policies
3. WHEN I set deduction policies THEN I SHALL specify what deductions apply and their amounts/percentages
4. WHEN employment details are incomplete THEN the system SHALL prevent invitation completion with clear validation messages

### Requirement 6

**User Story:** As a gym admin, I want to view detailed staff profiles with comprehensive information, so that I can manage each staff member effectively.

#### Acceptance Criteria

1. WHEN I view a staff profile THEN I SHALL see complete employment details including salary, holidays, working hours, and deduction policies
2. WHEN I access staff information THEN I SHALL see their role displayed using the proper enum-based role system
3. WHEN I review staff data THEN I SHALL see their current status, join date, and all relevant employment information
4. WHEN I need to edit staff information THEN I SHALL have access to modify employment details and role assignments

### Requirement 7

**User Story:** As a gym admin, I want to track staff attendance including check-ins, check-outs, leaves, and holidays, so that I can monitor staff presence and calculate accurate payroll.

#### Acceptance Criteria

1. WHEN I view staff attendance THEN I SHALL see a comprehensive log of check-ins, check-outs, leaves, and holidays
2. WHEN staff members check in/out THEN the system SHALL record timestamps and calculate total working hours
3. WHEN staff take leaves THEN I SHALL see whether they are paid or unpaid leaves
4. WHEN holidays occur THEN the system SHALL track paid holidays separately from regular leave days

### Requirement 8

**User Story:** As a gym admin, I want automatic monthly payroll calculation based on attendance data, so that staff salaries are calculated accurately without manual computation.

#### Acceptance Criteria

1. WHEN the month ends THEN the system SHALL automatically calculate each staff member's pay based on their attendance
2. WHEN calculating pay THEN the system SHALL factor in working hours, leaves, holidays, and applicable deductions
3. WHEN deductions apply THEN they SHALL be calculated according to the predefined deduction policies
4. WHEN pay is calculated THEN it SHALL account for paid leaves and holidays as per employment terms

### Requirement 9

**User Story:** As a gym admin, I want to manually edit payroll calculations and view payout history, so that I can make adjustments when needed and maintain financial records.

#### Acceptance Criteria

1. WHEN I view calculated payroll THEN I SHALL have the option to manually edit amounts before finalizing
2. WHEN I make manual adjustments THEN the system SHALL track and log the changes with reasons
3. WHEN I finalize payouts THEN they SHALL be recorded in the payout history with timestamps
4. WHEN I view payout history THEN I SHALL see all past payments with details of calculations and any manual adjustments

### Requirement 10

**User Story:** As a gym admin, I want the staff list table to display role information using the new enum system, so that I can quickly identify each staff member's role and responsibilities.

#### Acceptance Criteria

1. WHEN I view the staff list THEN each staff member SHALL display their role using the enum-based role labels
2. WHEN I filter staff by role THEN the filters SHALL use the enum-based role system
3. WHEN I sort staff by role THEN the sorting SHALL work correctly with the enum-based role hierarchy
4. WHEN new staff are added THEN their roles SHALL immediately appear correctly in the staff list table

### Requirement 11

**User Story:** As a gym admin, I want comprehensive employment details to include shift patterns and working hour specifications, so that I can properly schedule staff and calculate overtime.

#### Acceptance Criteria

1. WHEN I set employment details THEN I SHALL specify regular working hours, shift patterns, and overtime policies
2. WHEN staff work beyond regular hours THEN the system SHALL identify and calculate overtime pay
3. WHEN I schedule staff THEN I SHALL see their defined working hours and shift preferences
4. WHEN calculating payroll THEN overtime hours SHALL be calculated at the specified overtime rate

### Requirement 12

**User Story:** As a gym admin, I want detailed deduction policies that specify reasons and amounts, so that payroll deductions are transparent and properly documented.

#### Acceptance Criteria

1. WHEN I define deduction policies THEN I SHALL specify the reason, calculation method (fixed amount or percentage), and conditions
2. WHEN deductions are applied THEN staff SHALL see clear explanations of what was deducted and why
3. WHEN I review payroll THEN I SHALL see a breakdown of all deductions applied to each staff member
4. WHEN deduction policies change THEN the system SHALL apply new policies only to future payroll periods