# Support Service UI Fixes Design Document

## Overview

The support service has functional core features for ticket raising and chat support, but suffers from several critical user experience and technical issues that significantly impact usability. This design addresses four main problem areas:

1. **Super Admin Message Refresh Issue**: Super admin messages require manual refresh while other participants see real-time updates
2. **File Upload Visibility Problems**: Uploaded files are not properly visible to super admins
3. **Poor Chat UI Layout**: All messages appear on one side instead of proper sender/receiver alignment
4. **UI Degradation**: Chat interface shifts and degrades after multiple messages

The solution involves implementing real-time updates, fixing message alignment, improving file handling, and stabilizing the chat layout.

## Architecture

### Current Problem Analysis

```mermaid
graph TD
    A[Super Admin Sends Message] --> B[Message Stored in DB]
    B --> C[router.refresh() Called]
    C --> D[Full Page Refresh Required]
    D --> E[Poor UX - Manual Refresh Needed]
    
    F[User Sends Message] --> G[Message Stored in DB]
    G --> H[Real-time Update Works]
    H --> I[Good UX - Auto Update]
    
    J[All Messages] --> K[Single Side Alignment]
    K --> L[Poor Chat UX]
    
    M[Multiple Messages] --> N[UI Layout Shifts]
    N --> O[Broken Interface]
```

### Proposed Solution Architecture

```mermaid
graph TD
    A[Message Sent] --> B[Store in Database]
    B --> C[Real-time Broadcast]
    C --> D[All Participants Updated]
    D --> E[Consistent UX]
    
    F[Message Display] --> G{Sender Check}
    G -->|Current User| H[Right Side Alignment]
    G -->|Other User| I[Left Side Alignment]
    H --> J[Proper Chat Layout]
    I --> J
    
    K[File Upload] --> L[Store with Metadata]
    L --> M[Display with Preview]
    M --> N[Download/View Options]
    
    O[Chat Container] --> P[Fixed Height Layout]
    P --> Q[Scroll Management]
    Q --> R[Stable UI]
```

## Components and Interfaces

### 1. Real-Time Message System

#### WebSocket/Server-Sent Events Integration
Replace the current `router.refresh()` approach with real-time updates:

```typescript
// Real-time message hook
const useRealTimeMessages = (ticketId: string) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const utils = api.useUtils();

  useEffect(() => {
    // Subscribe to real-time updates
    const eventSource = new EventSource(`/api/tickets/${ticketId}/stream`);
    
    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'NEW_MESSAGE') {
        setMessages(prev => [...prev, data.message]);
        // Invalidate and refetch to ensure consistency
        utils.support.tickets.getById.invalidate({ ticketId });
      }
    };

    return () => eventSource.close();
  }, [ticketId, utils]);

  return messages;
};
```

#### Enhanced Message Mutation
Update the message sending to trigger real-time updates:

```typescript
const sendMessage = api.support.messages.send.useMutation({
  onSuccess: (data) => {
    setNewMessage("");
    toast.success("Message sent!");
    // Remove router.refresh() - real-time updates handle this
    // Optimistically update UI
    setMessages(prev => [...prev, data.data]);
  },
  onError: (e) => toast.error(e.message || "Failed to send message"),
});
```

### 2. Message Alignment System

#### Message Component Restructure
Create a proper message alignment system based on sender:

```typescript
interface MessageItemProps {
  message: Message;
  currentUserId: string;
  isSupport?: boolean;
}

const MessageItem: React.FC<MessageItemProps> = ({ message, currentUserId, isSupport }) => {
  const isOwnMessage = message.senderId === currentUserId;
  const isSuperAdmin = isSupport && isOwnMessage;
  
  return (
    <div className={`flex mb-4 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[70%] ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={message.senderImageUrl} />
          <AvatarFallback>
            {isSuperAdmin ? "SA" : isOwnMessage ? "You" : message.senderName?.[0] || "U"}
          </AvatarFallback>
        </Avatar>

        {/* Message Content */}
        <div className={`mx-3 ${isOwnMessage ? 'text-right' : 'text-left'}`}>
          <div className={`flex items-center space-x-2 mb-1 ${isOwnMessage ? 'flex-row-reverse space-x-reverse' : ''}`}>
            <span className="text-sm font-medium text-gray-900">
              {isOwnMessage ? 'You' : message.senderName}
            </span>
            <span className="text-xs text-gray-500">
              {format(new Date(message.createdAt), "p")}
            </span>
          </div>

          <div className={`rounded-lg px-4 py-2 ${
            isOwnMessage 
              ? isSuperAdmin 
                ? "bg-red-600 text-white" 
                : "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-900"
          }`}>
            <MessageContent message={message} />
          </div>
        </div>
      </div>
    </div>
  );
};
```

#### Message Content Component
Handle different message types including file attachments:

```typescript
const MessageContent: React.FC<{ message: Message }> = ({ message }) => {
  if (message.messageType === MessageType.ATTACHMENT) {
    return <FileAttachmentDisplay message={message} />;
  }
  
  if (message.messageType === MessageType.SYSTEM) {
    return (
      <div className="text-center text-sm text-gray-600 italic">
        {message.content}
      </div>
    );
  }

  return (
    <p className="text-sm whitespace-pre-wrap break-words">
      {message.content}
    </p>
  );
};
```

### 3. File Upload and Display System

#### File Attachment Component
Create a proper file display component:

```typescript
interface FileAttachmentDisplayProps {
  message: Message;
}

const FileAttachmentDisplay: React.FC<FileAttachmentDisplayProps> = ({ message }) => {
  const attachments = message.attachments || [];
  
  return (
    <div className="space-y-2">
      {message.content && (
        <p className="text-sm whitespace-pre-wrap break-words mb-2">
          {message.content}
        </p>
      )}
      
      {attachments.map((attachment) => (
        <div key={attachment.id} className="border rounded-lg p-3 bg-white/10">
          <div className="flex items-center space-x-3">
            <FileIcon mimeType={attachment.mimeType} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {attachment.fileName}
              </p>
              <p className="text-xs opacity-75">
                {formatFileSize(attachment.fileSize)}
              </p>
            </div>
            <div className="flex space-x-2">
              {isImageFile(attachment.mimeType) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => openImagePreview(attachment.fileUrl)}
                >
                  <Eye className="w-4 h-4" />
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => downloadFile(attachment.fileUrl, attachment.fileName)}
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
```

#### File Upload Integration
Enhance the message input to support file uploads:

```typescript
const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, disabled }) => {
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (files: FileList) => {
    const validFiles = Array.from(files).filter(file => {
      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`File ${file.name} is too large (max 10MB)`);
        return false;
      }
      return true;
    });
    
    setAttachments(prev => [...prev, ...validFiles]);
  };

  const handleSend = async () => {
    if (!message.trim() && attachments.length === 0) return;
    
    let uploadedAttachments = [];
    
    if (attachments.length > 0) {
      // Upload files first
      uploadedAttachments = await uploadFiles(attachments);
    }
    
    onSendMessage({
      content: message.trim(),
      attachments: uploadedAttachments,
    });
    
    setMessage("");
    setAttachments([]);
  };

  return (
    <div className="border-t p-4 space-y-3">
      {/* File Attachments Preview */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((file, index) => (
            <div key={index} className="flex items-center space-x-2 bg-gray-100 rounded-lg px-3 py-2">
              <FileIcon mimeType={file.type} />
              <span className="text-sm truncate max-w-32">{file.name}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setAttachments(prev => prev.filter((_, i) => i !== index))}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
      
      {/* Message Input */}
      <div className="flex space-x-2">
        <Textarea
          placeholder="Type your message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="flex-1 min-h-[40px] max-h-[120px] resize-none"
          disabled={disabled}
        />
        
        <div className="flex flex-col space-y-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          
          <Button
            onClick={handleSend}
            disabled={disabled || (!message.trim() && attachments.length === 0)}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
      
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
      />
    </div>
  );
};
```

### 4. Stable Chat Layout System

#### Fixed Height Chat Container
Implement a stable chat layout that doesn't shift:

```typescript
const ChatContainer: React.FC<ChatContainerProps> = ({ messages, onSendMessage }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

  // Smart scroll management
  const scrollToBottom = useCallback(() => {
    if (shouldAutoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [shouldAutoScroll]);

  // Check if user is near bottom
  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShouldAutoScroll(isNearBottom);
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  return (
    <Card className="flex flex-col h-[600px]"> {/* Fixed height */}
      <CardHeader className="flex-shrink-0 border-b">
        <CardTitle>Customer Conversation</CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        {/* Messages Area - Fixed height with scroll */}
        <ScrollArea 
          ref={containerRef}
          className="flex-1 px-6"
          onScrollCapture={handleScroll}
        >
          <div className="py-4 space-y-4">
            {messages.map((message) => (
              <MessageItem
                key={message.id}
                message={message}
                currentUserId={currentUserId}
                isSupport={isSupport}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area - Fixed at bottom */}
        <div className="flex-shrink-0">
          <MessageInput
            onSendMessage={onSendMessage}
            disabled={isLoading || ticketStatus === "CLOSED"}
          />
        </div>
      </CardContent>
    </Card>
  );
};
```

### 5. Enhanced User Experience Features

#### Typing Indicators
Add typing indicators for better real-time communication:

```typescript
const useTypingIndicator = (ticketId: string) => {
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const sendTypingIndicator = useCallback(() => {
    // Send typing indicator to server
    fetch(`/api/tickets/${ticketId}/typing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ typing: true }),
    });

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing indicator after 3 seconds
    typingTimeoutRef.current = setTimeout(() => {
      fetch(`/api/tickets/${ticketId}/typing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ typing: false }),
      });
    }, 3000);
  }, [ticketId]);

  return { typingUsers, sendTypingIndicator };
};
```

#### Message Status Indicators
Add delivery and read status indicators:

```typescript
const MessageStatus: React.FC<{ message: Message; isOwnMessage: boolean }> = ({ 
  message, 
  isOwnMessage 
}) => {
  if (!isOwnMessage) return null;

  return (
    <div className="flex items-center space-x-1 mt-1">
      {message.status === 'sending' && (
        <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
      )}
      {message.status === 'sent' && (
        <Check className="w-3 h-3 text-gray-400" />
      )}
      {message.status === 'delivered' && (
        <CheckCheck className="w-3 h-3 text-gray-400" />
      )}
      {message.status === 'read' && (
        <CheckCheck className="w-3 h-3 text-blue-500" />
      )}
    </div>
  );
};
```

## Data Models

### Enhanced Message Interface
Update the message interface to support new features:

```typescript
interface EnhancedMessage extends Message {
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  attachments?: MessageAttachment[];
  replyTo?: Message;
  reactions?: MessageReaction[];
  editedAt?: string;
  editedBy?: string;
}

interface MessageAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  thumbnailUrl?: string;
}

interface MessageReaction {
  id: string;
  emoji: string;
  userId: string;
  userName: string;
  createdAt: string;
}
```

### Real-Time Event Types
Define event types for real-time communication:

```typescript
interface RealTimeEvent {
  type: 'NEW_MESSAGE' | 'MESSAGE_UPDATED' | 'MESSAGE_DELETED' | 'TYPING' | 'USER_JOINED' | 'USER_LEFT';
  ticketId: string;
  userId: string;
  data: any;
  timestamp: string;
}

interface TypingEvent extends RealTimeEvent {
  type: 'TYPING';
  data: {
    isTyping: boolean;
    userName: string;
  };
}

interface MessageEvent extends RealTimeEvent {
  type: 'NEW_MESSAGE';
  data: {
    message: EnhancedMessage;
  };
}
```

## Error Handling

### Connection Management
Implement robust connection handling for real-time features:

```typescript
const useRealTimeConnection = (ticketId: string) => {
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('connecting');
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 5;

  const connect = useCallback(() => {
    const eventSource = new EventSource(`/api/tickets/${ticketId}/stream`);
    
    eventSource.onopen = () => {
      setConnectionStatus('connected');
      setRetryCount(0);
    };

    eventSource.onerror = () => {
      setConnectionStatus('error');
      eventSource.close();
      
      // Retry connection with exponential backoff
      if (retryCount < maxRetries) {
        const delay = Math.pow(2, retryCount) * 1000;
        setTimeout(() => {
          setRetryCount(prev => prev + 1);
          connect();
        }, delay);
      }
    };

    return eventSource;
  }, [ticketId, retryCount, maxRetries]);

  return { connectionStatus, connect };
};
```

### Offline Support
Handle offline scenarios gracefully:

```typescript
const useOfflineSupport = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [queuedMessages, setQueuedMessages] = useState<Message[]>([]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Send queued messages
      queuedMessages.forEach(message => {
        // Send message
      });
      setQueuedMessages([]);
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [queuedMessages]);

  return { isOnline, queuedMessages, setQueuedMessages };
};
```

## Performance Optimizations

### Message Virtualization
For tickets with many messages, implement virtualization:

```typescript
const VirtualizedMessageList: React.FC<{ messages: Message[] }> = ({ messages }) => {
  const parentRef = useRef<HTMLDivElement>(null);
  
  const rowVirtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 100, // Estimated message height
    overscan: 5,
  });

  return (
    <div ref={parentRef} className="h-full overflow-auto">
      <div
        style={{
          height: `${rowVirtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualItem) => (
          <div
            key={virtualItem.key}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: `${virtualItem.size}px`,
              transform: `translateY(${virtualItem.start}px)`,
            }}
          >
            <MessageItem message={messages[virtualItem.index]} />
          </div>
        ))}
      </div>
    </div>
  );
};
```

### Optimistic Updates
Implement optimistic updates for better perceived performance:

```typescript
const useOptimisticMessages = (initialMessages: Message[]) => {
  const [messages, setMessages] = useState(initialMessages);
  const [optimisticMessages, setOptimisticMessages] = useState<Message[]>([]);

  const addOptimisticMessage = useCallback((message: Partial<Message>) => {
    const optimisticMsg: Message = {
      id: `temp-${Date.now()}`,
      status: 'sending',
      createdAt: new Date().toISOString(),
      ...message,
    } as Message;

    setOptimisticMessages(prev => [...prev, optimisticMsg]);
    return optimisticMsg.id;
  }, []);

  const confirmMessage = useCallback((tempId: string, confirmedMessage: Message) => {
    setOptimisticMessages(prev => prev.filter(msg => msg.id !== tempId));
    setMessages(prev => [...prev, confirmedMessage]);
  }, []);

  const allMessages = useMemo(() => {
    return [...messages, ...optimisticMessages].sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [messages, optimisticMessages]);

  return { allMessages, addOptimisticMessage, confirmMessage };
};
```

## Testing Strategy

### Component Testing
Test message alignment and file display:

```typescript
describe('MessageItem', () => {
  it('should align own messages to the right', () => {
    render(
      <MessageItem 
        message={mockMessage} 
        currentUserId="user1" 
        isSupport={false}
      />
    );
    
    expect(screen.getByTestId('message-container')).toHaveClass('justify-end');
  });

  it('should align other messages to the left', () => {
    render(
      <MessageItem 
        message={mockMessage} 
        currentUserId="user2" 
        isSupport={false}
      />
    );
    
    expect(screen.getByTestId('message-container')).toHaveClass('justify-start');
  });

  it('should display file attachments correctly', () => {
    const messageWithFile = {
      ...mockMessage,
      messageType: MessageType.ATTACHMENT,
      attachments: [mockAttachment],
    };
    
    render(<MessageItem message={messageWithFile} currentUserId="user1" />);
    
    expect(screen.getByText(mockAttachment.fileName)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download/i })).toBeInTheDocument();
  });
});
```

### Real-Time Testing
Test real-time functionality:

```typescript
describe('Real-time messaging', () => {
  it('should update messages in real-time', async () => {
    const mockEventSource = new MockEventSource();
    global.EventSource = jest.fn(() => mockEventSource);
    
    render(<ChatContainer ticketId="ticket1" />);
    
    // Simulate new message event
    mockEventSource.simulateMessage({
      type: 'NEW_MESSAGE',
      data: { message: mockMessage },
    });
    
    await waitFor(() => {
      expect(screen.getByText(mockMessage.content)).toBeInTheDocument();
    });
  });
});
```

### Integration Testing
Test the complete message flow:

```typescript
describe('Message sending flow', () => {
  it('should send message and update UI', async () => {
    const mockMutation = jest.fn().mockResolvedValue({ data: mockMessage });
    
    render(<SuperAdminTicketClient ticketId="ticket1" />);
    
    const input = screen.getByPlaceholderText(/type your message/i);
    const sendButton = screen.getByRole('button', { name: /send/i });
    
    fireEvent.change(input, { target: { value: 'Test message' } });
    fireEvent.click(sendButton);
    
    await waitFor(() => {
      expect(mockMutation).toHaveBeenCalledWith({
        ticketId: 'ticket1',
        content: 'Test message',
      });
    });
  });
});
```

## Security Considerations

### File Upload Security
Implement secure file handling:

```typescript
const validateFile = (file: File): boolean => {
  // Check file size (10MB limit)
  if (file.size > 10 * 1024 * 1024) {
    return false;
  }

  // Check file type whitelist
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf', 'text/plain', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  if (!allowedTypes.includes(file.type)) {
    return false;
  }

  return true;
};
```

### Real-Time Security
Ensure secure real-time connections:

```typescript
const authenticateEventSource = (ticketId: string) => {
  // Include authentication token in EventSource URL
  const token = getAuthToken();
  return new EventSource(`/api/tickets/${ticketId}/stream?token=${token}`);
};
```

## Migration Strategy

### Phase 1: Real-Time Updates
1. Implement Server-Sent Events endpoint
2. Replace router.refresh() with real-time updates
3. Test super admin message synchronization

### Phase 2: Message Alignment
1. Update MessageItem component with proper alignment
2. Test sender/receiver positioning
3. Verify visual consistency

### Phase 3: File Handling
1. Implement file upload component
2. Add file display and download functionality
3. Test file visibility for super admins

### Phase 4: Layout Stabilization
1. Implement fixed-height chat container
2. Add proper scroll management
3. Test UI stability with many messages

### Phase 5: Enhanced Features
1. Add typing indicators
2. Implement message status indicators
3. Add offline support and error handling

Each phase should be thoroughly tested before proceeding to the next to ensure stability and functionality.