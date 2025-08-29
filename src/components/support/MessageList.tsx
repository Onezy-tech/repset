"use client";

import { useState, useRef, useEffect } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Clock, 
  Edit, 
  MoreVertical, 
  Reply, 
  Smile,
  RefreshCw,
  ChevronDown,
  File,
  Image as ImageIcon,
  Download
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";
import { MessageType } from "@/types/support";
import type { MessageType as PrismaMessageType } from "@prisma/client";

interface Message {
  id: string;
  content: string;
  senderId: string;
  sender: {
    id: string;
    name: string | null;
    email: string;
    imageUrl?: string | null;
  };
  createdAt: Date;
  messageType: PrismaMessageType;
  editedAt?: Date | null;
  editedBy?: string | null;
  replyToId?: string | null;
  attachments?: Array<{
    id: string;
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
  }>;
  reactions?: Array<{
    id: string;
    emoji: string;
    userId: string;
    user: {
      id: string;
      name: string | null;
    };
  }>;
}

interface MessageListProps {
  messages: Message[];
  currentUser: {
    id: string;
    name?: string | null;
    email: string;
    imageUrl?: string | null;
  };
  isLoading?: boolean;
  onRefresh?: () => void;
  onEditMessage?: (messageId: string, content: string) => Promise<void>;
  onDeleteMessage?: (messageId: string) => Promise<void>;
  onReplyToMessage?: (messageId: string) => void;
  onAddReaction?: (messageId: string, emoji: string) => Promise<void>;
  onRemoveReaction?: (messageId: string, emoji: string) => Promise<void>;
}

export function MessageList({
  messages,
  currentUser,
  isLoading = false,
  onRefresh,
  onEditMessage,
  onDeleteMessage,
  onReplyToMessage,
  onAddReaction,
  onRemoveReaction,
}: MessageListProps) {
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Group messages by date for better organization
  const groupMessagesByDate = (messages: Message[]) => {
    const groups: { [key: string]: Message[] } = {};
    
    messages.forEach((message) => {
      const date = format(new Date(message.createdAt), "yyyy-MM-dd");
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    });
    
    return groups;
  };

  // Format date for group headers
  const formatDateHeader = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "MMMM d, yyyy");
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Get file icon based on mime type
  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith("image/")) {
      return <ImageIcon className="w-4 h-4" />;
    }
    return <File className="w-4 h-4" />;
  };

  // Check if message should be grouped with previous message
  const shouldGroupWithPrevious = (currentMessage: Message, previousMessage: Message | null) => {
    if (!previousMessage) return false;
    
    const timeDiff = new Date(currentMessage.createdAt).getTime() - new Date(previousMessage.createdAt).getTime();
    const fiveMinutes = 5 * 60 * 1000;
    
    return (
      previousMessage.senderId === currentMessage.senderId &&
      timeDiff < fiveMinutes &&
      currentMessage.messageType === "TEXT" &&
      previousMessage.messageType === "TEXT"
    );
  };

  // Handle scroll to detect if user is at bottom
  const handleScroll = () => {
    const scrollArea = scrollAreaRef.current;
    if (scrollArea) {
      const { scrollTop, scrollHeight, clientHeight } = scrollArea;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollToBottom(!isAtBottom && messages.length > 0);
    }
  };

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Handle message editing
  const handleEditStart = (message: Message) => {
    setEditingMessageId(message.id);
    setEditContent(message.content);
  };

  const handleEditSave = async () => {
    if (editingMessageId && onEditMessage && editContent.trim()) {
      try {
        await onEditMessage(editingMessageId, editContent.trim());
        setEditingMessageId(null);
        setEditContent("");
      } catch (error) {
        console.error("Failed to edit message:", error);
      }
    }
  };

  const handleEditCancel = () => {
    setEditingMessageId(null);
    setEditContent("");
  };

  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(() => {
        scrollToBottom();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [messages.length]);

  if (isLoading && messages.length === 0) {
    return (
      <div className="flex-1 px-6 py-4">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="flex space-x-3">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
                  <div className="h-16 bg-gray-200 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No messages yet
          </h3>
          <p className="text-gray-600 mb-4">
            Start the conversation by sending your first message below.
          </p>
          {onRefresh && (
            <Button variant="outline" onClick={onRefresh}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          )}
        </div>
      </div>
    );
  }

  const messageGroups = groupMessagesByDate(messages);

  return (
    <div className="flex-1 relative">
      <ScrollArea 
        className="h-full px-6" 
        ref={scrollAreaRef}
        onScrollCapture={handleScroll}
      >
        <div className="space-y-6 py-4">
          {Object.entries(messageGroups).map(([dateString, dateMessages]) => (
            <div key={dateString}>
              {/* Date Header */}
              <div className="flex items-center justify-center mb-4">
                <div className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">
                  {formatDateHeader(dateString)}
                </div>
              </div>

              {/* Messages for this date */}
              <div className="space-y-2">
                {dateMessages.map((message, index) => {
                  const isCurrentUser = message.senderId === currentUser.id;
                  const isSystemMessage = message.messageType === "SYSTEM";
                  const isInternalMessage = message.messageType === "INTERNAL";
                  const previousMessage = index > 0 ? dateMessages[index - 1] : null;
                  const isGrouped = shouldGroupWithPrevious(message, previousMessage);
                  const isEditing = editingMessageId === message.id;

                  if (isSystemMessage) {
                    return (
                      <div key={message.id} className="flex justify-center">
                        <div className="bg-blue-50 text-blue-700 text-sm px-3 py-1 rounded-full border border-blue-200">
                          {message.content}
                        </div>
                      </div>
                    );
                  }

                  if (isInternalMessage) {
                    return (
                      <div key={message.id} className="flex justify-center">
                        <div className="bg-yellow-50 text-yellow-700 text-sm px-3 py-1 rounded-full border border-yellow-200">
                          <span className="font-medium">Internal Note:</span> {message.content}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={message.id} className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}>
                      <div className={`flex max-w-[80%] ${isCurrentUser ? "flex-row-reverse" : "flex-row"} ${isGrouped ? "mt-1" : "mt-4"}`}>
                        {/* Avatar - only show if not grouped */}
                        {!isGrouped && (
                          <Avatar className="w-8 h-8 flex-shrink-0">
                            <AvatarImage src={message.sender.imageUrl || undefined} />
                            <AvatarFallback>
                              {isCurrentUser ? (
                                <User className="w-4 h-4" />
                              ) : (
                                (message.sender.name || message.sender.email).charAt(0).toUpperCase()
                              )}
                            </AvatarFallback>
                          </Avatar>
                        )}

                        {/* Spacer for grouped messages */}
                        {isGrouped && <div className="w-8" />}
                        
                        <div className={`mx-3 ${isCurrentUser ? "text-right" : "text-left"} flex-1`}>
                          {/* Sender info and timestamp - only show if not grouped */}
                          {!isGrouped && (
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="text-sm font-medium text-gray-900">
                                {isCurrentUser ? "You" : (message.sender.name || message.sender.email)}
                              </span>
                              <span className="text-xs text-gray-500">
                                {format(new Date(message.createdAt), "h:mm a")}
                              </span>
                            </div>
                          )}
                          
                          {/* Message content */}
                          <div className="group relative">
                            <div
                              className={`rounded-lg px-4 py-2 ${
                                isCurrentUser
                                  ? "bg-red-600 text-white"
                                  : "bg-gray-100 text-gray-900"
                              } ${isGrouped ? "rounded-tl-sm" : ""}`}
                            >
                              {isEditing ? (
                                <div className="space-y-2">
                                  <textarea
                                    value={editContent}
                                    onChange={(e) => setEditContent(e.target.value)}
                                    className="w-full p-2 text-sm bg-white text-gray-900 border rounded resize-none"
                                    rows={3}
                                  />
                                  <div className="flex justify-end space-x-2">
                                    <Button size="sm" variant="outline" onClick={handleEditCancel}>
                                      Cancel
                                    </Button>
                                    <Button size="sm" onClick={handleEditSave}>
                                      Save
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                  {message.editedAt && (
                                    <p className="text-xs opacity-75 mt-1">
                                      <Edit className="w-3 h-3 inline mr-1" />
                                      Edited {formatDistanceToNow(new Date(message.editedAt), { addSuffix: true })}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>

                            {/* Message actions */}
                            {!isEditing && (
                              <div className={`absolute top-0 ${isCurrentUser ? "left-0 -translate-x-full" : "right-0 translate-x-full"} opacity-0 group-hover:opacity-100 transition-opacity`}>
                                <div className="flex items-center space-x-1 bg-white border rounded-lg shadow-sm p-1">
                                  {onReplyToMessage && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => onReplyToMessage(message.id)}
                                      className="h-6 w-6 p-0"
                                    >
                                      <Reply className="w-3 h-3" />
                                    </Button>
                                  )}
                                  {onAddReaction && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => onAddReaction(message.id, "👍")}
                                      className="h-6 w-6 p-0"
                                    >
                                      <Smile className="w-3 h-3" />
                                    </Button>
                                  )}
                                  {(isCurrentUser || currentUser.id === message.senderId) && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-6 w-6 p-0"
                                        >
                                          <MoreVertical className="w-3 h-3" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        {onEditMessage && (
                                          <DropdownMenuItem onClick={() => handleEditStart(message)}>
                                            <Edit className="w-4 h-4 mr-2" />
                                            Edit
                                          </DropdownMenuItem>
                                        )}
                                        {onDeleteMessage && (
                                          <DropdownMenuItem 
                                            onClick={() => onDeleteMessage(message.id)}
                                            className="text-red-600"
                                          >
                                            Delete
                                          </DropdownMenuItem>
                                        )}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Attachments */}
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {message.attachments.map((attachment) => (
                                <div
                                  key={attachment.id}
                                  className="flex items-center space-x-2 p-2 bg-white border rounded-lg max-w-xs"
                                >
                                  {getFileIcon(attachment.mimeType)}
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                      {attachment.fileName}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {formatFileSize(attachment.fileSize)}
                                    </p>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => window.open(attachment.fileUrl, '_blank')}
                                    className="h-8 w-8 p-0"
                                  >
                                    <Download className="w-4 h-4" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Reactions */}
                          {message.reactions && message.reactions.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {message.reactions.reduce((acc: any[], reaction) => {
                                const existing = acc.find(r => r.emoji === reaction.emoji);
                                if (existing) {
                                  existing.count++;
                                  existing.users.push(reaction.user);
                                } else {
                                  acc.push({
                                    emoji: reaction.emoji,
                                    count: 1,
                                    users: [reaction.user],
                                    hasCurrentUser: reaction.userId === currentUser.id
                                  });
                                }
                                return acc;
                              }, []).map((reactionGroup) => (
                                <Button
                                  key={reactionGroup.emoji}
                                  size="sm"
                                  variant={reactionGroup.hasCurrentUser ? "default" : "outline"}
                                  className="h-6 px-2 text-xs"
                                  onClick={() => {
                                    if (reactionGroup.hasCurrentUser && onRemoveReaction) {
                                      onRemoveReaction(message.id, reactionGroup.emoji);
                                    } else if (!reactionGroup.hasCurrentUser && onAddReaction) {
                                      onAddReaction(message.id, reactionGroup.emoji);
                                    }
                                  }}
                                >
                                  {reactionGroup.emoji} {reactionGroup.count}
                                </Button>
                              ))}
                            </div>
                          )}

                          {/* Grouped message timestamp */}
                          {isGrouped && (
                            <div className="text-xs text-gray-400 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {format(new Date(message.createdAt), "h:mm a")}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div ref={messagesEndRef} />
      </ScrollArea>

      {/* Scroll to bottom button */}
      {showScrollToBottom && (
        <div className="absolute bottom-4 right-4">
          <Button
            size="sm"
            onClick={scrollToBottom}
            className="rounded-full shadow-lg"
          >
            <ChevronDown className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Loading indicator for new messages */}
      {isLoading && messages.length > 0 && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2">
          <div className="bg-white border rounded-full px-3 py-1 shadow-sm flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
            <span className="text-sm text-gray-600">Loading new messages...</span>
          </div>
        </div>
      )}
    </div>
  );
}