# Requirements Document

## Introduction

This feature transforms the existing staff salary UI components into a fully functional salary management system for the staff panel. The system allows staff members to view their salary information, payroll history, benefits, and tax documents with real-time data that syncs with the admin panel. The UI components are already built but currently display hardcoded data - this implementation will connect them to the existing payroll database and API infrastructure while ensuring data consistency between staff and admin views.

## Requirements

### Requirement 1

**User Story:** As a staff member, I want to view my current salary information and employment details, so that I can understand my compensation structure and track my earnings.

#### Acceptance Criteria

1. WHEN a staff member views the salary overview THEN the system SHALL display their current base salary from employment details
2. WHEN displaying salary information THEN the system SHALL show salary type (hourly/monthly/annual) and currency
3. WHEN showing year-to-date earnings THEN the system SHALL calculate total earnings from all approved payroll records
4. WHEN displaying bonuses and incentives THEN the system SHALL sum all bonus payments from payroll records
5. WHEN showing deductions THEN the system SHALL display total deductions from the current month's payroll
6. WHEN salary data is updated in admin panel THEN the system SHALL reflect changes in real-time on staff panel

### Requirement 2

**User Story:** As a staff member, I want to view my detailed payroll history, so that I can track my payment records and download payslips for personal records.

#### Acceptance Criteria

1. WHEN a staff member views payroll history THEN the system SHALL display all payroll records ordered by pay period (newest first)
2. WHEN displaying payroll records THEN the system SHALL show pay period, gross pay, deductions, net pay, and payment status
3. WHEN a staff member clicks download payslip THEN the system SHALL generate and download a PDF payslip for that period
4. WHEN filtering payroll history THEN the system SHALL allow filtering by time period (current month, last month, quarter, year)
5. WHEN payroll status changes in admin panel THEN the system SHALL update the status in staff panel immediately
6. WHEN no payroll records exist THEN the system SHALL display appropriate empty state message

### Requirement 3

**User Story:** As a staff member, I want to view my employment benefits and deduction breakdown, so that I can understand what benefits I receive and what deductions are applied to my salary.

#### Acceptance Criteria

1. WHEN a staff member views benefits section THEN the system SHALL display benefit tags/labels configured during staff invitation
2. WHEN showing employment benefits THEN the system SHALL display leave policies, holidays, and other benefits set by admin
3. WHEN showing deduction breakdown THEN the system SHALL list all deduction policies applied to their payroll with detailed explanations
4. WHEN displaying deduction amounts THEN the system SHALL show both fixed amounts and percentage-based calculations with calculation basis
5. WHEN benefits or deductions are updated THEN the system SHALL reflect changes in the next payroll calculation
6. WHEN no benefits are configured THEN the system SHALL display appropriate message indicating no benefits are currently active

### Requirement 4

**User Story:** As a staff member, I want to download my payslips, so that I can maintain proper financial records.

#### Acceptance Criteria

1. WHEN a staff member requests a payslip download THEN the system SHALL generate a PDF with complete payroll details
2. WHEN generating payslips THEN the system SHALL include staff details, pay period, earnings breakdown, deductions, and net pay
3. WHEN accessing payslips THEN the system SHALL ensure only the staff member can access their own documents
4. WHEN payslips are generated THEN the system SHALL maintain audit trail of document access

### Requirement 5

**User Story:** As a staff member, I want my salary data to sync with the admin panel, so that there is consistency between what I see and what administrators manage.

#### Acceptance Criteria

1. WHEN admin updates employment details THEN the system SHALL reflect changes in staff salary overview immediately
2. WHEN new payroll is calculated in admin panel THEN the system SHALL update staff payroll history in real-time
3. WHEN payroll status changes THEN the system SHALL sync status updates between admin and staff views
4. WHEN manual adjustments are made THEN the system SHALL show updated amounts in staff panel
5. WHEN data sync fails THEN the system SHALL show appropriate error messages and retry mechanisms

### Requirement 6

**User Story:** As a staff member, I want to view salary statistics and trends, so that I can track my earnings growth and performance over time.

#### Acceptance Criteria

1. WHEN displaying salary statistics THEN the system SHALL show percentage changes compared to previous periods
2. WHEN calculating trends THEN the system SHALL compare current month with previous month and year-over-year
3. WHEN showing earnings growth THEN the system SHALL display visual indicators for positive/negative changes
4. WHEN viewing performance metrics THEN the system SHALL show attendance impact on earnings
5. WHEN statistics are calculated THEN the system SHALL use actual payroll data rather than estimates

### Requirement 7

**User Story:** As a staff member, I want to receive notifications about salary-related updates, so that I stay informed about payroll processing and payment status.

#### Acceptance Criteria

1. WHEN payroll is calculated THEN the system SHALL notify staff that their payroll is ready for review
2. WHEN payroll is approved THEN the system SHALL notify staff about payment processing
3. WHEN salary adjustments are made THEN the system SHALL notify staff about changes with details
4. WHEN payroll disputes occur THEN the system SHALL provide notification and resolution status
5. WHEN notifications are sent THEN the system SHALL ensure delivery and provide read receipts

### Requirement 8

**User Story:** As a developer, I want the salary system to follow existing architecture patterns, so that it maintains consistency with the codebase and integrates seamlessly with existing systems.

#### Acceptance Criteria

1. WHEN implementing API endpoints THEN the system SHALL use existing tRPC routers with proper input validation
2. WHEN handling data access THEN the system SHALL use existing payroll services and maintain security boundaries
3. WHEN implementing components THEN the system SHALL follow existing component patterns with error boundaries
4. WHEN managing state THEN the system SHALL use existing state management patterns and cache invalidation
5. WHEN integrating with admin panel THEN the system SHALL use existing real-time sync mechanisms and data consistency patterns