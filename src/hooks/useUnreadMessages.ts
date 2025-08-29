"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";

interface UnreadMessageHookOptions {
  ticketId?: string;
  refreshInterval?: number;
  enabled?: boolean;
}

interface UnreadMessageData {
  unreadCount: number;
  lastChecked: Date;
}

export function useUnreadMessages(options: UnreadMessageHookOptions = {}) {
  const { ticketId, refreshInterval = 30000, enabled = true } = options;
  
  const [unreadData, setUnreadData] = useState<UnreadMessageData>({
    unreadCount: 0,
    lastChecked: new Date(),
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get unread count for a specific ticket
  const { data: unreadCountData, refetch: refetchUnreadCount } = api.messages.getUnreadCount.useQuery(
    { ticketId: ticketId! },
    {
      enabled: enabled && !!ticketId,
      refetchInterval: refreshInterval,
      onSuccess: (data) => {
        if (data.success) {
          setUnreadData({
            unreadCount: data.data.unreadCount,
            lastChecked: new Date(),
          });
        }
      },
      onError: (error) => {
        setError(error.message);
      },
    }
  );

  // Mark messages as read
  const markAsReadMutation = api.messages.markAsRead.useMutation({
    onSuccess: () => {
      setUnreadData(prev => ({
        ...prev,
        unreadCount: 0,
        lastChecked: new Date(),
      }));
      refetchUnreadCount();
    },
    onError: (error) => {
      setError(error.message);
    },
  });

  const markAsRead = useCallback(async (messageIds?: string[]) => {
    if (!ticketId) return;
    
    setIsLoading(true);
    try {
      await markAsReadMutation.mutateAsync({
        ticketId,
        messageIds,
      });
    } catch (error) {
      console.error("Failed to mark messages as read:", error);
    } finally {
      setIsLoading(false);
    }
  }, [ticketId, markAsReadMutation]);

  const refreshUnreadCount = useCallback(() => {
    refetchUnreadCount();
  }, [refetchUnreadCount]);

  return {
    unreadCount: unreadData.unreadCount,
    lastChecked: unreadData.lastChecked,
    isLoading: isLoading || markAsReadMutation.isLoading,
    error,
    markAsRead,
    refreshUnreadCount,
  };
}

// Hook for managing unread counts across multiple tickets
export function useUnreadMessagesList(ticketIds: string[] = []) {
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch unread counts for multiple tickets
  const fetchUnreadCounts = useCallback(async () => {
    if (ticketIds.length === 0) return;

    setIsLoading(true);
    setError(null);

    try {
      const promises = ticketIds.map(async (ticketId) => {
        try {
          const response = await api.messages.getUnreadCount.fetch({ ticketId });
          return {
            ticketId,
            count: response.success ? response.data.unreadCount : 0,
          };
        } catch (error) {
          console.error(`Failed to fetch unread count for ticket ${ticketId}:`, error);
          return { ticketId, count: 0 };
        }
      });

      const results = await Promise.all(promises);
      const newCounts = results.reduce((acc, { ticketId, count }) => {
        acc[ticketId] = count;
        return acc;
      }, {} as Record<string, number>);

      setUnreadCounts(newCounts);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to fetch unread counts");
    } finally {
      setIsLoading(false);
    }
  }, [ticketIds]);

  // Update unread count for a specific ticket
  const updateUnreadCount = useCallback((ticketId: string, count: number) => {
    setUnreadCounts(prev => ({
      ...prev,
      [ticketId]: count,
    }));
  }, []);

  // Mark ticket as read
  const markTicketAsRead = useCallback((ticketId: string) => {
    updateUnreadCount(ticketId, 0);
  }, [updateUnreadCount]);

  // Get total unread count across all tickets
  const totalUnreadCount = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);

  useEffect(() => {
    fetchUnreadCounts();
  }, [fetchUnreadCounts]);

  return {
    unreadCounts,
    totalUnreadCount,
    isLoading,
    error,
    updateUnreadCount,
    markTicketAsRead,
    refreshUnreadCounts: fetchUnreadCounts,
  };
}

// Hook for real-time unread message updates
export function useRealtimeUnreadMessages(ticketId?: string) {
  const [lastMessageTimestamp, setLastMessageTimestamp] = useState<Date>(new Date());
  
  const { unreadCount, markAsRead, refreshUnreadCount } = useUnreadMessages({
    ticketId,
    refreshInterval: 5000, // More frequent updates for real-time
  });

  // Simulate real-time updates (in a real app, you'd use WebSocket)
  const handleNewMessage = useCallback((messageTimestamp: Date) => {
    setLastMessageTimestamp(messageTimestamp);
    // Refresh unread count when new message arrives
    setTimeout(() => {
      refreshUnreadCount();
    }, 1000);
  }, [refreshUnreadCount]);

  // Auto-mark as read when user is actively viewing
  const markAsReadWhenViewing = useCallback(() => {
    if (unreadCount > 0) {
      markAsRead();
    }
  }, [unreadCount, markAsRead]);

  return {
    unreadCount,
    lastMessageTimestamp,
    markAsRead,
    markAsReadWhenViewing,
    handleNewMessage,
    refreshUnreadCount,
  };
}

// Hook for managing read receipts and user presence
export function useMessageReadReceipts(ticketId?: string) {
  const [readReceipts, setReadReceipts] = useState<Record<string, {
    userId: string;
    userName: string;
    readAt: Date;
  }[]>>({});

  const updateLastSeenMutation = api.participants.updateLastSeen.useMutation({
    onError: (error) => {
      console.error("Failed to update last seen:", error);
    },
  });

  const updateLastSeen = useCallback(async () => {
    if (!ticketId) return;

    try {
      await updateLastSeenMutation.mutateAsync({
        ticketId,
        userId: "", // Will be set by the server to current user
      });
    } catch (error) {
      console.error("Failed to update last seen:", error);
    }
  }, [ticketId, updateLastSeenMutation]);

  // Update read receipts for a message
  const updateReadReceipts = useCallback((messageId: string, receipts: {
    userId: string;
    userName: string;
    readAt: Date;
  }[]) => {
    setReadReceipts(prev => ({
      ...prev,
      [messageId]: receipts,
    }));
  }, []);

  // Get read receipts for a message
  const getReadReceipts = useCallback((messageId: string) => {
    return readReceipts[messageId] || [];
  }, [readReceipts]);

  return {
    readReceipts,
    updateLastSeen,
    updateReadReceipts,
    getReadReceipts,
    isUpdating: updateLastSeenMutation.isLoading,
  };
}