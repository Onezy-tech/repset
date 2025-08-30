"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TypingIndicatorProps {
  users: string[];
  className?: string;
  maxDisplayUsers?: number;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  users,
  className = "",
  maxDisplayUsers = 3
}) => {
  if (users.length === 0) {
    return null;
  }

  const displayUsers = users.slice(0, maxDisplayUsers);
  const remainingCount = users.length - maxDisplayUsers;

  const getTypingText = () => {
    if (users.length === 1) {
      return `${displayUsers[0]} is typing...`;
    } else if (users.length === 2) {
      return `${displayUsers[0]} and ${displayUsers[1]} are typing...`;
    } else if (users.length <= maxDisplayUsers) {
      const lastUser = displayUsers.pop();
      return `${displayUsers.join(', ')} and ${lastUser} are typing...`;
    } else {
      return `${displayUsers.join(', ')} and ${remainingCount} other${remainingCount > 1 ? 's' : ''} are typing...`;
    }
  };

  return (
    <div className={cn("flex items-center", className)}>
      <Badge variant="secondary" className="flex items-center space-x-2 animate-pulse">
        <div className="flex space-x-1">
          <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
        <span className="text-xs text-gray-600">
          {getTypingText()}
        </span>
      </Badge>
    </div>
  );
};

export default TypingIndicator;