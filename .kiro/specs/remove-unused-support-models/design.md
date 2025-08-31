# Design Document

## Overview

This design outlines the systematic removal of unused support system models from the Prisma schema. The old complex support system has been replaced by a simplified version, and the legacy models need to be cleaned up to maintain schema integrity and reduce complexity.

## Architecture

The cleanup involves removing database models and their relationships while preserving the new simplified support system. The approach will be:

1. **Model Identification**: Identify all unused models and their dependencies
2. **Relationship Cleanup**: Remove foreign key relationships from the User model
3. **Model Removal**: Remove the unused models and enums
4. **Code Cleanup**: Update any remaining type imports
5. **Migration Generation**: Create database migration to reflect changes

## Components and Interfaces

### Models to Remove

**Primary Models:**
- `Ticket` - Old complex ticket model
- `Message` - Old message model with advanced features
- `TicketNote` - Internal admin notes
- `TicketParticipant` - Ticket participation tracking
- `MessageAttachment` - File attachments for messages
- `MessageReaction` - Emoji reactions on messages
- `UserPresence` - Real-time presence tracking

**Enums to Remove:**
- `TicketStatus` - Old ticket status enum (replaced by `SimpleSupportStatus`)
- `TicketPriority` - Old priority enum (replaced by `SimpleSupportPriority`)
- `ParticipantRole` - Participant roles in conversations
- `MessageType` - Old message type enum (replaced by `SimpleSupportMessageType`)

### Models to Preserve

**Keep Intact:**
- `SupportTicket` - New simplified ticket model
- `SupportMessage` - New simplified message model
- `SimpleSupportStatus` - New status enum
- `SimpleSupportPriority` - New priority enum
- `SimpleSupportMessageType` - New message type enum

### User Model Cleanup

**Relations to Remove from User model:**
```prisma
// Remove these relations:
createdTickets    Ticket[] @relation("TicketCreator")
assignedTickets   Ticket[] @relation("TicketAssignee")
assignedByTickets Ticket[] @relation("TicketAssigner")
deletedTickets    Ticket[] @relation("TicketDeleter")
createdMessages    Message[]
ticketNotes        TicketNote[]
ticketParticipants TicketParticipant[]
messageReactions   MessageReaction[]
presence           UserPresence?
```

**Relations to Keep:**
```prisma
// Keep these new relations:
supportTicketsCreated SupportTicket[] @relation("SupportTicketCreator")
supportMessagesSent   SupportMessage[] @relation("SupportMessageSender")
```

## Data Models

### Current Schema Structure
```
User
├── Old Support System (TO REMOVE)
│   ├── createdTickets -> Ticket[]
│   ├── assignedTickets -> Ticket[]
│   ├── createdMessages -> Message[]
│   ├── ticketNotes -> TicketNote[]
│   ├── ticketParticipants -> TicketParticipant[]
│   ├── messageReactions -> MessageReaction[]
│   └── presence -> UserPresence
└── New Support System (TO KEEP)
    ├── supportTicketsCreated -> SupportTicket[]
    └── supportMessagesSent -> SupportMessage[]
```

### Target Schema Structure
```
User
└── New Support System (PRESERVED)
    ├── supportTicketsCreated -> SupportTicket[]
    └── supportMessagesSent -> SupportMessage[]

Gym
└── supportTickets -> SupportTicket[] (PRESERVED)
```

## Error Handling

### Migration Safety
- **Backup Consideration**: Ensure database backup before applying migration
- **Data Preservation**: Verify that no production data exists in old tables before removal
- **Rollback Plan**: Keep migration reversible in case of issues

### Code Compilation
- **Type Checking**: Ensure all TypeScript imports are updated
- **Build Verification**: Verify application builds successfully after changes
- **Runtime Testing**: Test support system functionality after cleanup

## Testing Strategy

### Pre-Cleanup Verification
1. **Usage Analysis**: Confirm no active code references old models
2. **Data Check**: Verify old tables are empty or contain only test data
3. **Functionality Test**: Ensure new support system works correctly

### Post-Cleanup Verification
1. **Schema Validation**: Verify Prisma schema is valid
2. **Migration Test**: Test migration generation and application
3. **Build Test**: Ensure application compiles without errors
4. **Functionality Test**: Verify support system continues to work
5. **Type Safety**: Ensure no TypeScript errors related to removed types

### Test Cases
- Support ticket creation and retrieval
- Support message sending and receiving
- Status updates on support tickets
- User role-based access to support features
- Database migration execution
- Application startup after schema changes