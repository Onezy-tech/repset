# Requirements Document

## Introduction

This feature involves cleaning up the Prisma database schema by removing unused support system models that have been replaced by a simplified support system. The old complex support system models (`Ticket`, `Message`, `TicketNote`, `TicketParticipant`, `MessageAttachment`, `MessageReaction`, `UserPresence`) are no longer used in the codebase and should be removed to maintain a clean schema.

## Requirements

### Requirement 1

**User Story:** As a developer, I want to remove unused database models from the Prisma schema, so that the database schema remains clean and maintainable.

#### Acceptance Criteria

1. WHEN the old support system models are removed THEN the Prisma schema SHALL only contain the simplified support system models
2. WHEN the old models are removed THEN all related enum types SHALL also be removed if they are not used elsewhere
3. WHEN the cleanup is complete THEN the User model SHALL have its unused relations to old support models removed
4. WHEN the schema is updated THEN the database migration SHALL be generated successfully

### Requirement 2

**User Story:** As a developer, I want to ensure no code references the removed models, so that the application continues to function correctly after cleanup.

#### Acceptance Criteria

1. WHEN old models are removed THEN the codebase SHALL not contain any references to the removed model types
2. WHEN old enums are removed THEN any TypeScript type imports SHALL be updated to remove unused enum imports
3. WHEN the cleanup is complete THEN the application SHALL compile without errors
4. WHEN the cleanup is complete THEN existing functionality SHALL remain unaffected

### Requirement 3

**User Story:** As a developer, I want to preserve the new simplified support system, so that current support functionality continues to work.

#### Acceptance Criteria

1. WHEN old models are removed THEN the new simplified support models (`SupportTicket`, `SupportMessage`) SHALL remain intact
2. WHEN old models are removed THEN the new simplified support enums SHALL remain intact
3. WHEN the cleanup is complete THEN existing support tickets and messages SHALL remain accessible
4. WHEN the cleanup is complete THEN all support system functionality SHALL continue to work as expected