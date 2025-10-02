# Implementation Plan

- [x] 1. Update backend API to include financial and invite data





  - Modify the getMembers service to include outstanding amounts, payment history, and invite status
  - Update the getMemberStats service to include new statistics for outstanding amounts and invites
  - Add new filter parameters for outstanding amounts and invite status

  - _Requirements: 1.1, 1.6, 2.1, 2.2, 3.1, 3.2, 4.1, 4.2, 7.1, 7.2_

- [x] 1.1 Update getMembers service with financial calculations

  - Modify `src/server/services/gym/member/getMembers.ts` to calculate outstanding amounts from subscription and payment data
  - Add logic to determine discount information from payment records
  - Include total paid amounts and original plan prices in member data
  - Add database queries to fetch payment history and discount details
  - _Requirements: 1.1, 1.6, 5.1, 5.2, 6.1, 6.2_


- [x] 1.2 Update getMembers service with invite status tracking

  - Modify `src/server/services/gym/member/getMembers.ts` to include invite status determination
  - Add queries to fetch MemberInvite data and calculate invite status based on creation and acceptance dates
  - Include invite dates and acceptance dates in member data
  - Handle cases where members were added directly without invitations
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 1.3 Add new filter parameters to getMembers API


  - Update `src/server/api/routers/gym/member/gymMembers.ts` to accept outstanding amount and invite status filters
  - Modify the getMembersInput schema to include new filter parameters
  - Implement server-side filtering logic for outstanding amounts and invite status
  - Add validation for new filter parameters
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 1.4 Update getMemberStats service with new statistics


  - Modify `src/server/api/routers/gym/member/gymMembers.ts` getMemberStats endpoint to calculate total outstanding amounts
  - Add statistics for invited members, pending invites, and accepted invites
  - Include discount-related statistics like members with discounts and average discount amounts
  - Ensure statistics update based on applied filters
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 2. Update member data interfaces and types





  - Extend the Member interface to include new financial and invite fields
  - Update TypeScript types across components to support new data structure
  - Ensure type safety for outstanding amounts, discount information, and invite status
  - _Requirements: 1.1, 3.1, 5.1, 6.1_

- [x] 2.1 Update Member interface in MembersDirectory component


  - Modify the Member interface in `src/components/admin/management/members/MembersDirectory.tsx` to include outstanding amount fields
  - Add invite status, discount information, and payment history fields to the interface
  - Update the data transformation logic to map API response to the updated interface
  - Ensure backward compatibility with existing member data
  - _Requirements: 1.1, 3.1, 5.1, 6.1_


- [x] 2.2 Update member data transformation in MembersDirectory

  - Modify the `allMembers` useMemo hook in `src/components/admin/management/members/MembersDirectory.tsx` to include new financial calculations
  - Add logic to calculate outstanding amounts from API data
  - Include invite status determination and discount information extraction
  - Handle edge cases where financial or invite data might be missing
  - _Requirements: 1.1, 1.6, 3.1, 5.1, 6.1_

- [x] 3. Add outstanding amount column to member table





  - Update MemberTableRow component to display outstanding amounts with appropriate visual indicators
  - Add color coding for different outstanding amount ranges
  - Include tooltips and formatting for currency display
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 3.1 Add outstanding amount column to MemberTableRow


  - Modify `src/components/admin/management/members/MemberTableRow.tsx` to add a new table header and cell for outstanding amounts
  - Implement color-coded display: red for amounts > ₹0, green for ₹0 or "Paid" status
  - Add currency formatting and visual indicators (icons, warning signs) for outstanding amounts
  - Include hover tooltips showing payment history or next due date
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_


- [x] 3.2 Update table header in MembersDirectory for outstanding amount

  - Modify the table header section in `src/components/admin/management/members/MembersDirectory.tsx` to include "Outstanding Amount" column
  - Add sorting capability for outstanding amounts
  - Ensure proper column alignment and responsive design
  - _Requirements: 1.1_

- [x] 4. Add invite status column to member table




  - Update MemberTableRow component to display invite status with status badges
  - Implement different badge styles for pending, accepted, expired, and direct statuses
  - Add appropriate icons and colors for each invite status
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 4.1 Add invite status column to MemberTableRow


  - Modify `src/components/admin/management/members/MemberTableRow.tsx` to add invite status column with badge display
  - Implement status badges: green for "Accepted", yellow for "Pending", red for "Expired", blue for "Direct"
  - Add appropriate icons for each status and ensure consistent styling with existing status badges
  - Include hover tooltips showing invite dates and additional context
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_


- [x] 4.2 Update table header in MembersDirectory for invite status

  - Modify the table header section in `src/components/admin/management/members/MembersDirectory.tsx` to include "Invite Status" column
  - Add sorting capability for invite status
  - Ensure proper column width and responsive behavior
  - _Requirements: 3.1_

- [x] 5. Update member cards with financial information





  - Enhance MemberCard component to display outstanding amounts prominently
  - Add discount badges and payment status indicators
  - Update the financial section to show original price vs. paid amount
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 5.1, 5.2, 6.1, 6.2_

- [x] 5.1 Add financial section to MemberCard


  - Modify `src/components/admin/management/members/MemberCard.tsx` to add outstanding amount display in the existing plan info section
  - Show outstanding amounts with red highlighting when > ₹0, green when ₹0
  - Display original plan price, amount paid, and outstanding balance clearly
  - Add visual indicators and proper currency formatting
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 5.1, 5.2_


- [x] 5.2 Add discount badges to MemberCard

  - Modify `src/components/admin/management/members/MemberCard.tsx` to display discount badges when applicable
  - Show discount amount (e.g., "₹996 off") with distinct styling
  - Display original price, discount amount, and final price clearly
  - Use consistent badge styling with existing member tags
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_


- [x] 5.3 Add invite status badges to MemberCard

  - Modify `src/components/admin/management/members/MemberCard.tsx` to display invite status badges
  - Position invite status badge near the existing status badge in the top-right corner
  - Use consistent styling with table row invite status badges
  - Include appropriate colors and icons for each invite status
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 6. Add new statistics cards for outstanding amounts and invites





  - Update the stats section in the main members page to include new stat cards
  - Add "Total Outstanding" and "Invited Members" cards with appropriate icons and styling
  - Ensure stats update when filters are applied
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 6.1 Add Outstanding Amount stat card to members page


  - Modify `src/app/[gymId]/admin/management/members/page.tsx` to add a new stat card showing total outstanding amount
  - Use red/orange color scheme with money/warning icon
  - Display total outstanding amount across all members with proper currency formatting
  - Include secondary information like number of members with outstanding amounts
  - _Requirements: 2.1, 2.2, 2.4_

- [x] 6.2 Add Invited Members stat card to members page

  - Modify `src/app/[gymId]/admin/management/members/page.tsx` to add a new stat card for invited members
  - Use blue color scheme with invitation/user-add icon
  - Display total number of invited members with breakdown of pending vs accepted
  - Include secondary information about recent invitations or conversion rates
  - _Requirements: 2.1, 2.2, 2.3, 2.5_

- [x] 7. Add new filter options for outstanding amounts and invite status





  - Update MembersFilters component to include new filter controls
  - Add dropdown filters for outstanding amount ranges and invite status
  - Integrate new filters with existing filter logic and state management
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_


- [x] 7.1 Add outstanding amount filters to MembersFilters

  - Modify `src/components/admin/management/members/MembersFilters.tsx` to add outstanding amount filter dropdown
  - Include options: "All Members", "Has Outstanding", "No Outstanding", "High Amount (>₹5000)"
  - Add the filter to the advanced filters section with proper styling
  - Integrate with existing filter state management and update logic
  - _Requirements: 4.1, 4.3, 4.5, 4.6_


- [x] 7.2 Add invite status filters to MembersFilters

  - Modify `src/components/admin/management/members/MembersFilters.tsx` to add invite status filter dropdown
  - Include options: "All Statuses", "Pending", "Accepted", "Expired", "Direct"
  - Add the filter to the advanced filters section alongside other filters
  - Ensure proper integration with filter state and clearing functionality
  - _Requirements: 4.2, 4.4, 4.5, 4.6_

- [x] 8. Update client-side filtering logic




  - Modify the filtering logic in MembersDirectory to handle new filter criteria
  - Ensure outstanding amount and invite status filters work correctly with existing filters
  - Test filter combinations and edge cases
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 8.1 Update filteredMembers logic in MembersDirectory


  - Modify the `filteredMembers` useMemo hook in `src/components/admin/management/members/MembersDirectory.tsx` to include outstanding amount filtering
  - Add logic to filter members based on outstanding amount ranges and invite status
  - Ensure new filters work in combination with existing filters (status, plan, date range, etc.)
  - Handle edge cases where financial or invite data might be undefined
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 9. Add proper error handling and loading states




  - Implement error handling for cases where financial or invite data is unavailable
  - Add loading states for enhanced data fetching
  - Ensure graceful degradation when new features fail
  - _Requirements: 7.4, 7.5_

- [x] 9.1 Add error handling for financial data



  - Update components to handle cases where outstanding amount or payment data is missing
  - Add fallback displays and error boundaries for financial calculations
  - Implement proper loading states while fetching enhanced member data
  - Ensure existing functionality continues to work if new features fail
  - _Requirements: 7.4, 7.5_

- [x] 10. Update filter state management and persistence




  - Extend the filters state to include new filter types
  - Ensure new filters are properly cleared when "Clear Filters" is clicked
  - Update active filter count to include new filter types
  - _Requirements: 4.5, 4.6_


- [x] 10.1 Update filters state interface and management

  - Modify the `filters` state interface in `src/app/[gymId]/admin/management/members/page.tsx` to include outstanding amount and invite status filters
  - Update the `handleClearFilters` function to reset new filter types
  - Ensure the active filters count includes new filter types in the MembersFilters component
  - Test that all filter combinations work correctly and can be cleared properly
  - _Requirements: 4.5, 4.6_