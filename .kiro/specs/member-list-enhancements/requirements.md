# Requirements Document

## Introduction

This specification outlines enhancements to the existing members management page in the admin dashboard. The goal is to provide better financial visibility and member management capabilities by adding outstanding amount tracking, invite status management, payment history visibility, and enhanced filtering options. These improvements will help gym administrators manage member finances more efficiently and track member onboarding status.

## Requirements

### Requirement 1: Outstanding Amount Display and Management

**User Story:** As a gym administrator, I want to see outstanding amounts for each member in both table and card views, so that I can quickly identify members with pending payments and take appropriate action.

#### Acceptance Criteria

1. WHEN viewing the members table THEN the system SHALL display an "Outstanding Amount" column showing the unpaid balance for each member
2. WHEN viewing member cards THEN the system SHALL display the outstanding amount prominently in the financial section
3. WHEN a member has no outstanding amount THEN the system SHALL display "₹0" or "Paid" status
4. WHEN a member has an outstanding amount THEN the system SHALL display the amount in red color with appropriate warning indicators
5. IF a member has an outstanding amount greater than ₹0 THEN the system SHALL show visual indicators (icons, colors) to highlight the urgency
6. WHEN calculating outstanding amounts THEN the system SHALL consider the plan price minus payments made

### Requirement 2: Enhanced Statistics with Invite Tracking

**User Story:** As a gym administrator, I want to see invite-related statistics in the dashboard stats cards, so that I can track member acquisition and invitation effectiveness.

#### Acceptance Criteria

1. WHEN viewing the stats section THEN the system SHALL display a new "Invited Members" stat card showing the count of members with pending invitations
2. WHEN viewing the stats section THEN the system SHALL display total outstanding amount across all members as a new stat card
3. WHEN viewing stats cards THEN the system SHALL show invite conversion rates and pending invite counts
4. WHEN filtering is applied THEN the stats cards SHALL update to reflect filtered data
5. IF there are no invited members THEN the system SHALL display "0" in the invited members stat card

### Requirement 3: Invite Status Display and Management

**User Story:** As a gym administrator, I want to see the invitation status of each member in both table and card views, so that I can track which members have accepted invitations and follow up on pending ones.

#### Acceptance Criteria

1. WHEN viewing the members table THEN the system SHALL display an "Invite Status" column showing the current invitation state
2. WHEN viewing member cards THEN the system SHALL display invite status with appropriate badges or indicators
3. WHEN a member has accepted an invitation THEN the system SHALL display "Accepted" status with green indicator
4. WHEN a member has a pending invitation THEN the system SHALL display "Pending" status with yellow indicator
5. WHEN a member was added directly (no invitation) THEN the system SHALL display "Direct" status with blue indicator
6. IF an invitation has expired THEN the system SHALL display "Expired" status with red indicator

### Requirement 4: Enhanced Filtering Capabilities

**User Story:** As a gym administrator, I want to filter members by outstanding amount and invite status, so that I can focus on specific member segments that need attention.

#### Acceptance Criteria

1. WHEN using the filters THEN the system SHALL provide an "Outstanding Amount" filter with options: "Has Outstanding", "No Outstanding", "High Amount (>₹5000)"
2. WHEN using the filters THEN the system SHALL provide an "Invite Status" filter with options: "Pending", "Accepted", "Expired", "Direct"
3. WHEN applying outstanding amount filters THEN the system SHALL show only members matching the selected criteria
4. WHEN applying invite status filters THEN the system SHALL show only members with the selected invitation status
5. WHEN combining filters THEN the system SHALL apply all selected filters simultaneously
6. WHEN clearing filters THEN the system SHALL reset all filter states and show all members

### Requirement 5: Enhanced Payment and Plan Information Display

**User Story:** As a gym administrator, I want to see both the original plan amount and the amount actually paid by each member, so that I can understand pricing adjustments and payment history.

#### Acceptance Criteria

1. WHEN viewing member plan information THEN the system SHALL display the original plan price prominently
2. WHEN viewing member plan information THEN the system SHALL display the amount actually paid by the member
3. WHEN a member has paid less than the plan price THEN the system SHALL show both amounts with clear distinction
4. WHEN displaying payment information THEN the system SHALL calculate and show the outstanding amount as (Plan Price - Amount Paid)
5. IF the amount paid differs from plan price THEN the system SHALL provide visual indicators showing the difference

### Requirement 6: Discount Badge and Pricing Transparency

**User Story:** As a gym administrator, I want to see discount badges when members have received pricing discounts, so that I can track promotional pricing and special offers.

#### Acceptance Criteria

1. WHEN a member has received a discount THEN the system SHALL display a "Discounted" badge near the plan information
2. WHEN displaying discount information THEN the system SHALL show the discount amount (e.g., "₹996 off")
3. WHEN a member has a discount THEN the system SHALL clearly show: Original Price, Discount Amount, Final Price, Amount Paid
4. WHEN viewing discounted members THEN the system SHALL use distinct visual styling (badges, colors) to highlight the discount
5. IF no discount is applied THEN the system SHALL not display any discount-related badges or information
6. WHEN calculating outstanding amounts for discounted members THEN the system SHALL use the discounted price as the base amount

### Requirement 7: Data Integration and API Support

**User Story:** As a system, I need to retrieve and display accurate financial and invitation data from the backend, so that administrators see real-time information.

#### Acceptance Criteria

1. WHEN loading member data THEN the system SHALL fetch outstanding amounts, payment history, and invite status from the API
2. WHEN displaying financial information THEN the system SHALL ensure data accuracy and real-time updates
3. WHEN filtering by financial or invite criteria THEN the system SHALL perform efficient queries to retrieve relevant data
4. IF API data is unavailable THEN the system SHALL display appropriate loading states and error messages
5. WHEN member data changes THEN the system SHALL refresh the display to show updated information