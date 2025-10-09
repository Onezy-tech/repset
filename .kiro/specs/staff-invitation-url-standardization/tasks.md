# Implementation Plan

- [x] 1. Update staff invitation creation service to use ID-based URLs





  - Modify `createStaffInvite` service to generate URLs using invitation ID instead of token
  - Remove token generation logic from staff invitation creation
  - Update URL format from `/invitations/staff/accept/{token}` to `/invitations/accept/{id}`
  - _Requirements: 1.1, 1.2, 1.4_

- [x] 2. Update staff invitation acceptance service redirect logic





  - Modify `acceptStaffInvite` service to redirect to attendance page
  - Change redirect URL from staff dashboard to `/{gymId}/staff/attendance`
  - Ensure proper gym ID is included in redirect URL
  - _Requirements: 2.3, 3.3_

- [x] 3. Update frontend staff invitation URL generation






- [x] 3.1 Update InviteStaffModal component

  - Change URL generation from token-based to ID-based format
  - Update success message to show new URL format
  - Remove any token-related logic
  - _Requirements: 1.1, 1.3_

- [x] 3.2 Update StaffTable component


  - Modify invitation link copying to use new URL format
  - Update link generation logic to use invitation ID
  - _Requirements: 1.3_


- [x] 3.3 Update EnhancedStaffProfileDrawer component

  - Change invitation link generation to use ID-based format
  - Remove token-based URL construction
  - _Requirements: 1.3_

- [x] 4. Remove old staff invitation route and API endpoints






- [x] 4.1 Delete staff invitation acceptance route

  - Remove `/invitations/staff/accept/[token]` directory and page
  - Clean up unused route files
  - _Requirements: 4.1, 4.3_


- [x] 4.2 Remove staff-specific API endpoints

  - Remove `validateInvitationToken` and `acceptInvitation` from staffInvites router
  - Clean up unused imports in staff invitation router
  - Update API router exports if needed
  - _Requirements: 4.2, 4.4_

- [x] 5. Update database schema and create migration





- [x] 5.1 Create database migration to remove token field


  - Generate Prisma migration to remove `token` field from `StaffInvite` model
  - Update Prisma schema to remove token field and unique constraint
  - _Requirements: 4.3_

- [ ]* 5.2 Write migration validation tests
  - Create tests to verify migration runs successfully
  - Test that existing staff invitations still work after migration
  - _Requirements: 4.3_

- [x] 6. Verify unified invitation system handles staff invitations





- [x] 6.1 Test staff invitation details retrieval


  - Verify `getInvitationDetails` service properly handles staff invitations
  - Ensure all required fields are returned for staff invitation UI
  - Test that invitation type is correctly identified as "staff"
  - _Requirements: 2.1, 2.2, 3.2_


- [x] 6.2 Test staff invitation acceptance flow

  - Verify `acceptInvitation` service properly routes staff invitations
  - Test that staff members are redirected to attendance page
  - Ensure proper error handling for staff-specific scenarios
  - _Requirements: 2.3, 3.1, 3.4_

- [ ]* 6.3 Write integration tests for unified system
  - Create tests for complete staff invitation flow using new URL format
  - Test error scenarios (expired, already accepted, invalid ID)
  - Test role-based redirect logic
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 7. Clean up unused code and imports





  - Remove unused token-related functions and imports
  - Clean up any remaining references to old staff invitation flow
  - Update type definitions if needed
  - _Requirements: 4.3_