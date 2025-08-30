# Support System Comprehensive Fixes Design Document

## Overview

The support system requires a comprehensive overhaul to address critical issues affecting user experience across all role-based portals. The main problems identified are:

1. **Message Alignment Issues**: All messages appear on one side instead of proper sender/receiver alignment
2. **File Upload Visibility**: Super admins cannot see files uploaded by users
3. **Real-Time Communication Problems**: Super admin messages require manual refresh while other users see real-time updates
4. **UI Inconsistency**: Different styling and behavior across role portals (super admin, admin, staff, member)
5. **Code Redundancy**: Unused components, functions, and duplicate code affecting maintainability
6. **Role-Based Styling**: Messages need proper role-based visual distinction

The solution involves restructuring the chat components, implementing consistent real-time updates, standardizing UI across portals, and cleaning up the codebase.

## Architecture

### Current Problem Analysis

```mermaid
graph TD
    A[Current Issues] --> B[Message Alignment]
    A --> C[File Visibility]
    A --> D[Real-Time Updates]
    A --> E[UI Inconsistency]
    A --> F[Code Redundancy]
    
    B --> B1[All messages on one side]
    B --> B2[No sender/receiver distinction]
    
    C --> C1[Files not visible to super admin]
    C --> C2[No download/preview options]
    
    D --> D1[Super admin needs manual refresh]
    D --> D2[Inconsistent real-time behavior]
    
    E --> E1[Different UI across portals]
    E --> E2[Inconsistent styling]
    
    F --> F1[Unused components]
    F --> F2[Duplicate code]
    F --> F3[Redundant functions]
```

### Proposed Solution Architecture

```mermaid
graph TD
    A[Unified Chat System] --> B[Message Alignment Engine]
    A --> C[File Management System]
    A --> D[Real-Time Communication]
    A --> E[Consistent UI Framework]
    A --> F[Clean Codebase]
    
    B --> B1[Sender-based alignment]
    B --> B2[Role-based styling]
    B --> B3[Consistent across portals]
    
    C --> C1[File upload with validation]
    C --> C2[Preview and download]
    C --> C3[Visibility for all authorized users]
    
    D --> D1[WebSocket/SSE for all users]
    D --> D2[Optimistic updates]
    D --> D3[Auto-reconnection]
    
    E --> E1[Shared components]
    E --> E2[Consistent styling]
    E --> E3[Unified user experience]
    
    F --> F1[Remove unused code]
    F --> F2[Consolidate duplicates]
    F --> F3[Optimize performance]
```

## Components and Interfaces

### 1. Enhanced Message System

#### Unified Message Component
Create a single, reusable message component that handles all role-based styling and alignment:

```typescript
interface EnhancedMessageProps {
  message: Message;
  currentUserId: string;
  currentUserRole: 'SUPERADMIN' | 'ADMIN' | 'STAFF' | 'MEMBER';
  isSupport?: boolean;
}

const EnhancedMessageItem: React.FC<EnhancedMessageProps> = ({ 
  message, 
  currentUserId, 
  currentUserRole,
  isSupport = false 
}) => {
  // Determine if this is the current user's message
  const isOwnMessage = message.senderId === currentUserId;
  
  // Determine message styling based on sender role
  const getSenderRole = () => {
    if (message.senderRole === 'SUPERADMIN') return 'Support';
    return message.senderRole;
  };
  
  const getMessageStyling = () => {
    if (isOwnMessage) {
      // Current user's messages - right side
      switch (currentUserRole) {
        case 'SUPERADMIN':
          return {
            alignment: 'justify-end',
            bgColor: 'bg-red-600 text-white',
            label: 'Support'
          };
        case 'ADMIN':
          return {
            alignment: 'justify-end',
            bgColor: 'bg-blue-600 text-white',
            label: 'Admin'
          };
        case 'STAFF':
          return {
            alignment: 'justify-end',
            bgColor: 'bg-green-600 text-white',
            label: 'Staff'
          };
        case 'MEMBER':
          return {
            alignment: 'justify-end',
            bgColor: 'bg-purple-600 text-white',
            label: 'Member'
          };
      }
    } else {
      // Other user's messages - left side
      return {
        alignment: 'justify-start',
        bgColor: 'bg-gray-100 text-gray-900',
        label: getSenderRole()
      };
    }
  };

  const styling = getMessageStyling();

  return (
    <div className={`flex mb-4 ${styling.alignment}`}>
      <div className={`flex max-w-[70%] ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={message.senderImageUrl} />
          <AvatarFallback>
            {isOwnMessage ? "You" : message.senderName?.[0] || "U"}
          </AvatarFallback>
        </Avatar>

        <div className={`mx-3 ${isOwnMessage ? 'text-right' : 'text-left'}`}>
          <div className={`flex items-center space-x-2 mb-1 ${isOwnMessage ? 'flex-row-reverse space-x-reverse' : ''}`}>
            <span className="text-sm font-medium text-gray-900">
              {isOwnMessage ? 'You' : message.senderName}
            </span>
            <Badge variant="secondary" className="text-xs">
              {styling.label}
            </Badge>
            <span className="text-xs text-gray-500">
              {format(new Date(message.createdAt), "p")}
            </span>
          </div>

          <div className={`rounded-lg px-4 py-2 ${styling.bgColor}`}>
            <MessageContent message={message} />
          </div>
        </div>
      </div>
    </div>
  );
};
```

#### Enhanced Message Content Component
Handle different message types including file attachments:

```typescript
const MessageContent: React.FC<{ message: Message }> = ({ message }) => {
  if (message.messageType === MessageType.ATTACHMENT) {
    return (
      <div>
        {message.content && (
          <p className="text-sm whitespace-pre-wrap break-words mb-2">
            {message.content}
          </p>
        )}
        <FileAttachmentDisplay attachments={message.attachments || []} />
      </div>
    );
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

### 2. Enhanced File Management System

#### File Attachment Display Component
Create a comprehensive file display system:

```typescript
interface FileAttachmentDisplayProps {
  attachments: MessageAttachment[];
  canDownload?: boolean;
}

const FileAttachmentDisplay: React.FC<FileAttachmentDisplayProps> = ({ 
  attachments, 
  canDownload = true 
}) => {
  const downloadFile = async (url: string, fileName: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      toast.error('Failed to download file');
    }
  };

  const openImagePreview = (url: string, fileName: string) => {
    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head><title>${fileName}</title></head>
          <body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#000;">
            <img src="${url}" style="max-width:100%;max-height:100vh;object-fit:contain;" alt="${fileName}">
          </body>
        </html>
      `);
    }
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <Image className="w-5 h-5 text-blue-500" />;
    if (mimeType.includes('pdf')) return <FileText className="w-5 h-5 text-red-500" />;
    if (mimeType.includes('word')) return <FileText className="w-5 h-5 text-blue-600" />;
    return <Paperclip className="w-5 h-5 text-gray-500" />;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-2">
      {attachments.map((attachment) => (
        <div key={attachment.id} className="border rounded-lg p-3 bg-white/10 backdrop-blur-sm">
          <div className="flex items-center space-x-3">
            {getFileIcon(attachment.mimeType)}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {attachment.fileName}
              </p>
              <p className="text-xs opacity-75">
                {formatFileSize(attachment.fileSize)} • {attachment.mimeType}
              </p>
            </div>
            {canDownload && (
              <div className="flex space-x-2">
                {attachment.mimeType.startsWith('image/') && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openImagePreview(attachment.fileUrl, attachment.fileName)}
                    className="h-8 w-8 p-0"
                    title="Preview image"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => downloadFile(attachment.fileUrl, attachment.fileName)}
                  className="h-8 w-8 p-0"
                  title="Download file"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
```

#### Enhanced File Upload Component
Improve the file upload system with better validation and preview:

```typescript
interface EnhancedFileUploadProps {
  onFilesSelected: (files: File[]) => void;
  maxFiles?: number;
  maxFileSize?: number; // in bytes
  allowedTypes?: string[];
  disabled?: boolean;
}

const EnhancedFileUpload: React.FC<EnhancedFileUploadProps> = ({
  onFilesSelected,
  maxFiles = 5,
  maxFileSize = 10 * 1024 * 1024, // 10MB
  allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf', 'text/plain', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ],
  disabled = false
}) => {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFiles = (files: FileList): File[] => {
    const validFiles: File[] = [];
    
    Array.from(files).forEach(file => {
      // Check file size
      if (file.size > maxFileSize) {
        toast.error(`File "${file.name}" is too large. Maximum size is ${formatFileSize(maxFileSize)}`);
        return;
      }

      // Check file type
      if (!allowedTypes.includes(file.type)) {
        toast.error(`File type "${file.type}" is not allowed`);
        return;
      }

      validFiles.push(file);
    });

    // Check total file count
    if (validFiles.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} files allowed`);
      return validFiles.slice(0, maxFiles);
    }

    return validFiles;
  };

  const handleFileSelect = (files: FileList) => {
    const validFiles = validateFiles(files);
    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files);
    }
  };

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors ${
        dragActive 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-300 hover:border-gray-400'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => !disabled && fileInputRef.current?.click()}
    >
      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
      <p className="text-sm text-gray-600 mb-1">
        Drop files here or click to select
      </p>
      <p className="text-xs text-gray-500">
        Max {maxFiles} files, {formatFileSize(maxFileSize)} each
      </p>
      
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
        accept={allowedTypes.join(',')}
        disabled={disabled}
      />
    </div>
  );
};
```

### 3. Real-Time Communication System

#### WebSocket/Server-Sent Events Implementation
Replace the current refresh-based system with real-time updates:

```typescript
interface RealTimeMessage {
  type: 'NEW_MESSAGE' | 'MESSAGE_UPDATED' | 'MESSAGE_DELETED' | 'TYPING' | 'USER_JOINED' | 'USER_LEFT';
  ticketId: string;
  userId: string;
  data: any;
  timestamp: string;
}

const useRealTimeMessages = (ticketId: string, currentUserId: string) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('connecting');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const utils = api.useUtils();

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let retryCount = 0;
    const maxRetries = 5;

    const connect = () => {
      try {
        eventSource = new EventSource(`/api/support/tickets/${ticketId}/stream`);
        
        eventSource.onopen = () => {
          setConnectionStatus('connected');
          retryCount = 0;
        };

        eventSource.onmessage = (event) => {
          try {
            const data: RealTimeMessage = JSON.parse(event.data);
            
            switch (data.type) {
              case 'NEW_MESSAGE':
                setMessages(prev => {
                  const exists = prev.find(m => m.id === data.data.message.id);
                  if (exists) return prev;
                  return [...prev, data.data.message].sort((a, b) => 
                    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                  );
                });
                // Invalidate queries to ensure consistency
                utils.support.tickets.getById.invalidate({ ticketId });
                break;
                
              case 'TYPING':
                setTypingUsers(prev => {
                  if (data.data.isTyping) {
                    return prev.includes(data.userId) ? prev : [...prev, data.userId];
                  } else {
                    return prev.filter(id => id !== data.userId);
                  }
                });
                break;
                
              case 'MESSAGE_UPDATED':
                setMessages(prev => prev.map(m => 
                  m.id === data.data.message.id ? data.data.message : m
                ));
                break;
                
              case 'MESSAGE_DELETED':
                setMessages(prev => prev.filter(m => m.id !== data.data.messageId));
                break;
            }
          } catch (error) {
            console.error('Error parsing real-time message:', error);
          }
        };

        eventSource.onerror = () => {
          setConnectionStatus('error');
          eventSource?.close();
          
          // Retry connection with exponential backoff
          if (retryCount < maxRetries) {
            const delay = Math.pow(2, retryCount) * 1000;
            setTimeout(() => {
              retryCount++;
              setConnectionStatus('connecting');
              connect();
            }, delay);
          } else {
            setConnectionStatus('disconnected');
          }
        };
      } catch (error) {
        console.error('Error creating EventSource:', error);
        setConnectionStatus('error');
      }
    };

    connect();

    return () => {
      eventSource?.close();
    };
  }, [ticketId, utils]);

  const sendTypingIndicator = useCallback((isTyping: boolean) => {
    fetch(`/api/support/tickets/${ticketId}/typing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isTyping, userId: currentUserId }),
    }).catch(console.error);
  }, [ticketId, currentUserId]);

  return {
    messages,
    setMessages,
    connectionStatus,
    typingUsers,
    sendTypingIndicator
  };
};
```

#### Optimistic Updates Hook
Implement optimistic updates for better perceived performance:

```typescript
const useOptimisticMessages = (initialMessages: Message[] = []) => {
  const [serverMessages, setServerMessages] = useState<Message[]>(initialMessages);
  const [optimisticMessages, setOptimisticMessages] = useState<Message[]>([]);
  const [failedMessages, setFailedMessages] = useState<Set<string>>(new Set());

  const addOptimisticMessage = useCallback((
    message: Partial<Message>, 
    currentUserId: string, 
    currentUserName: string,
    currentUserRole: string
  ) => {
    const optimisticMsg: Message = {
      id: `temp-${Date.now()}-${Math.random()}`,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: currentUserRole,
      createdAt: new Date().toISOString(),
      messageType: MessageType.TEXT,
      status: 'sending',
      ...message,
    } as Message;

    setOptimisticMessages(prev => [...prev, optimisticMsg]);
    return optimisticMsg.id;
  }, []);

  const confirmMessage = useCallback((tempId: string, confirmedMessage: Message) => {
    setOptimisticMessages(prev => prev.filter(msg => msg.id !== tempId));
    setServerMessages(prev => {
      const exists = prev.find(m => m.id === confirmedMessage.id);
      if (exists) return prev;
      return [...prev, confirmedMessage].sort((a, b) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });
    setFailedMessages(prev => {
      const newSet = new Set(prev);
      newSet.delete(tempId);
      return newSet;
    });
  }, []);

  const failMessage = useCallback((tempId: string) => {
    setOptimisticMessages(prev => 
      prev.map(msg => 
        msg.id === tempId 
          ? { ...msg, status: 'failed' as const }
          : msg
      )
    );
    setFailedMessages(prev => new Set(prev).add(tempId));
  }, []);

  const retryMessage = useCallback((tempId: string, retryFn: () => Promise<void>) => {
    setOptimisticMessages(prev => 
      prev.map(msg => 
        msg.id === tempId 
          ? { ...msg, status: 'sending' as const }
          : msg
      )
    );
    setFailedMessages(prev => {
      const newSet = new Set(prev);
      newSet.delete(tempId);
      return newSet;
    });
    return retryFn();
  }, []);

  const updateServerMessages = useCallback((newMessages: Message[]) => {
    setServerMessages(newMessages);
  }, []);

  const allMessages = useMemo(() => {
    return [...serverMessages, ...optimisticMessages].sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [serverMessages, optimisticMessages]);

  return { 
    allMessages, 
    addOptimisticMessage, 
    confirmMessage, 
    failMessage, 
    retryMessage,
    updateServerMessages,
    failedMessages
  };
};
```

### 4. Unified Chat Container

#### Standardized Chat Interface
Create a single chat interface that works across all portals:

```typescript
interface UnifiedChatInterfaceProps {
  ticketId: string;
  currentUser: {
    id: string;
    name: string;
    email: string;
    imageUrl?: string;
    role: 'SUPERADMIN' | 'ADMIN' | 'STAFF' | 'MEMBER';
  };
  dashboardContext: string;
  gymId?: string;
  className?: string;
}

const UnifiedChatInterface: React.FC<UnifiedChatInterfaceProps> = ({
  ticketId,
  currentUser,
  dashboardContext,
  gymId,
  className = ""
}) => {
  const [newMessage, setNewMessage] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  // Use real-time messages hook
  const {
    messages: realTimeMessages,
    connectionStatus,
    typingUsers,
    sendTypingIndicator
  } = useRealTimeMessages(ticketId, currentUser.id);

  // Use optimistic updates
  const {
    allMessages,
    addOptimisticMessage,
    confirmMessage,
    failMessage,
    retryMessage,
    updateServerMessages,
    failedMessages
  } = useOptimisticMessages(realTimeMessages);

  // Fetch initial ticket data
  const {
    data: ticketData,
    isLoading,
    error
  } = api.support.tickets.getById.useQuery({ ticketId });

  // Send message mutation
  const sendMessageMutation = api.support.messages.send.useMutation({
    onSuccess: (data) => {
      toast.success("Message sent!");
      // Real-time updates will handle the UI update
    },
    onError: (error) => {
      toast.error(error.message || "Failed to send message");
    },
  });

  // Handle message sending
  const handleSendMessage = useCallback(async (messageData: {
    content: string;
    attachments?: MessageAttachment[];
  }) => {
    if (!messageData.content.trim() && !messageData.attachments?.length) return;
    if (sendMessageMutation.isPending) return;

    // Add optimistic message
    const tempId = addOptimisticMessage(
      {
        content: messageData.content,
        attachments: messageData.attachments,
        messageType: messageData.attachments?.length ? MessageType.ATTACHMENT : MessageType.TEXT,
      },
      currentUser.id,
      currentUser.name,
      currentUser.role
    );

    try {
      const result = await sendMessageMutation.mutateAsync({
        ticketId,
        content: messageData.content,
        attachments: messageData.attachments,
      });

      // Confirm the optimistic message
      confirmMessage(tempId, result.data);
    } catch (error) {
      // Mark message as failed
      failMessage(tempId);
    }
  }, [
    sendMessageMutation,
    ticketId,
    addOptimisticMessage,
    confirmMessage,
    failMessage,
    currentUser
  ]);

  // Handle file upload
  const handleFileUpload = async (files: File[]): Promise<MessageAttachment[]> => {
    setIsUploading(true);
    try {
      // Upload files to your storage service
      const uploadPromises = files.map(async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('ticketId', ticketId);

        const response = await fetch('/api/support/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Failed to upload ${file.name}`);
        }

        const result = await response.json();
        return {
          fileName: file.name,
          fileUrl: result.url,
          fileSize: file.size,
          mimeType: file.type,
        };
      });

      return await Promise.all(uploadPromises);
    } catch (error) {
      toast.error('Failed to upload files');
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  // Handle typing indicator
  const handleTyping = useCallback(() => {
    sendTypingIndicator(true);
    
    // Clear typing indicator after 3 seconds
    const timer = setTimeout(() => {
      sendTypingIndicator(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [sendTypingIndicator]);

  if (isLoading) {
    return <ChatLoadingSkeleton />;
  }

  if (error || !ticketData?.data) {
    return <ChatErrorState error={error} onRetry={() => window.location.reload()} />;
  }

  const ticket = ticketData.data;
  const isTicketClosed = ticket.status === 'CLOSED';

  return (
    <Card className={`h-[600px] flex flex-col ${className}`}>
      {/* Chat Header */}
      <CardHeader className="flex-shrink-0 border-b">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">{ticket.subject}</CardTitle>
            <p className="text-sm text-gray-600">
              Ticket #{ticket.ticketNumber} • {ticket.status}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <ConnectionStatus status={connectionStatus} />
            {typingUsers.length > 0 && (
              <TypingIndicator users={typingUsers} />
            )}
          </div>
        </div>
      </CardHeader>

      {/* Messages Area */}
      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden"></CardContent>   <ScrollArea className="flex-1 px-6">
          <div className="py-4 space-y-4">
            {allMessages.length === 0 ? (
              <div className="text-center py-8">
                <MessageCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600">No messages yet. Start the conversation!</p>
              </div>
            ) : (
              allMessages.map((message) => (
                <div key={message.id}>
                  <EnhancedMessageItem
                    message={message}
                    currentUserId={currentUser.id}
                    currentUserRole={currentUser.role}
                    isSupport={currentUser.role === 'SUPERADMIN'}
                  />
                  {failedMessages.has(message.id) && (
                    <div className="flex justify-end mb-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => retryMessage(message.id, () => 
                          handleSendMessage({
                            content: message.content,
                            attachments: message.attachments
                          })
                        )}
                        className="text-red-600 border-red-600 hover:bg-red-50"
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </ScrollArea>

        {/* Message Input */}
        <div className="flex-shrink-0">
          <EnhancedMessageInput
            onSendMessage={handleSendMessage}
            onFileUpload={handleFileUpload}
            onTyping={handleTyping}
            disabled={isTicketClosed || isUploading}
            placeholder={
              isTicketClosed 
                ? "This ticket is closed" 
                : "Type your message..."
            }
            selectedFiles={selectedFiles}
            onFilesChange={setSelectedFiles}
            isUploading={isUploading}
          />
          {isTicketClosed && (
            <div className="px-4 pb-2">
              <p className="text-sm text-gray-500">
                This ticket is closed. Contact support to reopen it.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
```

### 5. Enhanced Message Input Component

```typescript
interface EnhancedMessageInputProps {
  onSendMessage: (data: { content: string; attachments?: MessageAttachment[] }) => Promise<void>;
  onFileUpload: (files: File[]) => Promise<MessageAttachment[]>;
  onTyping: () => void;
  disabled?: boolean;
  placeholder?: string;
  selectedFiles: File[];
  onFilesChange: (files: File[]) => void;
  isUploading: boolean;
}

const EnhancedMessageInput: React.FC<EnhancedMessageInputProps> = ({
  onSendMessage,
  onFileUpload,
  onTyping,
  disabled = false,
  placeholder = "Type your message...",
  selectedFiles,
  onFilesChange,
  isUploading
}) => {
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const handleSend = async () => {
    if ((!message.trim() && selectedFiles.length === 0) || disabled || isSending) return;
    
    setIsSending(true);
    try {
      let attachments: MessageAttachment[] = [];
      
      if (selectedFiles.length > 0) {
        attachments = await onFileUpload(selectedFiles);
      }
      
      await onSendMessage({
        content: message.trim(),
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      
      setMessage("");
      onFilesChange([]);
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    
    // Auto-resize textarea
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }

    // Send typing indicator
    onTyping();
    
    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      // Stop typing indicator logic would go here
    }, 1000);
  };

  const removeFile = (index: number) => {
    onFilesChange(selectedFiles.filter((_, i) => i !== index));
  };

  return (
    <div className="border-t p-4 space-y-3">
      {/* File Attachments Preview */}
      {selectedFiles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedFiles.map((file, index) => (
            <div key={index} className="flex items-center space-x-2 bg-gray-100 rounded-lg px-3 py-2">
              <Paperclip className="w-4 h-4 text-gray-500" />
              <span className="text-sm truncate max-w-32">{file.name}</span>
              <span className="text-xs text-gray-500">
                ({formatFileSize(file.size)})
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => removeFile(index)}
                className="h-6 w-6 p-0"
                disabled={disabled || isUploading}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
      
      {/* File Upload Zone */}
      <EnhancedFileUpload
        onFilesSelected={(files) => onFilesChange([...selectedFiles, ...files])}
        disabled={disabled || isUploading}
        maxFiles={5 - selectedFiles.length}
      />
      
      {/* Message Input */}
      <div className="flex space-x-2">
        <Textarea
          ref={textareaRef}
          placeholder={placeholder}
          value={message}
          onChange={handleMessageChange}
          onKeyDown={handleKeyDown}
          className="flex-1 min-h-[40px] max-h-[120px] resize-none"
          disabled={disabled || isSending || isUploading}
        />
        
        <Button
          onClick={handleSend}
          disabled={disabled || isSending || isUploading || (!message.trim() && selectedFiles.length === 0)}
          className="h-10 w-10 p-0"
        >
          {isSending || isUploading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </div>
    </div>
  );
};
```

## Data Models

### Enhanced Message Interface
```typescript
interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  senderRole: 'SUPERADMIN' | 'ADMIN' | 'STAFF' | 'MEMBER';
  createdAt: string;
  messageType: MessageType;
  attachments?: MessageAttachment[];
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  editedAt?: string;
  editedBy?: string;
  replyToId?: string;
}

interface MessageAttachment {
  id?: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  thumbnailUrl?: string;
}

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  status: 'OPEN' | 'PENDING' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
    imageUrl?: string;
    role: string;
  };
  messages: Message[];
}
```

## Error Handling

### Connection Management
```typescript
const ConnectionStatus: React.FC<{ status: string }> = ({ status }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'connected':
        return { color: 'text-green-600', icon: Wifi, text: 'Connected' };
      case 'connecting':
        return { color: 'text-yellow-600', icon: RefreshCw, text: 'Connecting...' };
      case 'disconnected':
        return { color: 'text-red-600', icon: WifiOff, text: 'Disconnected' };
      case 'error':
        return { color: 'text-red-600', icon: AlertCircle, text: 'Connection Error' };
      default:
        return { color: 'text-gray-600', icon: Wifi, text: 'Unknown' };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <div className={`flex items-center space-x-1 text-xs ${config.color}`}>
      <Icon className={`w-3 h-3 ${status === 'connecting' ? 'animate-spin' : ''}`} />
      <span>{config.text}</span>
    </div>
  );
};
```

### Error Boundary
```typescript
const ChatErrorState: React.FC<{ error: any; onRetry: () => void }> = ({ error, onRetry }) => {
  return (
    <Card className="p-6">
      <div className="text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Unable to Load Chat
        </h3>
        <p className="text-gray-600 mb-4">
          {error?.message || "Something went wrong while loading the chat."}
        </p>
        <div className="space-x-2">
          <Button onClick={onRetry} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
          <Button onClick={() => window.location.href = '/support'}>
            Back to Support
          </Button>
        </div>
      </div>
    </Card>
  );
};
```

## Performance Optimizations

### Message Virtualization
For tickets with many messages:

```typescript
const VirtualizedMessageList: React.FC<{ messages: Message[] }> = ({ messages }) => {
  const parentRef = useRef<HTMLDivElement>(null);
  
  const rowVirtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 100,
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
            <EnhancedMessageItem message={messages[virtualItem.index]} />
          </div>
        ))}
      </div>
    </div>
  );
};
```

## Security Considerations

### File Upload Security
```typescript
const validateFileUpload = (file: File): boolean => {
  // File size validation (10MB limit)
  if (file.size > 10 * 1024 * 1024) {
    return false;
  }

  // File type whitelist
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf', 'text/plain', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  if (!allowedTypes.includes(file.type)) {
    return false;
  }

  // File name validation
  const fileName = file.name.toLowerCase();
  const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com'];
  if (dangerousExtensions.some(ext => fileName.endsWith(ext))) {
    return false;
  }

  return true;
};
```

## Testing Strategy

### Component Testing
```typescript
describe('EnhancedMessageItem', () => {
  it('should align own messages to the right', () => {
    render(
      <EnhancedMessageItem 
        message={mockMessage} 
        currentUserId="user1"
        currentUserRole="MEMBER"
      />
    );
    
    expect(screen.getByTestId('message-container')).toHaveClass('justify-end');
  });

  it('should align other messages to the left', () => {
    render(
      <EnhancedMessageItem 
        message={mockMessage} 
        currentUserId="user2"
        currentUserRole="MEMBER"
      />
    );
    
    expect(screen.getByTestId('message-container')).toHaveClass('justify-start');
  });

  it('should display correct role styling for super admin', () => {
    const superAdminMessage = { ...mockMessage, senderRole: 'SUPERADMIN' };
    
    render(
      <EnhancedMessageItem 
        message={superAdminMessage} 
        currentUserId="superadmin1"
        currentUserRole="SUPERADMIN"
      />
    );
    
    expect(screen.getByText('Support')).toBeInTheDocument();
    expect(screen.getByTestId('message-bubble')).toHaveClass('bg-red-600');
  });
});
```

### Integration Testing
```typescript
describe('Real-time messaging', () => {
  it('should update messages in real-time', async () => {
    const mockEventSource = new MockEventSource();
    global.EventSource = jest.fn(() => mockEventSource);
    
    render(<UnifiedChatInterface ticketId="ticket1" currentUser={mockUser} />);
    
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

## Migration Strategy

### Phase 1: Core Message System (Week 1)
1. Implement EnhancedMessageItem component with proper alignment
2. Update MessageList to use new component
3. Test message alignment across all portals
4. Deploy and verify alignment fixes

### Phase 2: File Management (Week 2)
1. Implement enhanced file upload component
2. Update file attachment display
3. Test file visibility for super admins
4. Deploy file management improvements

### Phase 3: Real-Time Communication (Week 3)
1. Implement WebSocket/SSE endpoint
2. Update chat components to use real-time updates
3. Test super admin real-time message visibility
4. Deploy real-time communication fixes

### Phase 4: UI Standardization (Week 4)
1. Create unified chat interface
2. Update all role-based pages to use unified component
3. Test UI consistency across portals
4. Deploy standardized UI

### Phase 5: Code Cleanup and Optimization (Week 5)
1. Remove unused components and functions
2. Consolidate duplicate code
3. Optimize performance
4. Final testing and deployment

Each phase should be thoroughly tested before proceeding to ensure stability and functionality.