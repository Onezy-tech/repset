"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface UnreadBadgeProps {
  count: number;
  maxCount?: number;
  variant?: "default" | "destructive" | "outline" | "secondary";
  size?: "sm" | "default" | "lg";
  className?: string;
  showZero?: boolean;
}

export function UnreadBadge({
  count,
  maxCount = 99,
  variant = "destructive",
  size = "default",
  className,
  showZero = false,
}: UnreadBadgeProps) {
  if (count === 0 && !showZero) {
    return null;
  }

  const displayCount = count > maxCount ? `${maxCount}+` : count.toString();

  const sizeClasses = {
    sm: "text-xs px-1.5 py-0.5 min-w-[18px] h-[18px]",
    default: "text-xs px-2 py-1 min-w-[20px] h-[20px]",
    lg: "text-sm px-2.5 py-1 min-w-[24px] h-[24px]",
  };

  return (
    <Badge
      variant={variant}
      className={cn(
        "rounded-full flex items-center justify-center font-medium",
        sizeClasses[size],
        count === 0 && "opacity-50",
        className
      )}
    >
      {displayCount}
    </Badge>
  );
}

// Floating unread indicator for overlaying on elements
export function FloatingUnreadBadge({
  count,
  maxCount = 99,
  className,
  showZero = false,
}: Pick<UnreadBadgeProps, "count" | "maxCount" | "className" | "showZero">) {
  if (count === 0 && !showZero) {
    return null;
  }

  const displayCount = count > maxCount ? `${maxCount}+` : count.toString();

  return (
    <div
      className={cn(
        "absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center font-medium border-2 border-white",
        className
      )}
    >
      {displayCount}
    </div>
  );
}

// Inline unread indicator for lists
export function InlineUnreadIndicator({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  if (count === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "w-2 h-2 bg-blue-500 rounded-full flex-shrink-0",
        className
      )}
      title={`${count} unread message${count !== 1 ? 's' : ''}`}
    />
  );
}

// Unread count with text
export function UnreadCountText({
  count,
  singularText = "unread message",
  pluralText = "unread messages",
  className,
}: {
  count: number;
  singularText?: string;
  pluralText?: string;
  className?: string;
}) {
  if (count === 0) {
    return null;
  }

  return (
    <span className={cn("text-sm text-gray-600", className)}>
      {count} {count === 1 ? singularText : pluralText}
    </span>
  );
}