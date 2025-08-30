"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { User } from "lucide-react";
import { MessageType, type MessageAttachment } from "@/types/support";
import { FileAttachmentDisplay } from "./FileAttachmentDisplay";
import { MessageStatusIndicator, type MessageStatus } from "./MessageStatusIndicator";

// MessageAttachment interface is now imported from FileAttachmentDisplay

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  senderRole?: 'SUPERADMIN' | 'ADMIN' | 'STAFF' | 'MEMBER';
  createdAt: string;
  messageType: "TEXT" | "SYSTEM" | "INTERNAL" | "ATTACHMENT";
  attachments?: MessageAttachment[];
  status?: 'sending' | 'sent' | 'failed';
}

interface EnhancedMessageItemProps {
  message: Message;
  currentUserId: string;
  currentUserRole: 'SUPERADMIN' | 'ADMIN' | 'STAFF' | 'MEMBER';
  onRetryMessage?: (messageId: string) => void;
  retryInfo?: {
    retryCount: number;
    maxRetries: number;
    canRetry: boolean;
    errorMessage?: string;
  };
}

// FileAttachmentDisplay component is now imported from separate file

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

export const EnhancedMessageItem: React.FC<EnhancedMessageItemProps> = ({ 
  message, 
  currentUserId, 
  currentUserRole,
  onRetryMessage,
  retryInfo
}) => {
  // Determine if this is the current user's message
  const isOwnMessage = message.senderId === currentUserId;
  
  // Determine message styling based on sender role and current user
  const getSenderRole = () => {
    // SUPERADMIN is treated as Support
    if (message.senderRole === 'SUPERADMIN') return 'Support';
    return message.senderRole || 'Member';
  };

  const getMessageStyling = () => {
    if (isOwnMessage) {
      // Current user's messages - right side
      switch (currentUserRole) {
        case 'SUPERADMIN':
          return {
            alignment: 'justify-end',
            bgColor: 'bg-red-600 text-white',
            label: 'Support',
            badgeVariant: 'default' as const,
            badgeColor: 'bg-red-100 text-red-800 border-red-200'
          };
        case 'ADMIN':
          return {
            alignment: 'justify-end',
            bgColor: 'bg-blue-600 text-white',
            label: 'Admin',
            badgeVariant: 'default' as const,
            badgeColor: 'bg-blue-100 text-blue-800 border-blue-200'
          };
        case 'STAFF':
          return {
            alignment: 'justify-end',
            bgColor: 'bg-green-600 text-white',
            label: 'Staff',
            badgeVariant: 'default' as const,
            badgeColor: 'bg-green-100 text-green-800 border-green-200'
          };
        case 'MEMBER':
          return {
            alignment: 'justify-end',
            bgColor: 'bg-purple-600 text-white',
            label: 'Member',
            badgeVariant: 'default' as const,
            badgeColor: 'bg-purple-100 text-purple-800 border-purple-200'
          };
        default:
          return {
            alignment: 'justify-end',
            bgColor: 'bg-gray-600 text-white',
            label: 'User',
            badgeVariant: 'secondary' as const,
            badgeColor: 'bg-gray-100 text-gray-800 border-gray-200'
          };
      }
    } else {
      // Other user's messages - left side
      const senderRole = getSenderRole();
      switch (senderRole) {
        case 'Support':
          return {
            alignment: 'justify-start',
            bgColor: 'bg-gray-100 text-gray-900',
            label: 'Support',
            badgeVariant: 'default' as const,
            badgeColor: 'bg-red-100 text-red-800 border-red-200'
          };
        case 'ADMIN':
          return {
            alignment: 'justify-start',
            bgColor: 'bg-gray-100 text-gray-900',
            label: 'Admin',
            badgeVariant: 'default' as const,
            badgeColor: 'bg-blue-100 text-blue-800 border-blue-200'
          };
        case 'STAFF':
          return {
            alignment: 'justify-start',
            bgColor: 'bg-gray-100 text-gray-900',
            label: 'Staff',
            badgeVariant: 'default' as const,
            badgeColor: 'bg-green-100 text-green-800 border-green-200'
          };
        case 'MEMBER':
          return {
            alignment: 'justify-start',
            bgColor: 'bg-gray-100 text-gray-900',
            label: 'Member',
            badgeVariant: 'default' as const,
            badgeColor: 'bg-purple-100 text-purple-800 border-purple-200'
          };
        default:
          return {
            alignment: 'justify-start',
            bgColor: 'bg-gray-100 text-gray-900',
            label: 'User',
            badgeVariant: 'secondary' as const,
            badgeColor: 'bg-gray-100 text-gray-800 border-gray-200'
          };
      }
    }
  };

  // System messages are centered
  if (message.messageType === MessageType.SYSTEM) {
    return (
      <div className="flex justify-center my-4">
        <div className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">
          {message.content}
        </div>
      </div>
    );
  }

  const styling = getMessageStyling();

  return (
    <div className={`flex mb-4 ${styling.alignment}`} data-testid="message-container">
      <div className={`flex max-w-[70%] ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={message.senderImageUrl} />
          <AvatarFallback>
            {isOwnMessage ? "You" : message.senderName?.[0] || <User className="w-4 h-4" />}
          </AvatarFallback>
        </Avatar>

        {/* Message Content */}
        <div className={`mx-3 ${isOwnMessage ? 'text-right' : 'text-left'}`}>
          <div className={`flex items-center space-x-2 mb-1 ${isOwnMessage ? 'flex-row-reverse space-x-reverse' : ''}`}>
            <span className="text-sm font-medium text-gray-900">
              {isOwnMessage ? 'You' : message.senderName}
            </span>
            <Badge 
              variant={styling.badgeVariant}
              className={`text-xs ${styling.badgeColor}`}
            >
              {styling.label}
            </Badge>
            <span className="text-xs text-gray-500">
              {format(new Date(message.createdAt), "p")}
            </span>
            {/* Message status indicator for own messages */}
            {isOwnMessage && message.status && (
              <MessageStatusIndicator
                status={message.status as MessageStatus}
                errorMessage={retryInfo?.errorMessage}
                retryCount={retryInfo?.retryCount}
                maxRetries={retryInfo?.maxRetries}
                onRetry={onRetryMessage ? () => onRetryMessage(message.id) : undefined}
              />
            )}
          </div>

          <div className={`rounded-lg px-4 py-2 ${styling.bgColor} ${
            message.status === 'failed' ? 'opacity-50' : ''
          }`}>
            <MessageContent message={message} />
          </div>
        </div>
      </div>
    </div>
  );
};