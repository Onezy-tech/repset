"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "@/lib/api";

interface UserPresenceData {
  userId: string;
  isOnline: boolean;
  lastSeenAt: Date;
  isTyping: boolean;
}

interface UseUserPresenceOptions {
  ticketId?: string;
  userId?: string;
  updateInterval?: number;
  enabled?: boolean;
}

export function useUserPresence(options: UseUserPresenceOptions = {}) {
  const { ticketId, userId, updateInterval = 30000, enabled = true } = options;
  
  const [presenceData, setPresenceData] = useState<Record<string, UserPresenceData>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const intervalRef = useRef<NodeJS.Timeout>();
  const lastActivityRef = useRef<Date>(new Date());

  // Update last seen mutation
  const updateLastSeenMutation = api.participants.updateLastSeen.useMutation({
    onError: (error) => {
      console.error("Failed to update last seen:", error);
    },
  });

  // Update user's last seen timestamp
  const updateLastSeen = useCallback(async () => {
    if (!ticketId || !enabled) return;

    try {
      await updateLastSeenMutation.mutateAsync({
        ticketId,
        userId: userId || "", // Server will use current user if not provided
      });
      lastActivityRef.current = new Date();
    } catch (error) {
      console.error("Failed to update last seen:", error);
    }
  }, [ticketId, userId, enabled, updateLastSeenMutation]);

  // Fetch participants and their presence
  const { data: participantsData, refetch: refetchParticipants } = api.participants.list.useQuery(
    { ticketId: ticketId! },
    {
      enabled: enabled && !!ticketId,
      refetchInterval: updateInterval,
      onSuccess: (data) => {
        if (data.success) {
          const newPresenceData: Record<string, UserPresenceData> = {};
          
          data.data.forEach((participant) => {
            newPresenceData[participant.userId] = {
              userId: participant.userId,
              isOnline: participant.isOnline || false,
              lastSeenAt: participant.lastSeenAt || participant.joinedAt,
              isTyping: false, // Will be updated by typing events
            };
          });
          
          setPresenceData(newPresenceData);
        }
      },
      onError: (error) => {
        setError(error.message);
      },
    }
  );

  // Update typing status
  const updateTypingStatus = useCallback((userId: string, isTyping: boolean) => {
    setPresenceData(prev => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        isTyping,
      },
    }));
  }, []);

  // Set user as online
  const setUserOnline = useCallback((userId: string) => {
    setPresenceData(prev => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        isOnline: true,
        lastSeenAt: new Date(),
      },
    }));
  }, []);

  // Set user as offline
  const setUserOffline = useCallback((userId: string) => {
    setPresenceData(prev => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        isOnline: false,
        isTyping: false,
      },
    }));
  }, []);

  // Auto-update last seen on activity
  useEffect(() => {
    if (!enabled || !ticketId) return;

    const handleActivity = () => {
      const now = new Date();
      const timeSinceLastUpdate = now.getTime() - lastActivityRef.current.getTime();
      
      // Update if more than 30 seconds since last update
      if (timeSinceLastUpdate > 30000) {
        updateLastSeen();
      }
    };

    // Listen for user activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(event => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Set up interval for regular updates
    intervalRef.current = setInterval(() => {
      updateLastSeen();
    }, updateInterval);

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity);
      });
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, ticketId, updateInterval, updateLastSeen]);

  // Get presence for a specific user
  const getUserPresence = useCallback((userId: string) => {
    return presenceData[userId] || {
      userId,
      isOnline: false,
      lastSeenAt: new Date(),
      isTyping: false,
    };
  }, [presenceData]);

  // Get all online users
  const getOnlineUsers = useCallback(() => {
    return Object.values(presenceData).filter(user => user.isOnline);
  }, [presenceData]);

  // Get all typing users
  const getTypingUsers = useCallback(() => {
    return Object.values(presenceData).filter(user => user.isTyping);
  }, [presenceData]);

  return {
    presenceData,
    isLoading: isLoading || updateLastSeenMutation.isLoading,
    error,
    updateLastSeen,
    updateTypingStatus,
    setUserOnline,
    setUserOffline,
    getUserPresence,
    getOnlineUsers,
    getTypingUsers,
    refreshPresence: refetchParticipants,
  };
}

// Hook for managing typing indicators
export function useTypingIndicator(ticketId?: string) {
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [isTyping, setIsTyping] = useState(false);
  
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const { updateTypingStatus } = useUserPresence({ ticketId });

  // Start typing
  const startTyping = useCallback((userId?: string) => {
    if (!userId) return;
    
    setTypingUsers(prev => new Set([...prev, userId]));
    updateTypingStatus(userId, true);
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set timeout to stop typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      setTypingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
      updateTypingStatus(userId, false);
    }, 3000);
  }, [updateTypingStatus]);

  // Stop typing
  const stopTyping = useCallback((userId?: string) => {
    if (!userId) return;
    
    setTypingUsers(prev => {
      const newSet = new Set(prev);
      newSet.delete(userId);
      return newSet;
    });
    updateTypingStatus(userId, false);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  }, [updateTypingStatus]);

  // Handle current user typing
  const handleTyping = useCallback(() => {
    if (!isTyping) {
      setIsTyping(true);
      // In a real app, you'd emit this to other users via WebSocket
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      // In a real app, you'd emit stop typing to other users
    }, 1000);
  }, [isTyping]);

  // Handle stop typing
  const handleStopTyping = useCallback(() => {
    setIsTyping(false);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return {
    typingUsers: Array.from(typingUsers),
    isTyping,
    startTyping,
    stopTyping,
    handleTyping,
    handleStopTyping,
  };
}

// Hook for managing user activity detection
export function useUserActivity() {
  const [isActive, setIsActive] = useState(true);
  const [lastActivity, setLastActivity] = useState(new Date());
  
  const inactivityTimeoutRef = useRef<NodeJS.Timeout>();

  const handleActivity = useCallback(() => {
    setIsActive(true);
    setLastActivity(new Date());
    
    // Clear existing timeout
    if (inactivityTimeoutRef.current) {
      clearTimeout(inactivityTimeoutRef.current);
    }
    
    // Set user as inactive after 5 minutes of no activity
    inactivityTimeoutRef.current = setTimeout(() => {
      setIsActive(false);
    }, 5 * 60 * 1000);
  }, []);

  useEffect(() => {
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    events.forEach(event => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Initial activity
    handleActivity();

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity);
      });
      
      if (inactivityTimeoutRef.current) {
        clearTimeout(inactivityTimeoutRef.current);
      }
    };
  }, [handleActivity]);

  return {
    isActive,
    lastActivity,
  };
}