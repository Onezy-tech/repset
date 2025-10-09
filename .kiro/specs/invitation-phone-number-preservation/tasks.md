# Implementation Plan

- [x] 1. Fix staff invitation phone number preservation





  - Add phone number preservation logic to both traditional and pre-populated staff invitation flows
  - Ensure phone numbers from staff invitations are transferred to user records during acceptance
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 3.1_

- [x] 1.1 Add phone preservation to staff traditional invitation flow


  - Modify `acceptStaffInvite.ts` to include phone number update in traditional invite flow
  - Add phone number preservation logic similar to existing member invitation pattern
  - _Requirements: 1.1, 1.2, 2.1, 3.1_

- [x] 1.2 Add phone preservation to staff pre-populated invitation flow


  - Modify `acceptStaffInvite.ts` to include phone number update in pre-populated invite flow
  - Ensure phone numbers are preserved when updating Clerk ID for pre-populated staff invites
  - _Requirements: 1.1, 1.4, 2.1, 2.3, 3.1_

- [x] 2. Fix member invitation phone number preservation for pre-populated flow




  - Add missing phone number preservation logic to pre-populated member invitation flow
  - Ensure consistency between traditional and pre-populated member invitation flows
  - _Requirements: 1.1, 1.4, 2.1, 2.3, 3.1_

- [x] 2.1 Add phone preservation to member pre-populated invitation flow


  - Modify `acceptMemberInvite.ts` to include phone number update in pre-populated invite flow
  - Ensure phone numbers are preserved when updating Clerk ID for pre-populated member invites
  - _Requirements: 1.1, 1.4, 2.1, 2.3, 3.1_

- [ ] 3. Verify and test phone number preservation across all flows
  - Test phone number preservation in all invitation types and flows
  - Ensure no regression in existing functionality
  - Validate that phone numbers appear correctly in user profiles after invitation acceptance
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3_

- [ ] 3.1 Test staff invitation phone preservation
  - Test traditional staff invitation flow with phone number preservation
  - Test pre-populated staff invitation flow with phone number preservation
  - Verify phone numbers appear in staff user profiles after acceptance
  - _Requirements: 1.1, 1.2, 1.3, 3.1, 3.2_

- [ ] 3.2 Test member invitation phone preservation
  - Test traditional member invitation flow (verify no regression)
  - Test pre-populated member invitation flow with new phone number preservation
  - Verify phone numbers appear in member user profiles after acceptance
  - _Requirements: 1.1, 1.4, 3.1, 3.2_

- [ ]* 3.3 Write unit tests for phone number preservation
  - Create unit tests for staff invitation phone preservation in both flows
  - Create unit tests for member invitation phone preservation in pre-populated flow
  - Test edge cases (null phone, empty phone, existing phone numbers)
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 4. Validate data integrity and error handling
  - Ensure phone number preservation works within existing database transactions
  - Verify error handling when phone number updates fail
  - Test invitation acceptance rollback scenarios
  - _Requirements: 4.3, 4.4_

- [ ] 4.1 Test transaction integrity for phone number updates
  - Verify phone number updates occur within existing database transactions
  - Test rollback scenarios when phone number updates fail
  - Ensure invitation status is not updated if phone number update fails
  - _Requirements: 4.3, 4.4_

- [ ] 4.2 Test edge cases and error scenarios
  - Test invitation acceptance with null/empty phone numbers
  - Test invitation acceptance when user already has phone number
  - Test phone number format preservation during acceptance
  - _Requirements: 4.3, 4.4_