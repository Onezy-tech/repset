# SuperAdmin Ticket Hooks Fix Design Document

## Overview

The SuperAdminTicketClient component currently violates the Rules of Hooks by conditionally calling tRPC mutations, causing the "Rendered more hooks than during the previous render" error. This design addresses the issue by restructuring the component to call all hooks unconditionally at the top level, while maintaining all existing functionality and improving error handling.

The root cause is that tRPC mutations (`useMutation`) are React hooks that must be called in the same order on every render. The current implementation has conditional logic that can cause different numbers of hooks to be called between renders.

## Architecture

### Current Problem Analysis

```mermaid
graph TD
    A[Component Render] --> B{Conditional Logic}
    B --> C[Call Hook 1]
    B --> D[Skip Hook 1]
    C --> E[Call Hook 2]
    D --> F[Call Hook 2]
    E --> G[Different Hook Count]
    F --> G
    G --> H[React Error: Hook Order Violation]
```

### Proposed Solution Architecture

```mermaid
graph TD
    A[Component Render] --> B[Call All Hooks Unconditionally]
    B --> C[Hook 1: sendMessage]
    B --> D[Hook 2: addInternalNote]
    B --> E[Hook 3: updateTicket]
    B --> F[Hook 4: ticketQuery]
    C --> G[Conditional Logic in Handlers]
    D --> G
    E --> G
    F --> G
    G --> H[Consistent Hook Order]
```

## Components and Interfaces

### Component Structure Refactoring

#### 1. Hook Declaration Section
All hooks will be declared at the top level of the component, unconditionally:

```typescript
// All hooks declared unconditionally at component top
const { data: ticketData, isLoading, error } = api.support.tickets.getById.useQuery({ ticketId });

const sendMessage = api.support.messages.send.useMutation({
  onSuccess: () => {
    setNewMessage("");
    toast.success("Message sent!");
    // Use router.refresh() instead of window.location.reload()
  },
  onError: (e) => toast.error(e.message || "Failed to send message"),
});

const addInternalNote = api.support.superAdmin.addInternalNote.useMutation({
  onSuccess: () => {
    setNewInternalNote("");
    toast.success("Internal note added!");
    // Use router.refresh() instead of window.location.reload()
  },
  onError: (e) => toast.error(e.message || "Failed to add note"),
});

const updateTicket = api.support.tickets.update.useMutation({
  onSuccess: () => {
    toast.success("Ticket updated successfully!");
    // Use router.refresh() instead of window.location.reload()
  },
  onError: (e) => toast.error(e.message || "Failed to update ticket"),
});
```

#### 2. State Management Section
All state variables and refs declared consistently:

```typescript
const [ticket, setTicket] = useState<Ticket | null>(null);
const [newMessage, setNewMessage] = useState("");
const [newInternalNote, setNewInternalNote] = useState("");
const [activeTab, setActiveTab] = useState("chat");
const messagesEndRef = useRef<HTMLDivElement>(null);
const textareaRef = useRef<HTMLTextAreaElement>(null);
const noteTextareaRef = useRef<HTMLTextAreaElement>(null);
```

#### 3. Effect Management Section
All useEffect hooks organized and optimized:

```typescript
// Scroll to bottom effect
useEffect(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, [ticket?.messages]);

// Textarea auto-resize effects
useEffect(() => {
  const t = textareaRef.current;
  if (t) {
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight, 120)}px`;
  }
}, [newMessage]);

useEffect(() => {
  const t = noteTextareaRef.current;
  if (t) {
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight, 120)}px`;
  }
}, [newInternalNote]);

// Ticket data processing effect
useEffect(() => {
  if (ticketData?.data) {
    // Process and format ticket data
    setTicket(formatTicketData(ticketData.data));
  }
}, [ticketData]);

// Error handling effect
useEffect(() => {
  if (error) {
    toast.error("Failed to load ticket");
  }
}, [error]);
```

### Data Processing Functions

#### 1. Ticket Data Formatter
Extract ticket formatting logic into a separate function:

```typescript
const formatTicketData = (data: any): Ticket => {
  return {
    id: data.id,
    subject: data.subject,
    status: data.status as Ticket["status"],
    priority: data.priority as Ticket["priority"],
    createdAt: data.createdAt.toString(),
    updatedAt: data.updatedAt.toString(),
    createdBy: {
      id: data.createdByUser?.id || "unknown",
      name: data.createdByUser?.name || "Unknown",
      imageUrl: data.createdByUser?.imageUrl || undefined,
      role: Array.isArray(data.createdByUser?.platformRoles)
        ? data.createdByUser.platformRoles.join(", ")
        : data.createdByUser?.platformRoles?.toString() || "User",
      email: data.createdByUser?.email || "unknown@example.com",
    },
    messages: data.messages.map((m: any) => ({
      id: m.id,
      content: m.content,
      senderId: m.senderId,
      senderName: m.sender?.name || m.sender?.email || m.sender?.platformRoles?.join(", ") || "Unknown",
      senderImageUrl: m.sender?.imageUrl || undefined,
      createdAt: m.createdAt.toString(),
      messageType: "TEXT",
    })),
    internalNotes: Array.isArray(data.internalNotes)
      ? data.internalNotes.map((n: any) => ({
          id: n.id,
          content: n.content,
          authorId: n.authorId,
          authorName: n.authorName,
          createdAt: n.createdAt.toString(),
        }))
      : [],
  };
};
```

### Event Handlers

#### 1. Message Handling
```typescript
const handleSendMessage = useCallback((e: React.FormEvent) => {
  e.preventDefault();
  if (!newMessage.trim() || sendMessage.isPending) return;
  sendMessage.mutate({ ticketId, content: newMessage.trim() });
}, [newMessage, sendMessage, ticketId]);

const handleAddInternalNote = useCallback((e: React.FormEvent) => {
  e.preventDefault();
  if (!newInternalNote.trim() || addInternalNote.isPending) return;
  addInternalNote.mutate({ ticketId, content: newInternalNote.trim() });
}, [newInternalNote, addInternalNote, ticketId]);

const handleStatusChange = useCallback((newStatus: TicketStatus) => {
  if (updateTicket.isPending) return;
  updateTicket.mutate({ ticketId, status: newStatus });
}, [updateTicket, ticketId]);
```

## Error Handling

### 1. Loading States
Implement comprehensive loading state management:

```typescript
const isAnyMutationPending = sendMessage.isPending || addInternalNote.isPending || updateTicket.isPending;

// Use in UI components
<Button 
  disabled={!newMessage.trim() || isAnyMutationPending || ticket?.status === "CLOSED"}
  // ... other props
>
```

### 2. Error Boundaries
Wrap the component in an error boundary to catch any remaining issues:

```typescript
// In parent component or layout
<ErrorBoundary fallback={<TicketErrorFallback />}>
  <SuperAdminTicketClient ticketId={ticketId} />
</ErrorBoundary>
```

### 3. Graceful Degradation
Handle edge cases gracefully:

```typescript
// Safe data access patterns
const messageCount = ticket?.messages?.length ?? 0;
const notesCount = ticket?.internalNotes?.length ?? 0;
const ticketStatus = ticket?.status ?? "OPEN";
```

## Data Models

### Enhanced Type Safety
Improve type definitions to prevent runtime errors:

```typescript
interface TicketData {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: Date | string;
  updatedAt: Date | string;
  createdByUser?: {
    id: string;
    name: string;
    email: string;
    imageUrl?: string;
    platformRoles?: string[] | string;
  };
  messages: MessageData[];
  internalNotes?: InternalNoteData[];
}

interface MessageData {
  id: string;
  content: string;
  senderId: string;
  createdAt: Date | string;
  sender?: {
    name?: string;
    email?: string;
    imageUrl?: string;
    platformRoles?: string[] | string;
  };
}
```

## Performance Optimizations

### 1. Memoization
Use React.memo and useMemo for expensive operations:

```typescript
const formattedTicket = useMemo(() => {
  return ticketData?.data ? formatTicketData(ticketData.data) : null;
}, [ticketData?.data]);

const messageComponents = useMemo(() => {
  return ticket?.messages.map((message) => (
    <MessageItem key={message.id} message={message} />
  ));
}, [ticket?.messages]);
```

### 2. Callback Optimization
Use useCallback for event handlers to prevent unnecessary re-renders:

```typescript
const scrollToBottom = useCallback(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, []);
```

### 3. Conditional Rendering Optimization
Optimize conditional rendering to reduce component tree changes:

```typescript
// Instead of conditional components, use conditional content
<div className="message-container">
  {isLoading ? (
    <LoadingSpinner />
  ) : error ? (
    <ErrorMessage error={error} />
  ) : ticket ? (
    <TicketContent ticket={ticket} />
  ) : (
    <NotFoundMessage />
  )}
</div>
```

## Testing Strategy

### 1. Hook Testing
Test that hooks are called consistently:

```typescript
describe('SuperAdminTicketClient Hooks', () => {
  it('should call all hooks in the same order on every render', () => {
    const { rerender } = render(<SuperAdminTicketClient ticketId="test" />);
    const initialHookCount = getHookCallCount();
    
    rerender(<SuperAdminTicketClient ticketId="test" />);
    const rerenderHookCount = getHookCallCount();
    
    expect(initialHookCount).toBe(rerenderHookCount);
  });
});
```

### 2. Error Handling Testing
Test error scenarios:

```typescript
describe('Error Handling', () => {
  it('should handle ticket loading errors gracefully', () => {
    mockTicketQuery.mockReturnValue({ error: new Error('Failed to load') });
    render(<SuperAdminTicketClient ticketId="test" />);
    expect(screen.getByText(/failed to load ticket/i)).toBeInTheDocument();
  });
});
```

### 3. Mutation Testing
Test mutation behavior:

```typescript
describe('Mutations', () => {
  it('should handle message sending correctly', async () => {
    const mockMutate = jest.fn();
    mockSendMessage.mockReturnValue({ mutate: mockMutate, isPending: false });
    
    render(<SuperAdminTicketClient ticketId="test" />);
    fireEvent.click(screen.getByRole('button', { name: /send/i }));
    
    expect(mockMutate).toHaveBeenCalled();
  });
});
```

## Migration Strategy

### 1. Gradual Refactoring
1. Move all hook declarations to the top
2. Extract data processing logic
3. Optimize event handlers
4. Add comprehensive error handling
5. Implement performance optimizations

### 2. Testing Approach
1. Add tests for current functionality
2. Refactor component incrementally
3. Verify tests pass after each change
4. Add new tests for improved functionality

### 3. Rollback Plan
Keep the original component as a backup until the new version is fully tested and deployed successfully.

## Security Considerations

### 1. Input Validation
Ensure all user inputs are properly validated:

```typescript
const handleSendMessage = useCallback((e: React.FormEvent) => {
  e.preventDefault();
  const trimmedMessage = newMessage.trim();
  if (!trimmedMessage || trimmedMessage.length > 5000) return;
  sendMessage.mutate({ ticketId, content: trimmedMessage });
}, [newMessage, sendMessage, ticketId]);
```

### 2. XSS Prevention
Ensure message content is properly sanitized when displayed.

### 3. Access Control
Verify that only super admins can access this component through proper route protection.