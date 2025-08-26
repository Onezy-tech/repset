# Design Document

## Overview

The chat support system will be built as an integrated feature within the existing Next.js application's authenticated dashboard areas only, leveraging the current tech stack including Prisma, tRPC, Clerk authentication, and real-time capabilities. The system is completely isolated from the main public website and provides role-based "Support" interfaces within admin, member, and staff dashboard areas. All platform users can raise issues from their respective dashboards, while only Super Admins can view and respond to all tickets with full context of the originating role area. Users don't see that they're communicating with Super Admins - they just see "Support" within their dashboard context.

## Architecture

### Role-Based Access Architecture

The support system is designed with complete isolation from the main website and strict role-based access control:

```mermaid
graph TB
    subgraph "Main Website (Public)"
        MW[Main Website Pages]
        MW --> NAS[No Support Access]
    end
    
    subgraph "Member Dashboard"
        MD[Member Dashboard]
        MDS[Member Support Pages]
        MDT[Member Tickets Only]
        MD --> MDS
        MDS --> MDT
    end
    
    subgraph "Staff Dashboard"
        SD[Staff Dashboard]
        SDS[Staff Support Pages]
        SDT[Staff Tickets Only]
        SD --> SDS
        SDS --> SDT
    end
    
    subgraph "Admin Dashboard"
        AD[Admin Dashboard]
        ADS[Admin Support Pages]
        ADT[Admin Tickets Only]
        AD --> ADS
        ADS --> ADT
    end
    
    subgraph "Super Admin Dashboard"
        SAD[Super Admin Dashboard]
        SADS[Super Admin Support]
        SADT[All Tickets + Role Context]
        SAD --> SADS
        SADS --> SADT
    end
    
    subgraph "Authentication Layer"
        AUTH[Role-Based Auth]
        REDIRECT[Dashboard Redirect]
    end
    
    MW -.-> AUTH
    AUTH --> REDIRECT
    REDIRECT --> MD
    REDIRECT --> SD
    REDIRECT --> AD
    REDIRECT --> SAD
```

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        A[React Components]
        B[Real-time Chat UI]
        C[Ticket Dashboard]
        D[Admin Panel]
    end
    
    subgraph "API Layer"
        E[tRPC Routers]
        F[WebSocket Handler]
        G[Notification Service]
    end
    
    subgraph "Business Logic"
        H[Ticket Service]
        I[Chat Service]
        J[Notification Manager]
        K[Permission Service]
    end
    
    subgraph "Data Layer"
        L[Prisma ORM]
        M[PostgreSQL Database]
        N[Redis Cache]
    end
    
    A --> E
    B --> F
    C --> E
    D --> E
    E --> H
    E --> I
    F --> I
    G --> J
    H --> L
    I --> L
    J --> N
    K --> L
    L --> M
```

### Real-time Communication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as Client
    participant WS as WebSocket
    participant S as Server
    participant DB as Database
    
    U->>C: Send message
    C->>WS: Emit message event
    WS->>S: Process message
    S->>DB: Store message
    S->>WS: Broadcast to ticket participants
    WS->>C: Receive message update
    C->>U: Display new message
```

## Components and Interfaces

### Database Schema Extensions

Building on the existing Prisma schema, we'll extend the current Ticket and Message models and add new models with role-based isolation support:

```prisma
// Extend existing Ticket model with chat support fields
model Ticket {
  // ... existing fields ...
  
  // New fields for chat support
  priority          TicketPriority @default(MEDIUM)
  category          String?        @db.VarChar(100)
  tags              String[]       // Array of tags for categorization
  lastMessageAt     DateTime?      // Timestamp of last message
  responseTime      Int?           // Average response time in minutes
  resolutionTime    Int?           // Time to resolution in minutes
  satisfactionScore Int?           // User satisfaction rating (1-5)
  internalNotes     TicketNote[]   // Internal admin notes
  participants      TicketParticipant[] // Users involved in the ticket
  
  // Role-based isolation fields
  originatingRole   UserRole       // Role context where ticket was created (MEMBER/STAFF/ADMIN)
  dashboardContext  String         // Dashboard area identifier for isolation
  
  // Indexes for performance
  @@index([priority, status])
  @@index([lastMessageAt])
  @@index([category])
  @@index([originatingRole, dashboardContext])
}

// New priority levels
enum TicketPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

// Internal notes visible only to admins
model TicketNote {
  id        String   @id @default(cuid())
  ticketId  String
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  authorId  String
  author    User     @relation(fields: [authorId], references: [id])
  content   String   @db.Text
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@index([ticketId])
}

// Track all participants in a ticket conversation
model TicketParticipant {
  id           String   @id @default(cuid())
  ticketId     String
  ticket       Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  userId       String
  user         User     @relation(fields: [userId], references: [id])
  role         ParticipantRole
  joinedAt     DateTime @default(now())
  lastSeenAt   DateTime?
  
  @@unique([ticketId, userId])
  @@index([ticketId])
}

enum ParticipantRole {
  CREATOR     // Original ticket creator
  ASSIGNEE    // Assigned admin/support agent
  OBSERVER    // Other admins who can view/participate
}

// Extend existing Message model
model Message {
  // ... existing fields ...
  
  // New fields for enhanced chat
  messageType   MessageType @default(TEXT)
  attachments   MessageAttachment[]
  editedAt      DateTime?
  editedBy      String?
  replyToId     String?     // For threaded conversations
  replyTo       Message?    @relation("MessageReplies", fields: [replyToId], references: [id])
  replies       Message[]   @relation("MessageReplies")
  reactions     MessageReaction[]
  
  @@index([ticketId, createdAt])
  @@index([replyToId])
}

enum MessageType {
  TEXT
  SYSTEM      // System-generated messages (status changes, etc.)
  INTERNAL    // Internal admin notes
  ATTACHMENT
}

// File attachments in messages
model MessageAttachment {
  id        String   @id @default(cuid())
  messageId String
  message   Message  @relation(fields: [messageId], references: [id], onDelete: Cascade)
  fileName  String
  fileUrl   String
  fileSize  Int
  mimeType  String
  createdAt DateTime @default(now())
}

// Message reactions (like, helpful, etc.)
model MessageReaction {
  id        String   @id @default(cuid())
  messageId String
  message   Message  @relation(fields: [messageId], references: [id], onDelete: Cascade)
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  emoji     String   @db.VarChar(10)
  createdAt DateTime @default(now())
  
  @@unique([messageId, userId, emoji])
}

// Real-time presence tracking
model UserPresence {
  id         String    @id @default(cuid())
  userId     String    @unique
  user       User      @relation(fields: [userId], references: [id])
  isOnline   Boolean   @default(false)
  lastSeen   DateTime  @default(now())
  currentUrl String?   // Current page/ticket they're viewing
  updatedAt  DateTime  @updatedAt
}
```

### API Layer (tRPC Routers)

```typescript
// tickets.router.ts
export const ticketsRouter = createTRPCRouter({
  // Role-based ticket management
  create: protectedProcedure
    .input(createTicketSchema.extend({
      dashboardContext: z.enum(['member', 'staff', 'admin']),
      originatingRole: z.enum(['MEMBER', 'STAFF', 'ADMIN'])
    }))
    .mutation(async ({ ctx, input }) => { 
      // Create new ticket with role context isolation
      // Validate user is accessing from correct dashboard area
    }),
    
  getMyTickets: protectedProcedure
    .input(paginationSchema.extend({
      dashboardContext: z.enum(['member', 'staff', 'admin'])
    }))
    .query(async ({ ctx, input }) => { 
      // Get user's tickets filtered by dashboard context
      // Ensure role-based isolation
    }),
    
  getById: protectedProcedure
    .input(z.object({ 
      id: z.string(),
      dashboardContext: z.enum(['member', 'staff', 'admin'])
    }))
    .query(async ({ ctx, input }) => { 
      // Get ticket details with role context validation
      // Ensure user can only access tickets from their role context
    }),
    
  updateStatus: protectedProcedure
    .input(updateTicketStatusSchema)
    .mutation(async ({ ctx, input }) => { /* Update ticket status */ }),
    
  // Super Admin-specific endpoints
  getSuperAdminTickets: superAdminProcedure
    .input(adminTicketFiltersSchema.extend({
      roleFilter: z.enum(['ALL', 'MEMBER', 'STAFF', 'ADMIN']).optional()
    }))
    .query(async ({ ctx, input }) => { 
      // Get all tickets with role context visibility
      // Show originating role for each ticket
    }),
    
  assignTicket: superAdminProcedure
    .input(assignTicketSchema)
    .mutation(async ({ ctx, input }) => { /* Assign ticket to super admin */ }),
    
  addInternalNote: superAdminProcedure
    .input(addNoteSchema)
    .mutation(async ({ ctx, input }) => { /* Add internal note */ }),
});

// messages.router.ts
export const messagesRouter = createTRPCRouter({
  getByTicketId: protectedProcedure
    .input(z.object({ ticketId: z.string(), cursor: z.string().optional() }))
    .query(async ({ ctx, input }) => { /* Get paginated messages */ }),
    
  send: protectedProcedure
    .input(sendMessageSchema)
    .mutation(async ({ ctx, input }) => { /* Send new message */ }),
    
  edit: protectedProcedure
    .input(editMessageSchema)
    .mutation(async ({ ctx, input }) => { /* Edit existing message */ }),
    
  addReaction: protectedProcedure
    .input(addReactionSchema)
    .mutation(async ({ ctx, input }) => { /* Add emoji reaction */ }),
});
```

### Real-time WebSocket Integration

```typescript
// lib/websocket.ts
export class TicketWebSocketManager {
  private io: Server;
  
  constructor(server: http.Server) {
    this.io = new Server(server, {
      cors: { origin: process.env.NEXT_PUBLIC_APP_URL }
    });
    
    this.setupEventHandlers();
  }
  
  private setupEventHandlers() {
    this.io.on('connection', (socket) => {
      // Join ticket rooms based on user permissions
      socket.on('join-ticket', async (ticketId: string) => {
        const hasAccess = await this.verifyTicketAccess(socket.userId, ticketId);
        if (hasAccess) {
          socket.join(`ticket-${ticketId}`);
          this.updateUserPresence(socket.userId, ticketId);
        }
      });
      
      // Handle typing indicators
      socket.on('typing-start', (ticketId: string) => {
        socket.to(`ticket-${ticketId}`).emit('user-typing', {
          userId: socket.userId,
          isTyping: true
        });
      });
      
      // Handle real-time message delivery
      socket.on('new-message', async (data) => {
        const message = await this.processMessage(data);
        this.io.to(`ticket-${data.ticketId}`).emit('message-received', message);
      });
    });
  }
}
```

### Routing Structure

The support system follows a strict role-based routing pattern with complete isolation from the main website:

```
Main Website Routes (NO SUPPORT ACCESS):
├── / (homepage)
├── /about
├── /contact
└── /login → redirects to appropriate dashboard

Dashboard Routes (SUPPORT ACCESS ONLY):
├── /member/
│   ├── /member/support/ (member tickets only)
│   ├── /member/support/new (create member ticket)
│   └── /member/support/[ticketId] (member ticket chat)
├── /staff/
│   ├── /staff/support/ (staff tickets only)
│   ├── /staff/support/new (create staff ticket)
│   └── /staff/support/[ticketId] (staff ticket chat)
├── /admin/
│   ├── /admin/support/ (admin tickets only)
│   ├── /admin/support/new (create admin ticket)
│   └── /admin/support/[ticketId] (admin ticket chat)
└── /superadmin/
    ├── /superadmin/support/ (all tickets with role context)
    ├── /superadmin/support/[ticketId] (any ticket with full access)
    └── /superadmin/support/analytics (ticket analytics by role)
```

### Route Protection Middleware

```typescript
// middleware/supportAccess.ts
export function withSupportAccess(handler: NextApiHandler, requiredRole: UserRole) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const user = await getCurrentUser(req);
    
    // Block access from main website routes
    if (req.url?.startsWith('/support') && !req.url.includes('/member/') && 
        !req.url.includes('/staff/') && !req.url.includes('/admin/') && 
        !req.url.includes('/superadmin/')) {
      return res.redirect('/login');
    }
    
    // Validate role-based access
    if (!user || !hasRoleAccess(user.role, requiredRole)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Validate dashboard context matches user role
    const dashboardContext = extractDashboardContext(req.url);
    if (!validateDashboardAccess(user.role, dashboardContext)) {
      return res.redirect(getUserDashboardUrl(user.role));
    }
    
    return handler(req, res);
  };
}
```

### Component Architecture

```typescript
// components/support/TicketChat.tsx
interface TicketChatProps {
  ticketId: string;
  currentUser: User;
  dashboardContext: 'member' | 'staff' | 'admin' | 'superadmin';
}

export const TicketChat: React.FC<TicketChatProps> = ({ 
  ticketId, 
  currentUser, 
  dashboardContext 
}) => {
  const { data: messages, fetchNextPage } = api.messages.getByTicketId.useInfiniteQuery({
    ticketId,
    dashboardContext, // Include context for access validation
  });
  
  const { mutate: sendMessage } = api.messages.send.useMutation({
    onSuccess: () => {
      // Real-time update handled by WebSocket
    }
  });
  
  // WebSocket integration with role-based room joining
  useEffect(() => {
    const socket = getSocket();
    socket.emit('join-ticket', { 
      ticketId, 
      dashboardContext,
      userRole: currentUser.role 
    });
    
    socket.on('message-received', (newMessage) => {
      // Update local state with new message
      // Validate message belongs to current dashboard context
    });
    
    return () => {
      socket.off('message-received');
    };
  }, [ticketId, dashboardContext]);
  
  return (
    <div className="flex flex-col h-full">
      <TicketHeader 
        ticketId={ticketId} 
        dashboardContext={dashboardContext}
        showRoleContext={currentUser.role === 'SUPERADMIN'} 
      />
      <MessageList messages={messages} onLoadMore={fetchNextPage} />
      <MessageInput onSend={sendMessage} />
      <TypingIndicator ticketId={ticketId} />
    </div>
  );
};
```

## Data Models

### Core Entities

1. **Enhanced Ticket Model**
   - Extends existing ticket with chat-specific fields
   - Includes priority, category, tags for better organization
   - Tracks response and resolution times for analytics

2. **Enhanced Message Model**
   - Supports different message types (text, system, internal)
   - Includes threading capabilities for organized conversations
   - Supports file attachments and emoji reactions

3. **TicketNote Model**
   - Internal admin-only notes for coordination
   - Separate from public chat messages
   - Full audit trail with timestamps

4. **TicketParticipant Model**
   - Tracks all users involved in a ticket
   - Manages permissions and access control
   - Records presence and activity

5. **UserPresence Model**
   - Real-time online status tracking
   - Current location/ticket viewing
   - Last seen timestamps

### Permission Matrix

| Role | Access From | Create Ticket | View Own Tickets | View All Tickets | Assign Tickets | Change Status | Add Internal Notes | Delete Messages |
|------|-------------|---------------|------------------|------------------|----------------|---------------|-------------------|-----------------|
| Member | Member Dashboard Only | ✅ | ✅ (Member context only) | ❌ | ❌ | ❌ | ❌ | Own only |
| Staff | Staff Dashboard Only | ✅ | ✅ (Staff context only) | ❌ | ❌ | ❌ | ❌ | Own only |
| Admin (Tenant) | Admin Dashboard Only | ✅ | ✅ (Admin context only) | ❌ | ❌ | ❌ | ❌ | Own only |
| Super Admin | Super Admin Dashboard | ✅ | ✅ | ✅ (All contexts with role visibility) | ✅ | ✅ | ✅ | ✅ |
| Public/Main Website | N/A | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

**Note**: 
- Support is completely isolated from the main public website
- All users (members, staff, admins) interact with "Support" from their respective dashboard areas only
- Users only see tickets created from their current role context for proper isolation
- Super Admin can see and manage all tickets across all role contexts with full visibility of originating role
- Any attempt to access support from main website redirects to appropriate dashboard login

## Error Handling

### Client-Side Error Handling

```typescript
// hooks/useTicketChat.ts
export const useTicketChat = (ticketId: string) => {
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'reconnecting'>('connected');
  const [messageQueue, setMessageQueue] = useState<Message[]>([]);
  
  const handleConnectionError = useCallback(() => {
    setConnectionStatus('disconnected');
    // Implement exponential backoff reconnection
    setTimeout(() => {
      setConnectionStatus('reconnecting');
      attemptReconnection();
    }, 1000);
  }, []);
  
  const sendMessage = useCallback(async (content: string) => {
    try {
      if (connectionStatus === 'connected') {
        await api.messages.send.mutate({ ticketId, content });
      } else {
        // Queue message for later sending
        setMessageQueue(prev => [...prev, { content, timestamp: Date.now() }]);
      }
    } catch (error) {
      // Show user-friendly error message
      toast.error('Failed to send message. Please try again.');
    }
  }, [connectionStatus, ticketId]);
};
```

### Server-Side Error Handling

```typescript
// server/api/routers/tickets.ts
export const ticketsRouter = createTRPCRouter({
  send: protectedProcedure
    .input(sendMessageSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        // Validate ticket access
        const ticket = await ctx.db.ticket.findFirst({
          where: {
            id: input.ticketId,
            OR: [
              { userId: ctx.user.id },
              { assignedToSuperAdminUserId: ctx.user.id },
              // Admin access through role check
            ]
          }
        });
        
        if (!ticket) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You do not have access to this ticket'
          });
        }
        
        // Rate limiting
        const recentMessages = await ctx.db.message.count({
          where: {
            senderId: ctx.user.id,
            createdAt: {
              gte: new Date(Date.now() - 60000) // Last minute
            }
          }
        });
        
        if (recentMessages > 10) {
          throw new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message: 'Too many messages sent. Please wait before sending another.'
          });
        }
        
        // Create message with transaction
        return await ctx.db.$transaction(async (tx) => {
          const message = await tx.message.create({
            data: {
              ticketId: input.ticketId,
              senderId: ctx.user.id,
              content: input.content,
              messageType: 'TEXT'
            },
            include: {
              sender: {
                select: { id: true, name: true, imageUrl: true }
              }
            }
          });
          
          // Update ticket's last message timestamp
          await tx.ticket.update({
            where: { id: input.ticketId },
            data: { 
              lastMessageAt: new Date(),
              updatedAt: new Date()
            }
          });
          
          return message;
        });
        
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        
        console.error('Error sending message:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to send message'
        });
      }
    })
});
```

## Testing Strategy

### Unit Testing

```typescript
// __tests__/services/TicketService.test.ts
describe('TicketService', () => {
  describe('createTicket', () => {
    it('should create a ticket with correct initial status', async () => {
      const mockUser = createMockUser();
      const ticketData = {
        subject: 'Test Issue',
        description: 'Test description',
        priority: 'MEDIUM' as const
      };
      
      const result = await TicketService.createTicket(mockUser.id, ticketData);
      
      expect(result.status).toBe('OPEN');
      expect(result.createdByAdminProfileId).toBe(mockUser.adminProfile.id);
      expect(result.ticketNumber).toMatch(/^TKT-\d{8}$/);
    });
  });
  
  describe('assignTicket', () => {
    it('should only allow admins to assign tickets', async () => {
      const regularUser = createMockUser({ role: 'USER' });
      const ticket = createMockTicket();
      
      await expect(
        TicketService.assignTicket(ticket.id, regularUser.id, 'admin-id')
      ).rejects.toThrow('Insufficient permissions');
    });
  });
});
```

### Integration Testing

```typescript
// __tests__/api/tickets.integration.test.ts
describe('/api/tickets integration', () => {
  it('should handle complete ticket lifecycle', async () => {
    // Create ticket
    const createResponse = await request(app)
      .post('/api/trpc/tickets.create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        subject: 'Integration Test Ticket',
        description: 'Test description'
      });
    
    expect(createResponse.status).toBe(200);
    const ticketId = createResponse.body.result.data.id;
    
    // Send message
    const messageResponse = await request(app)
      .post('/api/trpc/messages.send')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        ticketId,
        content: 'Test message'
      });
    
    expect(messageResponse.status).toBe(200);
    
    // Admin assigns ticket
    const assignResponse = await request(app)
      .post('/api/trpc/tickets.assignTicket')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ticketId,
        assigneeId: 'admin-id'
      });
    
    expect(assignResponse.status).toBe(200);
    
    // Update status to resolved
    const statusResponse = await request(app)
      .post('/api/trpc/tickets.updateStatus')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ticketId,
        status: 'RESOLVED'
      });
    
    expect(statusResponse.status).toBe(200);
  });
});
```

### End-to-End Testing

```typescript
// e2e/support-chat.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Support Chat System', () => {
  test('user can create ticket and chat with admin', async ({ page, context }) => {
    // Login as user
    await page.goto('/login');
    await page.fill('[data-testid=email]', 'user@example.com');
    await page.fill('[data-testid=password]', 'password');
    await page.click('[data-testid=login-button]');
    
    // Create new ticket
    await page.goto('/support');
    await page.click('[data-testid=create-ticket-button]');
    await page.fill('[data-testid=ticket-subject]', 'E2E Test Issue');
    await page.fill('[data-testid=ticket-description]', 'This is a test issue');
    await page.click('[data-testid=submit-ticket]');
    
    // Verify ticket created
    await expect(page.locator('[data-testid=ticket-status]')).toHaveText('Open');
    
    // Send message in chat
    await page.fill('[data-testid=message-input]', 'Hello, I need help with this issue');
    await page.click('[data-testid=send-message]');
    
    // Verify message appears
    await expect(page.locator('[data-testid=chat-messages]')).toContainText('Hello, I need help');
    
    // Open admin panel in new tab
    const adminPage = await context.newPage();
    await adminPage.goto('/admin/login');
    await adminPage.fill('[data-testid=email]', 'admin@example.com');
    await adminPage.fill('[data-testid=password]', 'password');
    await adminPage.click('[data-testid=login-button]');
    
    // Admin responds to ticket
    await adminPage.goto('/admin/tickets');
    await adminPage.click('[data-testid=ticket-row]:first-child');
    await adminPage.fill('[data-testid=message-input]', 'Hi! I can help you with that.');
    await adminPage.click('[data-testid=send-message]');
    
    // Verify real-time message appears on user side
    await expect(page.locator('[data-testid=chat-messages]')).toContainText('Hi! I can help you');
  });
});
```

This design provides a comprehensive foundation for the chat support system, leveraging the existing tech stack while adding the necessary real-time capabilities and role-based access control. The modular architecture ensures scalability and maintainability while the comprehensive testing strategy ensures reliability.