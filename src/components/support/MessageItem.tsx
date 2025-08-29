"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Edit, 
  MoreVertical, 
  Reply, 
  Smile,
  File,
  Image as ImageIcon,
  Download,
  Check,
  X,
  Clock,
  Shield
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { Message, MessageType } from "@/types/support";
import { ParticipantRole } from "@prisma/client";

interface MessageItemProps {
  message: Message & {
    participantRole?: ParticipantRole;
    attachments?: {
      id: string;
      fileName: string;
      fileUrl: string;
      fileSize: number;
      mimeType: string;
    }[];
    reactions?: {
      id: string;
      emoji: string;
      userId: string;
      userName: string;
    }[];
    replyTo?: {
      id: string;
      content: string;
      senderName: string;
    };
  };
  currentUserId: string;
  isGrouped?: boolean;
  onEdit?: (messageId: string, content: string) => void;
  onReply?: (messageId: string) => void;
  onReaction?: (messageId: string, emoji: string) => void;
  onRemoveReaction?: (messageId: string, emoji: string) => void;
}

export function MessageItem({
  message,
  currentUserId,
  isGrouped = false,
  onEdit,
  onReply,
  onReaction,
  onRemoveReaction,
}: MessageItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [showReactions, setShowReactions] = useState(false);

  const isOwnMessage = message.senderId === currentUserId;
  const canEdit = isOwnMessage && message.messageType === MessageType.TEXT;
  const isSystemMessage = message.messageType === MessageType.SYSTEM;
  const isInternalMessage = message.messageType === MessageType.INTERNAL;

  const handleSaveEdit = () => {
    if (editContent.trim() && editContent !== message.content) {
      onEdit?.(message.id, editContent.trim());
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditContent(message.content);
    setIsEditing(false);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const getRoleColor = (role?: ParticipantRole) => {
    switch (role) {
      case ParticipantRole.SUPPORT:
        return "bg-red-100 text-red-800";
      case ParticipantRole.ADMIN:
        return "bg-orange-100 text-orange-800";
      case ParticipantRole.STAFF:
        return "bg-purple-100 text-purple-800";
      case ParticipantRole.MEMBER:
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getRoleIcon = (role?: ParticipantRole) => {
    switch (role) {
      case ParticipantRole.SUPPORT:
        return <Shield className="h-3 w-3" />;
      case ParticipantRole.ADMIN:
        return <User className="h-3 w-3" />;
      default:
        return null;
    }
  };

  const commonReactions = ['👍', '👎', '❤️', '😊', '😢', '😮'];

  if (isSystemMessage) {
    return (
      <div className="flex justify-center my-4">
        <div className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full flex items-center gap-2">
          <Clock className="h-3 w-3" />
          {message.content}
          <span className="text-xs opacity-75">
            {formatTime(message.createdAt)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "group flex gap-3 px-4 py-2 hover:bg-gray-50",
      isGrouped && "py-1",
      isInternalMessage && "bg-yellow-50 border-l-4 border-yellow-400"
    )}>
      {/* Avatar */}
      {!isGrouped && (
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarImage src={message.senderImageUrl} />
          <AvatarFallback>
            {message.senderName.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      )}
      
      {isGrouped && <div className="w-8" />}

      {/* Message Content */}
      <div className="flex-1 min-w-0">
        {/* Header */}
        {!isGrouped && (
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-sm text-gray-900">
              {message.senderName}
            </span>
            
            {message.participantRole && (
              <Badge 
                variant="secondary" 
                className={cn("text-xs px-1.5 py-0.5", getRoleColor(message.participantRole))}
              >
                {getRoleIcon(message.participantRole)}
                {message.participantRole}
              </Badge>
            )}
            
            {isInternalMessage && (
              <Badge variant="outline" className="text-xs">
                Internal
              </Badge>
            )}
            
            <span className="text-xs text-gray-500">
              {formatDate(message.createdAt)} at {formatTime(message.createdAt)}
            </span>
            
            {message.editedAt && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Edit className="h-3 w-3" />
                edited
              </span>
            )}
          </div>
        )}

        {/* Reply Context */}
        {message.replyTo && (
          <div className="mb-2 pl-3 border-l-2 border-gray-300 bg-gray-50 rounded p-2">
            <div className="text-xs text-gray-600 font-medium">
              Replying to {message.replyTo.senderName}
            </div>
            <div className="text-sm text-gray-700 truncate">
              {message.replyTo.content}
            </div>
          </div>
        )}

        {/* Message Content */}
        <div className="text-sm text-gray-900">
          {isEditing ? (
            <div className="space-y-2">
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="min-h-[60px] resize-none"
                placeholder="Edit your message..."
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSaveEdit}>
                  <Check className="h-3 w-3 mr-1" />
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancelEdit}>
                  <X className="h-3 w-3 mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="whitespace-pre-wrap break-words">
              {message.content}
            </div>
          )}
        </div>

        {/* Attachments */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="mt-2 space-y-2">
            {message.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center gap-2 p-2 bg-gray-50 rounded border"
              >
                {attachment.mimeType.startsWith('image/') ? (
                  <ImageIcon className="h-4 w-4 text-gray-500" />
                ) : (
                  <File className="h-4 w-4 text-gray-500" />
                )}
                <span className="text-sm text-gray-700 flex-1 truncate">
                  {attachment.fileName}
                </span>
                <span className="text-xs text-gray-500">
                  {(attachment.fileSize / 1024).toFixed(1)} KB
                </span>
                <Button size="sm" variant="ghost" asChild>
                  <a href={attachment.fileUrl} download={attachment.fileName}>
                    <Download className="h-3 w-3" />
                  </a>
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Reactions */}
        {message.reactions && message.reactions.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {Object.entries(
              message.reactions.reduce((acc, reaction) => {
                if (!acc[reaction.emoji]) {
                  acc[reaction.emoji] = [];
                }
                acc[reaction.emoji].push(reaction);
                return acc;
              }, {} as Record<string, typeof message.reactions>)
            ).map(([emoji, reactions]) => {
              const hasUserReacted = reactions.some(r => r.userId === currentUserId);
              return (
                <Button
                  key={emoji}
                  size="sm"
                  variant={hasUserReacted ? "default" : "outline"}
                  className="h-6 px-2 text-xs"
                  onClick={() => {
                    if (hasUserReacted) {
                      onRemoveReaction?.(message.id, emoji);
                    } else {
                      onReaction?.(message.id, emoji);
                    }
                  }}
                >
                  {emoji} {reactions.length}
                </Button>
              );
            })}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {/* Reaction Picker */}
          <div className="relative">
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2"
              onClick={() => setShowReactions(!showReactions)}
            >
              <Smile className="h-3 w-3" />
            </Button>
            
            {showReactions && (
              <div className="absolute bottom-full left-0 mb-1 bg-white border rounded-lg shadow-lg p-2 flex gap-1 z-10">
                {commonReactions.map((emoji) => (
                  <Button
                    key={emoji}
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0"
                    onClick={() => {
                      onReaction?.(message.id, emoji);
                      setShowReactions(false);
                    }}
                  >
                    {emoji}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Reply */}
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2"
            onClick={() => onReply?.(message.id)}
          >
            <Reply className="h-3 w-3" />
          </Button>

          {/* More Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost" className="h-6 px-2">
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {canEdit && (
                <DropdownMenuItem onClick={() => setIsEditing(true)}>
                  <Edit className="h-3 w-3 mr-2" />
                  Edit message
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => onReply?.(message.id)}>
                <Reply className="h-3 w-3 mr-2" />
                Reply
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}