# Implementation Plan

- [-] 1. Verify current codebase usage and prepare for cleanup



  - Perform final verification that old support models are not referenced in active code
  - Check that all current support functionality uses the new simplified models
  - Document any remaining references that need to be updated
  - _Requirements: 2.1, 2.2_

- [ ] 2. Remove unused relations from User model
  - Remove old support system relations from the User model in prisma/schema.prisma
  - Keep the new simplified support system relations intact
  - Ensure proper formatting and comments are maintained
  - _Requirements: 1.3, 3.1_

- [ ] 3. Remove unused support system models
  - Remove the Ticket model and all its fields and relations
  - Remove the Message model and all its fields and relations
  - Remove the TicketNote model
  - Remove the TicketParticipant model
  - Remove the MessageAttachment model
  - Remove the MessageReaction model
  - Remove the UserPresence model
  - _Requirements: 1.1, 3.2_

- [ ] 4. Remove unused enum types
  - Remove the TicketStatus enum (replaced by SimpleSupportStatus)
  - Remove the TicketPriority enum (replaced by SimpleSupportPriority)
  - Remove the ParticipantRole enum
  - Remove the MessageType enum (replaced by SimpleSupportMessageType)
  - Verify that SimpleSupportStatus, SimpleSupportPriority, and SimpleSupportMessageType enums remain intact
  - _Requirements: 1.2, 3.2_

- [ ] 5. Update TypeScript type imports
  - Remove unused enum imports from src/types/types.ts
  - Update any remaining references to old enum types
  - Ensure all imports reference the correct new simplified support types
  - _Requirements: 2.2, 2.3_

- [ ] 6. Validate schema and generate migration
  - Run Prisma format to ensure schema syntax is correct
  - Generate Prisma migration for the schema changes
  - Review the generated migration to ensure it only removes unused tables/columns
  - Test migration generation without applying it
  - _Requirements: 1.4, 2.3_

- [ ] 7. Test application compilation and functionality
  - Build the application to ensure no TypeScript compilation errors
  - Run the development server to verify application starts correctly
  - Test support ticket creation and messaging functionality
  - Verify that all support system features work as expected
  - _Requirements: 2.3, 2.4, 3.3, 3.4_