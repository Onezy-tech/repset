# Requirements Document

## Introduction

This feature provides a comprehensive admin-only staff management system for gym administrators. The system allows admins to view, manage, and oversee all staff activities including attendance tracking, leave management, and staff profile administration. This is strictly an administrative interface with no staff-side functionality - staff members cannot edit their own profiles or request leave through this interface.

## Requirements

### Requirement 1

**User Story:** As a gym administrator, I want to view a comprehensive list of all staff members with their current status and key information, so that I can quickly assess my team's composition and activity.

#### Acceptance Criteria

1. WHEN an admin accesses the staff management page THEN the system SHALL display a populated list of all staff members
2. WHEN displaying staff data THEN the system SHALL show staff member name, role, status, department, contract type, attendance today, and last seen information
3. WHEN no staff data is available THEN the system SHALL display an appropriate message indicating no staff found
4. WHEN staff data loads THEN the system SHALL populate all filter dropdowns with actual data from the database
5. IF a staff member is currently present THEN the system SHALL show their real-time attendance status
6. WHEN displaying staff statistics THEN the system SHALL show accurate counts for total staff, active staff, pending invites, inactive staff, and admins

### Requirement 2

**User Story:** As a gym administrator, I want to access detailed staff profiles through an admin interface, so that I can manage staff information and monitor their activities without giving them self-editing capabilities.

#### Acceptance Criteria

1. WHEN an admin clicks on a staff member THEN the system SHALL open an admin-only staff profile view
2. WHEN the staff profile opens THEN the system SHALL NOT display "Edit Profile" or "Raise Leave Request" buttons (staff-side features)
3. WHEN viewing a staff profile THEN the system SHALL display tabs for Overview, Employment Details, Attendance, and Leave Management (NO payroll management tab)
4. WHEN managing staff operations THEN the system SHALL handle all administrative functions within the profile viewer interface
5. WHEN in the Overview tab THEN the system SHALL show employee basic information, start date, department, and current status
6. WHEN in Employment Details tab THEN the system SHALL show contract information, role details, and employment history
7. IF the admin needs to edit staff information THEN the system SHALL provide admin-specific edit controls within the profile viewer
8. WHEN performing any staff management operation THEN the system SHALL NOT include payroll management functionality

### Requirement 3

**User Story:** As a gym administrator, I want to monitor staff attendance through detailed tracking and analytics, so that I can ensure proper staffing levels and identify attendance patterns.

#### Acceptance Criteria

1. WHEN viewing the Attendance tab THEN the system SHALL display attendance overview with period selection
2. WHEN selecting a date range THEN the system SHALL calculate and display attendance rate, total hours, days present, and overtime hours
3. WHEN viewing detailed statistics THEN the system SHALL show total working days, days present, days absent, days on leave, regular hours, overtime hours, late arrivals, and early departures
4. WHEN accessing attendance records THEN the system SHALL display a filterable table with date, status, check-in, check-out, total hours, and notes
5. WHEN no attendance records exist THEN the system SHALL display "No attendance records found"
6. WHEN filtering attendance records THEN the system SHALL allow filtering by status and leave type

### Requirement 4

**User Story:** As a gym administrator, I want to manage staff leave requests and view leave history, so that I can approve/deny requests and maintain proper staffing coverage.

#### Acceptance Criteria

1. WHEN viewing the Leave Management tab THEN the system SHALL display all leave requests submitted by the staff member
2. WHEN a leave request is pending THEN the system SHALL provide approve/deny action buttons for the admin
3. WHEN viewing leave requests THEN the system SHALL show request date, leave type, start date, end date, duration, status, and reason
4. WHEN filtering leave requests THEN the system SHALL allow filtering by status (pending, approved, denied) and leave type
5. WHEN no leave requests exist THEN the system SHALL display "No leave requests found"
6. WHEN processing a leave request THEN the system SHALL update the request status and notify relevant parties

### Requirement 5

**User Story:** As a gym administrator, I want to filter and search staff members efficiently, so that I can quickly find specific staff or groups of staff based on various criteria.

#### Acceptance Criteria

1. WHEN using the search functionality THEN the system SHALL allow searching by staff name, email, or role
2. WHEN applying filters THEN the system SHALL allow filtering by role, status, location, department, contract type, attendance today, and certifications
3. WHEN using quick filters THEN the system SHALL provide buttons for Active Staff, Pending Invites, Present Today, Absent Today, Full Time, Part Time, Personal Trainers, Front Desk, Gym Managers, and Nutritionists
4. WHEN filters are applied THEN the system SHALL update the staff list in real-time
5. WHEN clearing filters THEN the system SHALL reset to show all staff members

### Requirement 6

**User Story:** As a gym administrator, I want to manage staff invitations and onboarding, so that I can control who joins my team and track the invitation process.

#### Acceptance Criteria

1. WHEN clicking "Invite Staff" THEN the system SHALL open a staff invitation modal
2. WHEN sending invitations THEN the system SHALL track invitation status (pending, accepted, expired)
3. WHEN viewing pending invites THEN the system SHALL show invite details and allow resending or canceling invites
4. WHEN an invite is accepted THEN the system SHALL automatically update the staff member status to active
5. WHEN importing staff via CSV THEN the system SHALL validate data and provide feedback on import results

### Requirement 7

**User Story:** As a gym administrator, I want real-time status updates for staff activities, so that I can monitor current staffing levels and respond to immediate needs.

#### Acceptance Criteria

1. WHEN staff check in/out THEN the system SHALL update their status in real-time
2. WHEN viewing the dashboard THEN the system SHALL show current staff present, absent, and on break
3. WHEN a staff member's status changes THEN the system SHALL reflect the change immediately in all relevant views
4. WHEN viewing attendance today THEN the system SHALL show live status updates
5. IF a staff member is overdue for check-out THEN the system SHALL highlight this in the interface