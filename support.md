# Support Feature Documentation

## Overview

The Support Feature is a comprehensive ticket management and real-time chat system that provides role-based customer support across the RepSet platform. It implements chat isolation by role context, ensuring users can only access tickets from their specific role dashboard (member, staff, admin, superadmin).

## Architecture Overview

### Core Components
1. **Ticket Management System** - Create, manage, and track support tickets
2. **Real-time Chat Interface** - Live messaging between users and support team
3. **Role-based Access Control** - Isolated support contexts per user role
4. **File Upload System** - Attach files to support tickets
5. **Analytics & Reporting** - Track support metrics and performance
6. **Permission Management** - Fine-grained access control for different operations

### Key Features
- **Chat Isolation**: Users can only see tickets from their current role context
- **Real-time Messaging**: Live chat with automatic refresh and optimistic updates
- **File Attachments**: Support for images, PDFs, and text files (up to 4MB)
- **Message Reactions**: Emoji reactions to messages
- **Threaded Conversations**: Reply-to functionality for organized discussions
- **Internal Notes**: Admin-only notes visible to super admins
- **Participant Management**: Track who's involved in each ticket
- **Status Management**: Open, Pending, Resolved, Closed ticket states
- **Priority System**: Low, Medium, High, Urgent priority levels

## Database Schema

### Core Models

#### Ticket
```prisma
model Ticket {
  id                         String       @id @default(cuid())
  ticketNumber               String       @unique @db.VarChar(20)
  subject                    String       @db.VarChar(200)
  description                String
  status                     TicketStatus @default(OPEN)
  createdByUserId            String
  priority                   TicketPriority @default(MEDIUM)
  category                   String?      @db.VarChar(100)
  tags                       String[]
  lastMessageAt              DateTime?
  responseTime               Int?         // in minutes
  resolutionTime             Int?         // in minutes
  satisfactionScore          Int?         // 1-5 rating
  originatingRole            GymRole      @default(MEMBER)
  dashboardContext           String       @default("member")
  deletedAt                  DateTime?
  
  // Relations
  createdByUser              User         @relation("TicketCreator")
  messages                   Message[]
  internalNotes              TicketNote[]
  participants               TicketParticipant[]
}
```

#### Message
```prisma
model Message {
  id           String      @id @default(cuid())
  ticketId     String
  senderId     String
  content      String
  isDeleted    Boolean     @default(false)
  messageType  MessageType @default(TEXT)
  editedAt     DateTime?
  editedBy     String?
  replyToId    String?
  
  // Relations
  ticket       Ticket      @relation(fields: [ticketId], references: [id])
  sender       User        @relation(fields: [senderId], references: [id])
  attachments  MessageAttachment[]
  reactions    MessageReaction[]
  replyTo      Message?    @relation("MessageReplies")
  replies      Message[]   @relation("MessageReplies")
}
```

#### TicketParticipant
```prisma
model TicketParticipant {
  id         String          @id @default(cuid())
  ticketId   String
  userId     String
  role       ParticipantRole
  joinedAt   DateTime        @default(now())
  lastSeenAt DateTime?
  leftAt     DateTime?       // null = still active
  
  @@unique([ticketId, userId])
}
```

#### MessageAttachment
```prisma
model MessageAttachment {
  id        String   @id @default(cuid())
  messageId String
  fileName  String
  fileUrl   String
  fileSize  Int
  mimeType  String
  
  message   Message  @relation(fields: [messageId], references: [id])
}
```

### Enums
- **TicketStatus**: OPEN, PENDING, RESOLVED, CLOSED
- **TicketPriority**: LOW, MEDIUM, HIGH, URGENT
- **ParticipantRole**: MEMBER, STAFF, ADMIN, SUPPORT
- **MessageType**: TEXT, SYSTEM, INTERNAL, ATTACHMENT

## API Routes (tRPC)

### Support Router Structure
```
/api/trpc/support/
├── tickets/           # Ticket management
├── messages/          # Message operations
├── participants/      # Participant management
└── superAdmin/        # Super admin functions
```

### Ticket Routes (`/support/tickets`)

#### `create`
- **Access**: All authenticated users
- **Purpose**: Create new support tickets
- **Validation**: Subject, description required; role-based context isolation
- **Returns**: Created ticket with initial system message

#### `list`
- **Access**: Role-based filtering applied automatically
- **Purpose**: Get paginated list of tickets
- **Filters**: Status, priority, category, search, date range
- **Features**: Role isolation (users only see their own tickets from their role context)

#### `getById`
- **Access**: Ticket creator or super admin only
- **Purpose**: Get detailed ticket information
- **Includes**: Messages, participants, statistics

#### `update`
- **Access**: Ticket creator for basic fields, super admin for status changes
- **Purpose**: Update ticket properties
- **Fields**: Subject, description, priority, category, tags, satisfaction score

#### `delete`
- **Access**: Super admin only
- **Purpose**: Soft delete tickets
- **Effect**: Sets `deletedAt` timestamp

#### `getStats`
- **Access**: Role-based (own tickets) or super admin (all tickets)
- **Purpose**: Get ticket statistics
- **Returns**: Counts by status, average response/resolution times

### Message Routes (`/support/messages`)

#### `send`
- **Access**: Ticket participants
- **Purpose**: Send messages in ticket conversations
- **Features**: File attachments, message threading, automatic participant creation
- **Updates**: Ticket's `lastMessageAt` timestamp

#### `list`
- **Access**: Ticket participants
- **Purpose**: Get paginated message history
- **Features**: Cursor-based pagination, filtering by type/sender/date
- **Includes**: Attachments, reactions, reply threads

#### `edit`
- **Access**: Message sender (within 15 minutes) or super admin
- **Purpose**: Edit message content
- **Restrictions**: Only TEXT messages, time-limited for regular users

#### `delete`
- **Access**: Super admin only
- **Purpose**: Soft delete messages
- **Effect**: Sets `isDeleted: true`, content becomes "[Message deleted]"

#### `addReaction` / `removeReaction`
- **Access**: Ticket participants
- **Purpose**: Add/remove emoji reactions to messages

#### `markAsRead`
- **Access**: Ticket participants
- **Purpose**: Update participant's `lastSeenAt` timestamp

#### `getUnreadCount`
- **Access**: Ticket participants
- **Purpose**: Get count of unread messages since last seen

#### `search`
- **Access**: Ticket participants
- **Purpose**: Search messages within a ticket
- **Features**: Content search, filtering by type/sender/attachments

### Participant Routes (`/support/participants`)

#### `list`
- **Access**: Ticket participants
- **Purpose**: Get all participants in a ticket
- **Includes**: User info, online status, join/leave times

#### `add` / `remove`
- **Access**: Super admin only
- **Purpose**: Manually manage ticket participants

#### `updateLastSeen`
- **Access**: Own activity or super admin
- **Purpose**: Update user's last seen timestamp

### Super Admin Routes (`/support/superAdmin`)

#### `getDashboard`
- **Access**: Super admin only
- **Purpose**: Get comprehensive ticket dashboard with advanced filtering
- **Features**: Multi-role filtering, advanced search, priority sorting

#### `getAnalytics`
- **Access**: Super admin only
- **Purpose**: Get detailed analytics and reporting
- **Features**: Time-series data, distribution charts, performance metrics

#### `addInternalNote` / `getInternalNotes`
- **Access**: Super admin only
- **Purpose**: Manage internal notes visible only to super admins

#### `bulkUpdate`
- **Access**: Super admin only
- **Purpose**: Update multiple tickets at once
- **Operations**: Status changes, priority updates, bulk categorization

#### `getPerformanceMetrics`
- **Access**: Super admin only
- **Purpose**: Get support team performance metrics

#### `exportTickets`
- **Access**: Super admin only
- **Purpose**: Export ticket data for reporting (limit: 1000 tickets)

## User Roles & Permissions

### Role Hierarchy
1. **MEMBER** - Basic users with gym memberships
2. **STAFF** - Gym employees
3. **ADMIN** - Gym administrators
4. **SUPERADMIN** - Platform administrators

### Permission Matrix

| Operation | Member | Staff | Admin | SuperAdmin |
|-----------|--------|-------|-------|------------|
| Create tickets | ✅ Own context | ✅ Own context | ✅ Own context | ❌ |
| View tickets | ✅ Own only | ✅ Own only | ✅ Own only | ✅ All |
| Send messages | ✅ Own tickets | ✅ Own tickets | ✅ Own tickets | ✅ All tickets |
| Edit messages | ✅ Own (15min) | ✅ Own (15min) | ✅ Own (15min) | ✅ All |
| Delete messages | ❌ | ❌ | ❌ | ✅ |
| Update ticket status | ❌ | ❌ | ❌ | ✅ |
| Delete tickets | ❌ | ❌ | ❌ | ✅ |
| Add participants | ❌ | ❌ | ❌ | ✅ |
| View internal notes | ❌ | ❌ | ❌ | ✅ |
| Bulk operations | ❌ | ❌ | ❌ | ✅ |
| Analytics (global) | ❌ | ❌ | ❌ | ✅ |
| Analytics (own) | ✅ | ✅ | ✅ | ✅ |

### Chat Isolation Implementation

The system implements **chat isolation by role context**, meaning:

1. **Context Separation**: Each role has its own support context
   - Member tickets: `dashboardContext: "member"`, `originatingRole: "MEMBER"`
   - Staff tickets: `dashboardContext: "staff"`, `originatingRole: "STAFF"`
   - Admin tickets: `dashboardContext: "admin"`, `originatingRole: "ADMIN"`

2. **Access Control**: Users can only access tickets where:
   - They are the ticket creator, AND
   - Their current role matches the ticket's `originatingRole`, AND
   - They're accessing from the correct `dashboardContext`

3. **Super Admin Exception**: Super admins can access all tickets across all contexts

## Page Routing & Access Control

### Route Structure
```
# Gym-specific support routes
/[gymId]/member/support          # Member support dashboard
/[gymId]/member/support/new      # Create member ticket
/[gymId]/member/support/[id]     # View member ticket

/[gymId]/staff/support           # Staff support dashboard
/[gymId]/staff/support/new       # Create staff ticket
/[gymId]/staff/support/[id]      # View staff ticket

/[gymId]/admin/support           # Admin support dashboard
/[gymId]/admin/support/new       # Create admin ticket
/[gymId]/admin/support/[id]      # View admin ticket

# Platform-level super admin routes
/superadmin/support              # Super admin dashboard
/superadmin/support/[id]         # View any ticket
```

### Access Control Middleware

#### `supportRedirectMiddleware.ts`
- Redirects old support URLs (`/support`, `/help`) to sign-in
- Forces users to access support through their role-specific dashboard

#### Route Protection
Each support page implements:
1. **Authentication**: Clerk user authentication required
2. **Role Verification**: Check user has appropriate role for the dashboard
3. **Gym Access**: Verify user has access to the specific gym (for gym routes)

### Navigation Integration
- Support navigation items are dynamically added to dashboards based on user role
- Unread message badges show total unread count across all tickets
- Context-aware URLs ensure users stay within their role's support area

## Frontend Components

### Core Components

#### `UnifiedChatInterface.tsx`
- **Purpose**: Unified real-time chat interface for ticket conversations across all user roles
- **Features**: 
  - Real-time messaging with WebSocket/SSE
  - Optimistic updates for better UX
  - Role-based message styling and alignment
  - File upload and attachment display
  - Connection status indicators
  - Typing indicators
  - Message status tracking (sending, sent, failed)
  - Consistent UI across all portals
- **Props**: `ticketId`, `currentUser`, `dashboardContext`, `gymId`

#### `TicketList.tsx`
- **Purpose**: Display paginated list of tickets
- **Features**:
  - Status and priority badges
  - Unread message indicators
  - Role context badges (for super admin)
  - Click-to-open functionality
  - Loading states and error handling
- **Variants**: Supports different contexts (member/staff/admin/superadmin)

#### `TicketCreateForm.tsx`
- **Purpose**: Form for creating new support tickets
- **Features**:
  - File upload with drag-and-drop
  - Priority selection
  - Category and tag management
  - Role-based context setting
  - Form validation and error handling

#### `SupportDashboard.tsx`
- **Purpose**: Main dashboard for role-based support
- **Features**:
  - Tabbed interface (tickets/search/analytics)
  - Unread message tracking
  - Integrated chat interface
  - Search and filtering
  - Create ticket workflow

#### `SuperAdminDashboard.tsx`
- **Purpose**: Super admin support management interface
- **Features**:
  - Multi-role ticket overview
  - Advanced filtering and search
  - Bulk operations
  - Performance metrics
  - Internal note management

### Utility Components

#### `TicketStats.tsx`
- Displays ticket count statistics by status
- Supports loading states and empty states

#### `MessageItem.tsx`
- Individual message display with proper alignment
- Handles attachments, reactions, and edit states
- Role-based styling (super admin messages have red background)

#### `FileUploadZone.tsx`
- Drag-and-drop file upload interface
- File validation and preview
- Progress indicators

#### `TicketSearch.tsx`
- Advanced search and filtering interface
- Date range selection
- Multi-criteria filtering

#### `SupportErrorBoundary.tsx`
- Error boundary wrapper for support components
- Provides graceful error handling and recovery

## File Upload System

### Configuration
- **Max File Size**: 4MB per file
- **Max Files**: 5 files per ticket
- **Allowed Types**: JPEG, PNG, GIF, PDF, TXT
- **Storage**: UploadThing integration

### File Processing (`lib/support/fileUpload.ts`)
- File validation before upload
- MIME type verification
- File name sanitization
- Thumbnail generation for images
- Size formatting for display

### Security Features
- File type validation on both client and server
- File size limits enforced
- File name sanitization to prevent path traversal
- Secure file URLs with access control

## Real-time Features

### Auto-refresh System
- **Tickets**: Refresh every 30 seconds
- **Messages**: Refresh every 5 seconds (configurable)
- **Presence**: Track user online status

### Optimistic Updates
- Messages appear immediately on send
- Loading states for better UX
- Error handling with retry mechanisms
- Automatic fallback to server state on errors

### Unread Message Tracking
- Per-ticket unread counts
- Last seen timestamps
- Badge notifications in UI
- Auto-mark as read when viewing

## Integration Points

### Authentication (Clerk)
- User authentication and session management
- Role-based access control integration
- User profile information for messages

### File Storage (UploadThing)
- Secure file uploads
- Image optimization and thumbnails
- CDN delivery for performance

### Email Notifications
- New ticket notifications
- Message reply notifications
- Status change notifications
- Escalation alerts for urgent tickets

### Database (Prisma + PostgreSQL)
- Optimized queries with proper indexing
- Soft deletes for data retention
- JSON fields for flexible data storage
- Transaction support for consistency

### WebSocket Integration (Future)
- Real-time message delivery
- Typing indicators
- User presence tracking
- Live participant list updates

## Performance Optimizations

### Database
- Indexed queries for common filters
- Pagination to limit result sets
- Optimized includes to prevent N+1 queries
- Soft deletes preserve data integrity

### Frontend
- Memoized components prevent unnecessary re-renders
- Efficient state management with tRPC
- Optimistic updates reduce perceived latency
- Lazy loading of large ticket lists

### Caching Strategy
- Browser caching for static assets
- Query result caching with tRPC
- Invalidation strategies for real-time updates

## Security Considerations

### Access Control
- Role-based permissions enforced at API level
- Chat isolation prevents cross-context access
- User can only access own tickets (except super admin)
- File access controlled by user permissions

### Data Protection
- Soft deletes preserve audit trail
- Message edit history tracked
- Internal notes visible only to super admins
- Sensitive operations require super admin role

### Input Validation
- Server-side validation for all inputs
- File type and size validation
- Content sanitization for messages
- SQL injection prevention through Prisma

## Troubleshooting Guide

### Common Issues

#### Users Can't See Their Tickets
1. Check role assignment in database
2. Verify dashboard context matches user's role
3. Ensure ticket `originatingRole` matches user's current role

#### Messages Not Auto-refreshing
1. Check if auto-refresh is enabled in component
2. Verify WebSocket connection (if implemented)
3. Check tRPC query invalidation

#### File Upload Failures
1. Verify file size and type restrictions
2. Check UploadThing configuration
3. Verify server file size limits

#### Permission Denied Errors
1. Check user's platform role in database
2. Verify gym membership for gym-specific routes
3. Check `PermissionService` logic

### Debug Commands

```sql
-- Check user roles
SELECT u.id, u.email, u.platformRoles, ur.role, ur.gymId 
FROM "User" u 
LEFT JOIN "UserRole" ur ON u.id = ur.userId 
WHERE u.email = 'user@example.com';

-- Check ticket access
SELECT t.id, t.ticketNumber, t.originatingRole, t.dashboardContext, t.createdByUserId
FROM "Ticket" t 
WHERE t.id = 'ticket_id';

-- Check participants
SELECT tp.userId, tp.role, tp.joinedAt, tp.lastSeenAt, u.email
FROM "TicketParticipant" tp
JOIN "User" u ON tp.userId = u.id
WHERE tp.ticketId = 'ticket_id';
```

## Future Enhancements

### Planned Features
1. **Real-time WebSocket Integration**
   - Instant message delivery
   - Typing indicators
   - Live presence tracking

2. **Advanced Analytics**
   - Custom reporting dashboards
   - SLA tracking and alerts
   - Customer satisfaction trends

3. **AI Integration**
   - Automated ticket categorization
   - Suggested responses
   - Sentiment analysis

4. **Mobile App Support**
   - Push notifications
   - Offline message queuing
   - Mobile-optimized interface

5. **Ticket Automation**
   - Auto-assignment rules
   - Escalation workflows
   - SLA enforcement

### Technical Improvements
1. **Performance**
   - Redis caching layer
   - Database query optimization
   - CDN for static assets

2. **Scalability**
   - Horizontal scaling support
   - Load balancing
   - Database sharding

3. **Monitoring**
   - Error tracking integration
   - Performance monitoring
   - User behavior analytics

## Conclusion

The Support Feature provides a comprehensive, role-based ticket management system with real-time chat capabilities. The chat isolation implementation ensures security and proper access control, while the modular architecture allows for easy extension and maintenance. The system is designed to scale with the platform's growth while maintaining high performance and user experience standards.

Key strengths:
- ✅ Complete chat isolation by role context
- ✅ Real-time messaging with optimistic updates
- ✅ Comprehensive permission system
- ✅ File upload and attachment support
- ✅ Mobile-responsive design
- ✅ Extensible architecture

The documentation above provides all necessary information for understanding, debugging, and extending the support feature system.
