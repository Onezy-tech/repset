"use client";

import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

interface UserPresenceProps {
  userId: string;
  userName: string;
  userImage?: string;
  isOnline?: boolean;
  lastSeenAt?: Date;
  isTyping?: boolean;
  showAvatar?: boolean;
  showStatus?: boolean;
  showLastSeen?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function UserPresence({
  userId,
  userName,
  userImage,
  isOnline = false,
  lastSeenAt,
  isTyping = false,
  showAvatar = true,
  showStatus = true,
  showLastSeen = false,
  size = "md",
  className,
}: UserPresenceProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every minute for accurate "last seen" display
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const sizeClasses = {
    sm: {
      avatar: "h-6 w-6",
      text: "text-xs",
      indicator: "w-2 h-2",
    },
    md: {
      avatar: "h-8 w-8",
      text: "text-sm",
      indicator: "w-2.5 h-2.5",
    },
    lg: {
      avatar: "h-10 w-10",
      text: "text-base",
      indicator: "w-3 h-3",
    },
  };

  const getStatusColor = () => {
    if (isTyping) return "bg-blue-500";
    if (isOnline) return "bg-green-500";
    return "bg-gray-400";
  };

  const getStatusText = () => {
    if (isTyping) return "typing...";
    if (isOnline) return "online";
    if (lastSeenAt) {
      return `last seen ${formatDistanceToNow(lastSeenAt, { addSuffix: true })}`;
    }
    return "offline";
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {showAvatar && (
        <div className="relative">
          <Avatar className={sizeClasses[size].avatar}>
            <AvatarImage src={userImage} />
            <AvatarFallback className={sizeClasses[size].text}>
              {userName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          {showStatus && (
            <div
              className={cn(
                "absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-white",
                sizeClasses[size].indicator,
                getStatusColor()
              )}
            />
          )}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className={cn("font-medium truncate", sizeClasses[size].text)}>
          {userName}
        </div>
        
        {(showStatus || showLastSeen) && (
          <div className={cn("text-gray-500 truncate", 
            size === "sm" ? "text-xs" : "text-xs"
          )}>
            {isTyping && (
              <span className="text-blue-600 font-medium">
                typing...
              </span>
            )}
            {!isTyping && showStatus && (
              <span className={isOnline ? "text-green-600" : "text-gray-500"}>
                {getStatusText()}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Simple online indicator dot
export function OnlineIndicator({
  isOnline,
  isTyping = false,
  size = "sm",
  className,
}: {
  isOnline: boolean;
  isTyping?: boolean;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  const sizeClasses = {
    xs: "w-1.5 h-1.5",
    sm: "w-2 h-2",
    md: "w-2.5 h-2.5",
  };

  const getColor = () => {
    if (isTyping) return "bg-blue-500";
    if (isOnline) return "bg-green-500";
    return "bg-gray-400";
  };

  return (
    <div
      className={cn(
        "rounded-full border border-white",
        sizeClasses[size],
        getColor(),
        isTyping && "animate-pulse",
        className
      )}
    />
  );
}

// Typing indicator component
export function TypingIndicator({
  users,
  className,
}: {
  users: { id: string; name: string }[];
  className?: string;
}) {
  if (users.length === 0) {
    return null;
  }

  const getTypingText = () => {
    if (users.length === 1) {
      return `${users[0].name} is typing...`;
    } else if (users.length === 2) {
      return `${users[0].name} and ${users[1].name} are typing...`;
    } else {
      return `${users[0].name} and ${users.length - 1} others are typing...`;
    }
  };

  return (
    <div className={cn("flex items-center gap-2 text-sm text-gray-600", className)}>
      <div className="flex gap-1">
        <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" />
        <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
        <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
      </div>
      <span>{getTypingText()}</span>
    </div>
  );
}

// Participant list with presence
export function ParticipantList({
  participants,
  currentUserId,
  maxVisible = 3,
  showTyping = true,
  className,
}: {
  participants: Array<{
    userId: string;
    userName: string;
    userImage?: string;
    isOnline?: boolean;
    isTyping?: boolean;
    lastSeenAt?: Date;
  }>;
  currentUserId: string;
  maxVisible?: number;
  showTyping?: boolean;
  className?: string;
}) {
  const visibleParticipants = participants.slice(0, maxVisible);
  const hiddenCount = Math.max(0, participants.length - maxVisible);
  const typingUsers = showTyping ? participants.filter(p => p.isTyping) : [];

  return (
    <div className={cn("space-y-2", className)}>
      {/* Participant avatars */}
      <div className="flex items-center gap-1">
        {visibleParticipants.map((participant) => (
          <div key={participant.userId} className="relative">
            <Avatar className="h-6 w-6">
              <AvatarImage src={participant.userImage} />
              <AvatarFallback className="text-xs">
                {participant.userName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <OnlineIndicator
              isOnline={participant.isOnline || false}
              isTyping={participant.isTyping}
              size="xs"
              className="absolute -bottom-0.5 -right-0.5"
            />
          </div>
        ))}
        
        {hiddenCount > 0 && (
          <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
            +{hiddenCount}
          </Badge>
        )}
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <TypingIndicator users={typingUsers} />
      )}
    </div>
  );
}

// Last seen timestamp
export function LastSeenText({
  lastSeenAt,
  isOnline,
  className,
}: {
  lastSeenAt?: Date;
  isOnline?: boolean;
  className?: string;
}) {
  if (isOnline) {
    return (
      <span className={cn("text-xs text-green-600", className)}>
        online now
      </span>
    );
  }

  if (!lastSeenAt) {
    return (
      <span className={cn("text-xs text-gray-500", className)}>
        offline
      </span>
    );
  }

  return (
    <span className={cn("text-xs text-gray-500", className)}>
      last seen {formatDistanceToNow(lastSeenAt, { addSuffix: true })}
    </span>
  );
}