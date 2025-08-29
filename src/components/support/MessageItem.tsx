"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Download, Eye, FileText, Image, Paperclip, User } from "lucide-react";
import { MessageType } from "@/types/support";

interface MessageAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
}

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderImageUrl?: string;
  createdAt: string;
  messageType: "TEXT" | "SYSTEM" | "INTERNAL" | "ATTACHMENT";
  attachments?: MessageAttachment[];
}

interface MessageItemProps {
  message: Message;
  currentUserId: string;
  isSupport?: boolean;
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const isImageFile = (mimeType: string): boolean => {
  return mimeType.startsWith('image/');
};

const getFileIcon = (mimeType: string) => {
  if (mimeType.startsWith('image/')) return <Image className="w-4 h-4" />;
  if (mimeType.includes('pdf')) return <FileText className="w-4 h-4" />;
  return <Paperclip className="w-4 h-4" />;
};

const FileAttachmentDisplay: React.FC<{ attachments: MessageAttachment[] }> = ({ attachments }) => {
  const downloadFile = (url: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openImagePreview = (url: string) => {
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-2 mt-2">
      {attachments.map((attachment) => (
        <div key={attachment.id} className="border rounded-lg p-3 bg-white/10 backdrop-blur-sm">
          <div className="flex items-center space-x-3">
            {getFileIcon(attachment.mimeType)}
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
                  className="h-8 w-8 p-0"
                >
                  <Eye className="w-4 h-4" />
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => downloadFile(attachment.fileUrl, attachment.fileName)}
                className="h-8 w-8 p-0"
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

export const MessageItem: React.FC<MessageItemProps> = ({ message, currentUserId, isSupport = false }) => {
  // For super admin view: super admin messages go right, user messages go left
  // For user view: user messages go right, super admin messages go left
  const isOwnMessage = isSupport 
    ? message.senderId === currentUserId || message.senderId?.includes('superadmin') || message.senderId?.includes('admin')
    : message.senderId === currentUserId;
  
  const isSuperAdmin = isSupport && (message.senderId === currentUserId || message.senderId?.includes('superadmin') || message.senderId?.includes('admin'));
  
  // System messages are centered
  if (message.messageType === "SYSTEM") {
    return (
      <div className="flex justify-center my-4">
        <div className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex mb-4 ${isOwnMessage ? 'justify-end' : 'justify-start'}`} data-testid="message-container">
      <div className={`flex max-w-[70%] ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={message.senderImageUrl} />
          <AvatarFallback>
            {isSuperAdmin ? "SA" : isOwnMessage ? "You" : message.senderName?.[0] || <User className="w-4 h-4" />}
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
            <p className="text-sm whitespace-pre-wrap break-words">
              {message.content}
            </p>
            
            {/* File Attachments */}
            {message.attachments && message.attachments.length > 0 && (
              <FileAttachmentDisplay attachments={message.attachments} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};