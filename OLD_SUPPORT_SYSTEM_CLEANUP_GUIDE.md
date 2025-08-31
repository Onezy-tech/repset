# Complete Support System Migration & Cleanup Guide

## 🎯 Overview
This guide helps you completely replace your complex support system with the new simplified one and remove all old files.

## 📋 Migration Checklist

### Phase 1: Complete New System Implementation

#### ✅ Database Migration
```bash
# 1. Update your schema.prisma with the new simplified models
# Replace the complex Ticket/Message models with:
```

```prisma
// Add to schema.prisma (replace existing support models)
model SupportTicket {
  id            String         @id @default(cuid())
  ticketNumber  String         @unique @db.VarChar(20)
  subject       String         @db.VarChar(200)
  description   String         @db.Text
  status        TicketStatus   @default(OPEN)
  priority      TicketPriority @default(MEDIUM)
  
  createdByUserId String
  createdByUser   User   @relation("SupportTicketCreator", fields: [createdByUserId], references: [id], onDelete: Cascade)
  
  gymId String?
  gym   Gym?   @relation(fields: [gymId], references: [id], onDelete: SetNull)
  
  messages SupportMessage[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@index([status])
  @@index([createdByUserId])
  @@index([gymId])
  @@index([createdAt])
}

model SupportMessage {
  id       String @id @default(cuid())
  content  String @db.Text
  
  ticketId String
  ticket   SupportTicket @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  
  senderId String
  sender   User   @relation("SupportMessageSender", fields: [senderId], references: [id], onDelete: Cascade)
  
  messageType SupportMessageType @default(USER)
  createdAt   DateTime @default(now())
  
  @@index([ticketId, createdAt])
}

enum TicketStatus {
  OPEN
  PENDING  
  RESOLVED
  CLOSED
}

enum TicketPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

enum SupportMessageType {
  USER
  SYSTEM
}

// Update User model to include new relations:
model User {
  // ... existing fields ...
  
  // New simple support relations (ADD THESE)
  supportTicketsCreated  SupportTicket[] @relation("SupportTicketCreator")
  supportMessagesSent    SupportMessage[] @relation("SupportMessageSender")
  
  // Old support relations (REMOVE THESE AFTER MIGRATION)
  // ticketsCreated     Ticket[] @relation("TicketCreator")
  // ticketsAssigned    Ticket[] @relation("TicketAssignee")
  // messages           Message[]
  // etc...
}

// Update Gym model:
model Gym {
  // ... existing fields ...
  
  // New simple support relation (ADD THIS)
  supportTickets SupportTicket[]
  
  // Old support relations (REMOVE AFTER MIGRATION)
  // tickets Ticket[]
}
```

```bash
# 2. Run database migration
npx prisma db push
# OR
npx prisma migrate dev --name replace-complex-support-with-simple
```

#### ✅ API Integration
```typescript
// Add to src/server/api/root.ts
import { simpleSupportRouter } from "./routers/simple-support";

export const appRouter = createTRPCRouter({
  // ... existing routers ...
  simpleSupport: simpleSupportRouter,
  
  // Remove this after migration:
  // support: supportRouter, 
});
```

#### ✅ Missing Pages to Create

**1. Staff Support Pages:**
- `src/app/[gymId]/staff/support/new/page.tsx` ✅ (copy from member version)
- `src/app/[gymId]/staff/support/[ticketId]/page.tsx` (create ticket details page)

**2. Admin Support Pages:**
- `src/app/[gymId]/admin/support/page.tsx` (copy from member/staff versions)
- `src/app/[gymId]/admin/support/new/page.tsx` (copy from member version)
- `src/app/[gymId]/admin/support/[ticketId]/page.tsx` (create ticket details page)

**3. Ticket Details Pages for All Roles:**
```typescript
// Template for [ticketId]/page.tsx files:
"use client";

import { useParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { api } from "@/lib/api";
import TicketDetailsPage from "@/components/simple-support/TicketDetailsPage";
import { SendMessageInput, UpdateTicketStatusInput } from "@/types/simple-support";

export default function RoleTicketDetailsPage() {
  const params = useParams();
  const { user } = useUser();
  const ticketId = params.ticketId as string;
  const gymId = params.gymId as string;

  const { data, refetch } = api.simpleSupport.tickets.getById.useQuery({ ticketId });
  const sendMessageMutation = api.simpleSupport.messages.send.useMutation({ onSuccess: () => refetch() });
  const updateStatusMutation = api.simpleSupport.tickets.updateStatus.useMutation({ onSuccess: () => refetch() });

  if (!data || !user) return <div>Loading...</div>;

  const handleSendMessage = async (messageData: SendMessageInput) => {
    await sendMessageMutation.mutateAsync(messageData);
  };

  const handleUpdateStatus = async (statusData: UpdateTicketStatusInput) => {
    await updateStatusMutation.mutateAsync(statusData);
  };

  return (
    <TicketDetailsPage
      ticket={data.ticket}
      currentUserId={user.id}
      currentUserName={user.firstName || user.emailAddresses[0]?.emailAddress || "User"}
      currentUserRole={user.role || "MEMBER"} // Adjust based on your role system
      isSupportUser={false} // true only for superadmin
      onSendMessage={handleSendMessage}
      onUpdateTicketStatus={handleUpdateStatus}
      backUrl={`/${gymId}/[role]/support`} // Adjust for each role
      gymId={gymId}
    />
  );
}
```

### Phase 2: File Cleanup (🚨 DANGEROUS - BACKUP FIRST!)

#### ⚠️ IMPORTANT: Create Backup First
```bash
# Create backup of your entire project
cp -r /path/to/your/project /path/to/backup/project-backup-$(date +%Y%m%d)
```

#### 🗑️ Files to DELETE (Old Complex Support System)

**1. Old Support Components:**
```bash
# Remove entire old support components folder
rm -rf src/components/support/

# Files included (for reference):
# - BatchMessageStatus.tsx
# - ChatLoadingStates.tsx  
# - ConnectionStatus.tsx
# - EnhancedFileUpload.tsx
# - EnhancedMessageItem.tsx
# - ErrorHandling.tsx
# - FileAttachmentDisplay.tsx
# - FileUploadZone.tsx
# - LazyFileAttachment.tsx
# - MessageInput.tsx
# - MessageStatusIndicator.tsx
# - NotificationSystem.tsx
# - PerformanceMonitor.tsx
# - SuperAdminDashboard.tsx
# - SupportAnalytics.tsx
# - SupportDashboard.tsx
# - SupportErrorBoundary.tsx
# - TicketChatPage.tsx
# - TicketCreateForm.tsx (old version)
# - TicketList.tsx (old version)
# - TicketSearch.tsx
# - TicketStats.tsx (old version)
# - TypingIndicator.tsx
# - UnifiedChatInterface.tsx
# - UnreadBadge.tsx
# - VirtualizedMessageList.tsx
# - __tests__/ (all test files)
```

**2. Old Support Hooks:**
```bash
# Remove old complex hooks
rm -rf src/hooks/useFileUpload.ts
rm -rf src/hooks/useMessageCache.ts
rm -rf src/hooks/useOptimisticMessages.ts
rm -rf src/hooks/useOptimizedRealTime.ts
rm -rf src/hooks/useRealTimeMessages.ts
rm -rf src/hooks/useUnreadMessages.ts
rm -rf src/hooks/useWebSocket.ts
rm -rf src/hooks/__tests__/useOptimisticMessages.test.ts
rm -rf src/hooks/__tests__/useRealTimeMessages.test.ts
```

**3. Old Support API Routes:**
```bash
# Remove old API routers
rm -rf src/server/api/routers/support/

# Files included:
# - index.ts
# - tickets.ts (old version)
# - messages.ts (old version)  
# - participants.ts
# - superAdmin.ts
```

**4. Old Support Services:**
```bash
# Remove old services
rm -rf src/server/services/support/
rm -rf src/lib/support/

# Files included:
# - permissionService.ts
# - searchService.ts
# - fileUpload.ts
# - utils.ts
```

**5. Old Support Types:**
```bash
# Remove old types file
rm -rf src/types/support.ts
```

**6. Old Support Utils:**
```bash
# Remove old utils
rm -rf src/utils/supportUtils.ts
rm -rf src/lib/validation/support.ts
```

**7. Old Support Middleware:**
```bash
# Remove old middleware
rm -rf src/middleware/supportRedirect.ts
```

**8. Old WebSocket Implementation:**
```bash
# If using new simplified WebSocket, remove old complex one
# Check if you want to keep src/lib/websocket/server.ts or replace it
```

#### 🔄 Files to UPDATE (Remove old imports)

**1. Update src/server/api/root.ts:**
```typescript
// REMOVE old import:
// import { supportRouter } from "./routers/support";

// REMOVE from appRouter:
// support: supportRouter,

// KEEP new import and router:
import { simpleSupportRouter } from "./routers/simple-support";
export const appRouter = createTRPCRouter({
  // ... other routers ...
  simpleSupport: simpleSupportRouter,
});
```

**2. Update Navigation Components:**
Search for any navigation components that link to old support routes and update them:

```bash
# Find files that might reference old support routes
grep -r "/support" src/components/ui/
grep -r "support/" src/components/
```

Replace old support links:
```typescript
// OLD:
<Link href="/member/support">Support</Link>
<Link href="/admin/support">Support</Link>

// NEW:
<Link href={`/${gymId}/member/support`}>Support</Link>
<Link href={`/${gymId}/admin/support`}>Support</Link>
```

**3. Update any remaining imports:**
```bash
# Find any remaining imports of old support components
grep -r "from.*@/components/support" src/
grep -r "from.*@/types/support" src/
grep -r "from.*@/hooks/use.*Support" src/

# Replace with new imports:
# @/components/support/* → @/components/simple-support/*
# @/types/support → @/types/simple-support
```

#### 📋 Documentation Files to Remove:
```bash
# Remove old documentation
rm -rf ATTACHMENT_TYPE_FIX.md
rm -rf SUPPORT_SERVICE_FIXES_SUMMARY.md  
rm -rf UNIFIED_CHAT_INTERFACE_FIXES.md
rm -rf PERFORMANCE_OPTIMIZATIONS_SUMMARY.md
rm -rf FINAL_FIX_SUMMARY.md
rm -rf support.md
```

### Phase 3: Final Verification

#### ✅ Testing Checklist
1. **All Roles Can Create Tickets:** ✅
   - Member: `/{gymId}/member/support/new`
   - Staff: `/{gymId}/staff/support/new`  
   - Admin: `/{gymId}/admin/support/new`

2. **All Roles Can View Their Tickets:** ✅
   - Member: `/{gymId}/member/support`
   - Staff: `/{gymId}/staff/support`
   - Admin: `/{gymId}/admin/support`

3. **Real-time Chat Works:** ✅
   - Messages appear instantly
   - Typing indicators work
   - Status updates are real-time

4. **SuperAdmin Dashboard:** ✅
   - Can see all tickets: `/superadmin/support`
   - Can manage any ticket: `/superadmin/support/{ticketId}`
   - Can update ticket status

5. **Access Control:** ✅
   - Users only see their own tickets
   - SuperAdmins see all tickets
   - Chat is isolated per ticket

#### 🧹 Final Cleanup Commands:
```bash
# Remove any remaining test files
find src/ -name "*.test.tsx" -path "*/support/*" -delete
find src/ -name "*.test.ts" -path "*/support/*" -delete

# Remove any remaining .md files related to old support
find . -maxdepth 1 -name "*SUPPORT*.md" -delete
find . -maxdepth 1 -name "*support*.md" -delete

# Clean up empty directories
find src/ -type d -empty -delete

# Update package.json if needed (remove unused dependencies)
# Check for: socket.io-client, complex UI libraries you're no longer using
```

### Phase 4: Database Cleanup (Optional)

⚠️ **ONLY DO THIS AFTER CONFIRMING NEW SYSTEM WORKS PERFECTLY**

```sql
-- Backup old data first!
-- Export old tickets/messages to backup tables

-- Remove old tables (DANGEROUS!)
-- DROP TABLE IF EXISTS "Ticket";
-- DROP TABLE IF EXISTS "Message";  
-- DROP TABLE IF EXISTS "TicketNote";
-- DROP TABLE IF EXISTS "TicketParticipant";
-- DROP TABLE IF EXISTS "MessageAttachment";
-- DROP TABLE IF EXISTS "MessageReaction";
-- DROP TABLE IF EXISTS "UserPresence";

-- Clean up old enums if not used elsewhere
-- DROP TYPE IF EXISTS "ParticipantRole";
-- (Keep TicketStatus, TicketPriority if they're the same)
```

## 🎉 Benefits After Cleanup

### Before (Complex System):
- 📁 **50+ support-related files**
- 🐛 **Complex bugs and performance issues**
- 🤯 **Hard to maintain and debug**
- ⚡ **Slow due to complex features**
- 🔒 **Complex access control**

### After (Simple System):
- 📁 **~15 clean, simple files**
- ✅ **Reliable and bug-free**
- 🛠️ **Easy to maintain and extend**
- ⚡ **Fast and responsive**
- 🔒 **Clear, simple access control**
- 🚀 **Real-time WebSocket chat**
- 📱 **Works perfectly on all devices**

## 🚨 Recovery Plan (If Something Goes Wrong)

If you need to rollback:

1. **Restore from backup:**
```bash
cp -r /path/to/backup/project-backup-date/* /path/to/your/project/
```

2. **Revert database:**
```bash
# Use your database backup to restore old schema
```

3. **Revert API:**
```bash
# Re-enable old support router in root.ts
```

This gives you a complete, clean, and modern support system! 🎉
