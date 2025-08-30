"use client";

import React, {
  useMemo,
  useCallback,
  useRef,
  useEffect,
  useState,
} from "react";
import {
  VariableSizeList as List,
  ListChildComponentProps,
} from "react-window";
import { EnhancedMessageItem } from "./EnhancedMessageItem";
import { EmptyMessagesState } from "./ChatLoadingStates";
import { MessageCircle } from "lucide-react";

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  senderRole?: "SUPERADMIN" | "ADMIN" | "STAFF" | "MEMBER";
  createdAt: string;
  messageType: "TEXT" | "SYSTEM" | "INTERNAL" | "ATTACHMENT";
  attachments?: any[];
  status?: "sending" | "sent" | "failed";
}

interface VirtualizedMessageListProps {
  messages: Message[];
  currentUserId: string;
  currentUserRole: "SUPERADMIN" | "ADMIN" | "STAFF" | "MEMBER";
  onRetryMessage?: (messageId: string) => void;
  getRetryInfo?: (messageId: string) => {
    retryCount: number;
    maxRetries: number;
    canRetry: boolean;
    errorMessage?: string;
  } | null;
  height: number;
  className?: string;
  onScroll?: (
    scrollTop: number,
    scrollHeight: number,
    clientHeight: number
  ) => void;
  autoScrollToBottom?: boolean;
}

// Safe message list component with error handling
const SafeVirtualizedMessageList: React.FC<VirtualizedMessageListProps> = (props) => {
  try {
    return <VirtualizedMessageListInner {...props} />;
  } catch (error) {
    console.error("Error in VirtualizedMessageList:", error);
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <MessageCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-500">Error loading messages</p>
        </div>
      </div>
    );
  }
};

// Estimated heights for different message types
const MESSAGE_HEIGHT_ESTIMATES = {
  TEXT: 80,
  SYSTEM: 40,
  ATTACHMENT: 120,
  INTERNAL: 80,
} as const;

// Calculate estimated height for a message
const getMessageHeight = (message: Message): number => {
  let baseHeight =
    MESSAGE_HEIGHT_ESTIMATES[message.messageType] ||
    MESSAGE_HEIGHT_ESTIMATES.TEXT;

  // Add height for attachments
  if (message.attachments && message.attachments.length > 0) {
    baseHeight += message.attachments.length * 60; // ~60px per attachment
  }

  // Add height for long content
  if (message.content && message.content.length > 100) {
    const extraLines = Math.ceil((message.content.length - 100) / 50);
    baseHeight += extraLines * 20; // ~20px per extra line
  }

  return baseHeight;
};

// Message item component for virtualization
const VirtualizedMessageItem: React.FC<ListChildComponentProps> = ({
  index,
  style,
  data,
}) => {
  const {
    messages,
    currentUserId,
    currentUserRole,
    onRetryMessage,
    getRetryInfo,
  } = data;

  const message = messages[index];
  const retryInfo = getRetryInfo ? getRetryInfo(message.id) : null;

  return (
    <div style={style}>
      <div className="px-4 py-2">
        <EnhancedMessageItem
          message={message}
          currentUserId={currentUserId}
          currentUserRole={currentUserRole}
          onRetryMessage={onRetryMessage}
          retryInfo={retryInfo}
        />
      </div>
    </div>
  );
};

const VirtualizedMessageListInner = React.forwardRef<
  {
    scrollToBottom: () => void;
    scrollToItem: (
      index: number,
      align?: "auto" | "smart" | "center" | "end" | "start"
    ) => void;
  },
  VirtualizedMessageListProps
>(
  (
    {
      messages,
      currentUserId,
      currentUserRole,
      onRetryMessage,
      getRetryInfo,
      height,
      className = "",
      onScroll,
      autoScrollToBottom = true,
    },
    ref
  ) => {
    const listRef = useRef<List>(null);
    const previousMessageCount = useRef(messages.length);

    // Calculate item heights for better virtualization
    const itemData = useMemo(
      () => ({
        messages,
        currentUserId,
        currentUserRole,
        onRetryMessage,
        getRetryInfo,
      }),
      [messages, currentUserId, currentUserRole, onRetryMessage, getRetryInfo]
    );

    // Variable height support - calculate heights for each message
    const messageHeights = useMemo(() => {
      return messages.map(getMessageHeight);
    }, [messages]);

    // Get item size for react-window
    const getItemSize = useCallback(
      (index: number) => {
        return messageHeights[index] || MESSAGE_HEIGHT_ESTIMATES.TEXT;
      },
      [messageHeights]
    );

    // Handle scroll events
    const handleScroll = useCallback(
      ({ scrollTop, scrollHeight, clientHeight }: any) => {
        onScroll?.(scrollTop, scrollHeight, clientHeight);
      },
      [onScroll]
    );

    // Reset cache when messages change (for VariableSizeList)
    useEffect(() => {
      if (listRef.current) {
        listRef.current.resetAfterIndex(0);
      }
    }, [messages]);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
      if (
        autoScrollToBottom &&
        messages.length > previousMessageCount.current
      ) {
        // Only auto-scroll if user added a message or if it's the first load
        const lastMessage = messages[messages.length - 1];
        const isOwnMessage = lastMessage?.senderId === currentUserId;

        if (isOwnMessage || previousMessageCount.current === 0) {
          listRef.current?.scrollToItem(messages.length - 1, "end");
        }
      }
      previousMessageCount.current = messages.length;
    }, [messages.length, currentUserId, autoScrollToBottom]);

    // Scroll to bottom method
    const scrollToBottom = useCallback(() => {
      if (messages.length > 0) {
        listRef.current?.scrollToItem(messages.length - 1, "end");
      }
    }, [messages.length]);

    // Expose scroll methods via ref
    React.useImperativeHandle(ref, () => ({
      scrollToBottom,
      scrollToItem: (
        index: number,
        align?: "auto" | "smart" | "center" | "end" | "start"
      ) => {
        listRef.current?.scrollToItem(index, align);
      },
    }));

    if (messages.length === 0) {
      return (
        <div className={`flex items-center justify-center h-full ${className}`}>
          <EmptyMessagesState />
        </div>
      );
    }

    return (
      <div className={`${className}`}>
        <List
          ref={listRef}
          height={height}
          width="100%"
          itemCount={messages.length}
          itemSize={getItemSize}
          itemData={itemData}
          onScroll={handleScroll}
          overscanCount={5} // Render 5 extra items for smooth scrolling
          className="scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
        >
          {VirtualizedMessageItem}
        </List>
      </div>
    );
  }
);

VirtualizedMessageListInner.displayName = "VirtualizedMessageListInner";

// Export the safe wrapped version
export const VirtualizedMessageList = React.forwardRef<
  {
    scrollToBottom: () => void;
    scrollToItem: (
      index: number,
      align?: "auto" | "smart" | "center" | "end" | "start"
    ) => void;
  },
  VirtualizedMessageListProps
>((props, ref) => {
  try {
    // Validate messages prop
    const safeMessages = Array.isArray(props.messages) ? props.messages : [];
    
    return (
      <VirtualizedMessageListInner 
        {...props} 
        messages={safeMessages}
        ref={ref} 
      />
    );
  } catch (error) {
    console.error("Error in VirtualizedMessageList:", error);
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <MessageCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-500">Error loading messages</p>
        </div>
      </div>
    );
  }
});

VirtualizedMessageList.displayName = "VirtualizedMessageList";

// Hook for managing virtualized message list
export const useVirtualizedMessages = (
  messages: Message[],
  containerHeight: number
) => {
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const handleScroll = useCallback(
    (scrollTop: number, scrollHeight: number, clientHeight: number) => {
      try {
        const nearBottom = scrollHeight - scrollTop - clientHeight < 100;
        setIsNearBottom(nearBottom);
        const messageCount = Array.isArray(messages) ? messages.length : 0;
        setShowScrollButton(!nearBottom && messageCount > 0);
      } catch (error) {
        console.error("Error in handleScroll:", error);
      }
    },
    [messages]
  );

  const safeMessages = Array.isArray(messages) ? messages : [];

  return {
    isNearBottom,
    showScrollButton,
    handleScroll,
    autoScrollToBottom: isNearBottom,
    messageCount: safeMessages.length,
  };
};
