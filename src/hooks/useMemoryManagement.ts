"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface MemoryStats {
  messageCount: number;
  estimatedMemoryUsage: number; // in MB
  cacheSize: number;
  lastCleanup: Date | null;
}

interface MemoryManagementOptions {
  maxMessages?: number;
  maxMemoryMB?: number;
  cleanupInterval?: number; // in milliseconds
  enableAutoCleanup?: boolean;
  messageRetentionTime?: number; // in milliseconds
}

interface Message {
  id: string;
  content: string;
  createdAt: string;
  attachments?: any[];
  [key: string]: any;
}

// Estimate memory usage of a message in bytes
const estimateMessageSize = (message: Message): number => {
  let size = 0;
  
  // Base message properties
  size += (message.id?.length || 0) * 2; // UTF-16 encoding
  size += (message.content?.length || 0) * 2;
  size += (message.senderName?.length || 0) * 2;
  size += 100; // Base object overhead
  
  // Attachments
  if (message.attachments) {
    message.attachments.forEach(attachment => {
      size += (attachment.fileName?.length || 0) * 2;
      size += (attachment.fileUrl?.length || 0) * 2;
      size += 50; // Attachment object overhead
    });
  }
  
  // Other properties
  Object.keys(message).forEach(key => {
    if (!['id', 'content', 'senderName', 'attachments'].includes(key)) {
      const value = message[key];
      if (typeof value === 'string') {
        size += value.length * 2;
      } else if (typeof value === 'number') {
        size += 8;
      } else if (typeof value === 'boolean') {
        size += 4;
      } else if (value && typeof value === 'object') {
        size += JSON.stringify(value).length * 2;
      }
    }
  });
  
  return size;
};

// Get browser memory information if available
const getMemoryInfo = (): any => {
  // @ts-ignore - performance.memory is not in all browsers
  return (performance as any).memory || null;
};

export const useMemoryManagement = (
  messages: Message[],
  options: MemoryManagementOptions = {}
) => {
  const {
    maxMessages = 1000,
    maxMemoryMB = 50,
    cleanupInterval = 300000, // 5 minutes
    enableAutoCleanup = true,
    messageRetentionTime = 3600000 // 1 hour
  } = options;

  const [memoryStats, setMemoryStats] = useState<MemoryStats>({
    messageCount: 0,
    estimatedMemoryUsage: 0,
    cacheSize: 0,
    lastCleanup: null
  });

  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const cleanupTimerRef = useRef<NodeJS.Timeout>();
  const messageCache = useRef<Map<string, Message>>(new Map());
  const messageSizes = useRef<Map<string, number>>(new Map());

  // Calculate current memory usage
  const calculateMemoryUsage = useCallback(() => {
    let totalSize = 0;
    
    messages.forEach(message => {
      let messageSize = messageSizes.current.get(message.id);
      
      if (!messageSize) {
        messageSize = estimateMessageSize(message);
        messageSizes.current.set(message.id, messageSize);
      }
      
      totalSize += messageSize;
    });

    // Add cache overhead
    const cacheOverhead = messageCache.current.size * 100; // Estimated overhead per cached item
    totalSize += cacheOverhead;

    return {
      messageCount: messages.length,
      estimatedMemoryUsage: totalSize / (1024 * 1024), // Convert to MB
      cacheSize: messageCache.current.size,
      lastCleanup: memoryStats.lastCleanup
    };
  }, [messages, memoryStats.lastCleanup]);

  // Clean up old messages and cache entries
  const performCleanup = useCallback(async () => {
    if (isCleaningUp) return;
    
    setIsCleaningUp(true);
    
    try {
      const now = Date.now();
      let cleanedCount = 0;

      // Clean up message size cache for messages that no longer exist
      const currentMessageIds = new Set(messages.map(m => m.id));
      
      for (const [messageId] of messageSizes.current) {
        if (!currentMessageIds.has(messageId)) {
          messageSizes.current.delete(messageId);
          cleanedCount++;
        }
      }

      // Clean up message cache based on retention time
      for (const [messageId, message] of messageCache.current) {
        const messageAge = now - new Date(message.createdAt).getTime();
        
        if (messageAge > messageRetentionTime || !currentMessageIds.has(messageId)) {
          messageCache.current.delete(messageId);
          cleanedCount++;
        }
      }

      // Clean up any object URLs that might be cached
      if (typeof window !== 'undefined' && window.URL) {
        // This would need to be coordinated with file attachment cache
        // For now, we'll just log the cleanup
        }

      // Force garbage collection if available (development only)
      if (process.env.NODE_ENV === 'development' && (window as any).gc) {
        (window as any).gc();
      }

      setMemoryStats(prev => ({
        ...calculateMemoryUsage(),
        lastCleanup: new Date()
      }));

    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error during memory cleanup:', error);
    } finally {
      setIsCleaningUp(false);
    }
  }, [isCleaningUp, messages, messageRetentionTime, calculateMemoryUsage]);

  // Check if cleanup is needed
  const shouldCleanup = useCallback(() => {
    const stats = calculateMemoryUsage();
    
    return (
      stats.messageCount > maxMessages ||
      stats.estimatedMemoryUsage > maxMemoryMB ||
      stats.cacheSize > maxMessages * 0.5 // Clean cache when it's 50% of max messages
    );
  }, [calculateMemoryUsage, maxMessages, maxMemoryMB]);

  // Manual cleanup trigger
  const triggerCleanup = useCallback(() => {
    performCleanup();
  }, [performCleanup]);

  // Get memory recommendations
  const getMemoryRecommendations = useCallback(() => {
    const stats = calculateMemoryUsage();
    const recommendations: string[] = [];

    if (stats.messageCount > maxMessages * 0.8) {
      recommendations.push('Consider implementing message pagination or virtualization');
    }

    if (stats.estimatedMemoryUsage > maxMemoryMB * 0.8) {
      recommendations.push('Memory usage is high, consider reducing message retention time');
    }

    if (stats.cacheSize > maxMessages * 0.3) {
      recommendations.push('Cache size is large, consider more frequent cleanup');
    }

    // Browser-specific recommendations
    const memoryInfo = getMemoryInfo();
    if (memoryInfo) {
      const usedPercent = (memoryInfo.usedJSHeapSize / memoryInfo.totalJSHeapSize) * 100;
      
      if (usedPercent > 80) {
        recommendations.push('Browser memory usage is high, consider refreshing the page');
      }
    }

    return recommendations;
  }, [calculateMemoryUsage, maxMessages, maxMemoryMB]);

  // Get detailed memory breakdown
  const getMemoryBreakdown = useCallback(() => {
    const breakdown = {
      messages: 0,
      attachments: 0,
      cache: 0,
      overhead: 0
    };

    messages.forEach(message => {
      const messageSize = estimateMessageSize(message);
      
      if (message.attachments && message.attachments.length > 0) {
        // Estimate attachment metadata size
        const attachmentSize = message.attachments.reduce((acc, att) => {
          return acc + (att.fileName?.length || 0) * 2 + (att.fileUrl?.length || 0) * 2 + 50;
        }, 0);
        
        breakdown.attachments += attachmentSize;
        breakdown.messages += messageSize - attachmentSize;
      } else {
        breakdown.messages += messageSize;
      }
    });

    breakdown.cache = messageCache.current.size * 100;
    breakdown.overhead = messages.length * 50; // Estimated React/DOM overhead

    return breakdown;
  }, [messages]);

  // Update memory stats when messages change
  useEffect(() => {
    const newStats = calculateMemoryUsage();
    setMemoryStats(newStats);

    // Check if automatic cleanup is needed
    if (enableAutoCleanup && shouldCleanup()) {
      performCleanup();
    }
  }, [messages, calculateMemoryUsage, enableAutoCleanup, shouldCleanup, performCleanup]);

  // Set up automatic cleanup interval
  useEffect(() => {
    if (enableAutoCleanup) {
      cleanupTimerRef.current = setInterval(() => {
        if (shouldCleanup()) {
          performCleanup();
        }
      }, cleanupInterval);

      return () => {
        if (cleanupTimerRef.current) {
          clearInterval(cleanupTimerRef.current);
        }
      };
    }
    // Return undefined explicitly when auto cleanup is disabled
    return undefined;
  }, [enableAutoCleanup, cleanupInterval, shouldCleanup, performCleanup]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cleanupTimerRef.current) {
        clearInterval(cleanupTimerRef.current);
      }
      
      // Final cleanup
      messageCache.current.clear();
      messageSizes.current.clear();
    };
  }, []);

  // Monitor browser memory if available
  const [browserMemoryInfo, setBrowserMemoryInfo] = useState<any>(null);

  useEffect(() => {
    const updateBrowserMemory = () => {
      const memInfo = getMemoryInfo();
      if (memInfo) {
        setBrowserMemoryInfo({
          used: (memInfo.usedJSHeapSize / (1024 * 1024)).toFixed(2),
          total: (memInfo.totalJSHeapSize / (1024 * 1024)).toFixed(2),
          limit: (memInfo.jsHeapSizeLimit / (1024 * 1024)).toFixed(2),
          usedPercent: ((memInfo.usedJSHeapSize / memInfo.totalJSHeapSize) * 100).toFixed(1)
        });
      }
    };

    updateBrowserMemory();
    const interval = setInterval(updateBrowserMemory, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, []);

  return {
    memoryStats,
    isCleaningUp,
    triggerCleanup,
    shouldCleanup: shouldCleanup(),
    getMemoryRecommendations,
    getMemoryBreakdown,
    browserMemoryInfo,
    
    // Cache management
    addToCache: (message: Message) => {
      messageCache.current.set(message.id, message);
    },
    
    getFromCache: (messageId: string) => {
      return messageCache.current.get(messageId);
    },
    
    removeFromCache: (messageId: string) => {
      messageCache.current.delete(messageId);
      messageSizes.current.delete(messageId);
    },
    
    clearCache: () => {
      messageCache.current.clear();
      messageSizes.current.clear();
    }
  };
};
