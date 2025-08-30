"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "@/lib/api";

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  createdAt: string;
  updatedAt?: string;
  messageType: string;
  attachments?: any[];
  [key: string]: any;
}

interface CacheEntry {
  message: Message;
  timestamp: number;
  accessCount: number;
  lastAccessed: number;
}

interface CacheStats {
  size: number;
  hitRate: number;
  missRate: number;
  totalRequests: number;
  totalHits: number;
  totalMisses: number;
  memoryUsage: number; // in bytes
}

interface MessageCacheOptions {
  maxSize?: number;
  ttl?: number; // Time to live in milliseconds
  enablePersistence?: boolean;
  enableCompression?: boolean;
  syncInterval?: number;
  prefetchCount?: number;
}

// LRU Cache implementation for messages
class MessageLRUCache {
  private cache = new Map<string, CacheEntry>();
  private maxSize: number;
  private ttl: number;
  private stats: CacheStats;

  constructor(maxSize = 1000, ttl = 3600000) { // 1 hour default TTL
    this.maxSize = maxSize;
    this.ttl = ttl;
    this.stats = {
      size: 0,
      hitRate: 0,
      missRate: 0,
      totalRequests: 0,
      totalHits: 0,
      totalMisses: 0,
      memoryUsage: 0
    };
  }

  get(messageId: string): Message | null {
    this.stats.totalRequests++;
    
    const entry = this.cache.get(messageId);
    
    if (!entry) {
      this.stats.totalMisses++;
      this.updateRates();
      return null;
    }

    // Check if entry has expired
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(messageId);
      this.stats.totalMisses++;
      this.updateRates();
      return null;
    }

    // Update access information
    entry.accessCount++;
    entry.lastAccessed = Date.now();
    
    // Move to end (most recently used)
    this.cache.delete(messageId);
    this.cache.set(messageId, entry);
    
    this.stats.totalHits++;
    this.updateRates();
    
    return entry.message;
  }

  set(messageId: string, message: Message): void {
    const now = Date.now();
    
    // If already exists, update it
    if (this.cache.has(messageId)) {
      const existingEntry = this.cache.get(messageId)!;
      existingEntry.message = message;
      existingEntry.timestamp = now;
      existingEntry.lastAccessed = now;
      return;
    }

    // If cache is full, remove least recently used
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    // Add new entry
    this.cache.set(messageId, {
      message,
      timestamp: now,
      accessCount: 1,
      lastAccessed: now
    });

    this.updateStats();
  }

  delete(messageId: string): boolean {
    const deleted = this.cache.delete(messageId);
    if (deleted) {
      this.updateStats();
    }
    return deleted;
  }

  clear(): void {
    this.cache.clear();
    this.updateStats();
  }

  has(messageId: string): boolean {
    const entry = this.cache.get(messageId);
    if (!entry) return false;
    
    // Check if expired
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(messageId);
      return false;
    }
    
    return true;
  }

  getStats(): CacheStats {
    return { ...this.stats };
  }

  // Get all messages in chronological order
  getAllMessages(): Message[] {
    const now = Date.now();
    const validEntries: CacheEntry[] = [];

    // Filter out expired entries
    for (const [messageId, entry] of this.cache.entries()) {
      if (now - entry.timestamp <= this.ttl) {
        validEntries.push(entry);
      } else {
        this.cache.delete(messageId);
      }
    }

    // Sort by creation date
    return validEntries
      .sort((a, b) => new Date(a.message.createdAt).getTime() - new Date(b.message.createdAt).getTime())
      .map(entry => entry.message);
  }

  // Clean up expired entries
  cleanup(): number {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [messageId, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.ttl) {
        this.cache.delete(messageId);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      this.updateStats();
    }

    return cleanedCount;
  }

  private updateStats(): void {
    this.stats.size = this.cache.size;
    
    // Estimate memory usage
    let memoryUsage = 0;
    for (const entry of this.cache.values()) {
      memoryUsage += this.estimateMessageSize(entry.message);
      memoryUsage += 64; // Overhead for cache entry
    }
    this.stats.memoryUsage = memoryUsage;
  }

  private updateRates(): void {
    if (this.stats.totalRequests > 0) {
      this.stats.hitRate = (this.stats.totalHits / this.stats.totalRequests) * 100;
      this.stats.missRate = (this.stats.totalMisses / this.stats.totalRequests) * 100;
    }
  }

  private estimateMessageSize(message: Message): number {
    return JSON.stringify(message).length * 2; // Rough estimate for UTF-16
  }
}

export const useMessageCache = (
  ticketId: string,
  options: MessageCacheOptions = {}
) => {
  const {
    maxSize = 1000,
    ttl = 3600000, // 1 hour
    enablePersistence = true,
    enableCompression = false,
    syncInterval = 30000, // 30 seconds
    prefetchCount = 50
  } = options;

  const cacheRef = useRef<MessageLRUCache>(new MessageLRUCache(maxSize, ttl));
  const [cacheStats, setCacheStats] = useState<CacheStats>(cacheRef.current.getStats());
  const [isLoading, setIsLoading] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  
  const syncTimerRef = useRef<NodeJS.Timeout>();
  const utils = api.useUtils();

  // Get storage key for persistence
  const getStorageKey = useCallback(() => {
    return `message_cache_${ticketId}`;
  }, [ticketId]);

  // Load cache from localStorage
  const loadFromStorage = useCallback(async () => {
    if (!enablePersistence || typeof window === 'undefined') return;

    try {
      const storageKey = getStorageKey();
      const cached = localStorage.getItem(storageKey);
      
      if (cached) {
        const data = JSON.parse(cached);
        
        if (data.messages && Array.isArray(data.messages)) {
          data.messages.forEach((message: Message) => {
            cacheRef.current.set(message.id, message);
          });
          
          console.log(`Loaded ${data.messages.length} messages from cache`);
        }
      }
    } catch (error) {
      console.error('Error loading cache from storage:', error);
    }
  }, [enablePersistence, getStorageKey]);

  // Save cache to localStorage
  const saveToStorage = useCallback(async () => {
    if (!enablePersistence || typeof window === 'undefined') return;

    try {
      const storageKey = getStorageKey();
      const messages = cacheRef.current.getAllMessages();
      
      const data = {
        messages,
        timestamp: Date.now(),
        ticketId
      };

      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving cache to storage:', error);
      
      // If storage is full, try to clear old caches
      if (error instanceof DOMException && error.code === 22) {
        try {
          // Clear old message caches
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('message_cache_') && key !== getStorageKey()) {
              localStorage.removeItem(key);
            }
          }
          
          // Try saving again
          localStorage.setItem(getStorageKey(), JSON.stringify(data));
        } catch (retryError) {
          console.error('Failed to save cache even after cleanup:', retryError);
        }
      }
    }
  }, [enablePersistence, getStorageKey, ticketId]);

  // Fetch messages from server
  const fetchMessages = useCallback(async (
    cursor?: string,
    limit = prefetchCount
  ): Promise<Message[]> => {
    try {
      setIsLoading(true);
      
      const result = await utils.support.messages.getByTicket.fetch({
        ticketId,
        cursor,
        limit
      });

      if (result.success && result.data) {
        // Cache the fetched messages
        result.data.forEach((message: Message) => {
          cacheRef.current.set(message.id, message);
        });

        // Update stats
        setCacheStats(cacheRef.current.getStats());
        
        return result.data;
      }
      
      return [];
    } catch (error) {
      console.error('Error fetching messages:', error);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [ticketId, prefetchCount, utils]);

  // Get message from cache or fetch if not available
  const getMessage = useCallback(async (messageId: string): Promise<Message | null> => {
    // Try cache first
    const cached = cacheRef.current.get(messageId);
    if (cached) {
      return cached;
    }

    // Fetch from server
    try {
      const result = await utils.support.messages.getById.fetch({ messageId });
      
      if (result.success && result.data) {
        cacheRef.current.set(messageId, result.data);
        setCacheStats(cacheRef.current.getStats());
        return result.data;
      }
    } catch (error) {
      console.error('Error fetching message:', error);
    }

    return null;
  }, [utils]);

  // Get multiple messages efficiently
  const getMessages = useCallback(async (messageIds: string[]): Promise<Message[]> => {
    const results: Message[] = [];
    const uncachedIds: string[] = [];

    // Check cache for each message
    messageIds.forEach(id => {
      const cached = cacheRef.current.get(id);
      if (cached) {
        results.push(cached);
      } else {
        uncachedIds.push(id);
      }
    });

    // Fetch uncached messages in batch
    if (uncachedIds.length > 0) {
      try {
        const batchResult = await utils.support.messages.getBatch.fetch({
          messageIds: uncachedIds
        });

        if (batchResult.success && batchResult.data) {
          batchResult.data.forEach((message: Message) => {
            cacheRef.current.set(message.id, message);
            results.push(message);
          });
        }
      } catch (error) {
        console.error('Error fetching message batch:', error);
      }
    }

    setCacheStats(cacheRef.current.getStats());
    
    // Sort by creation date
    return results.sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [utils]);

  // Add or update message in cache
  const setMessage = useCallback((message: Message) => {
    cacheRef.current.set(message.id, message);
    setCacheStats(cacheRef.current.getStats());
  }, []);

  // Remove message from cache
  const removeMessage = useCallback((messageId: string) => {
    cacheRef.current.delete(messageId);
    setCacheStats(cacheRef.current.getStats());
  }, []);

  // Get all cached messages for the ticket
  const getAllCachedMessages = useCallback((): Message[] => {
    return cacheRef.current.getAllMessages();
  }, []);

  // Sync cache with server
  const syncWithServer = useCallback(async () => {
    try {
      const cachedMessages = getAllCachedMessages();
      const lastMessage = cachedMessages[cachedMessages.length - 1];
      
      // Fetch newer messages
      const result = await utils.support.messages.getByTicket.fetch({
        ticketId,
        after: lastMessage?.createdAt,
        limit: 100
      });

      if (result.success && result.data) {
        let newCount = 0;
        
        result.data.forEach((message: Message) => {
          if (!cacheRef.current.has(message.id)) {
            cacheRef.current.set(message.id, message);
            newCount++;
          }
        });

        if (newCount > 0) {
          setCacheStats(cacheRef.current.getStats());
          console.log(`Synced ${newCount} new messages`);
        }
      }

      setLastSync(new Date());
    } catch (error) {
      console.error('Error syncing with server:', error);
    }
  }, [ticketId, getAllCachedMessages, utils]);

  // Clear cache
  const clearCache = useCallback(() => {
    cacheRef.current.clear();
    setCacheStats(cacheRef.current.getStats());
    
    if (enablePersistence) {
      try {
        localStorage.removeItem(getStorageKey());
      } catch (error) {
        console.error('Error clearing cache from storage:', error);
      }
    }
  }, [enablePersistence, getStorageKey]);

  // Cleanup expired entries
  const cleanup = useCallback(() => {
    const cleanedCount = cacheRef.current.cleanup();
    if (cleanedCount > 0) {
      setCacheStats(cacheRef.current.getStats());
      console.log(`Cleaned up ${cleanedCount} expired cache entries`);
    }
    return cleanedCount;
  }, []);

  // Initialize cache
  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  // Set up periodic sync
  useEffect(() => {
    if (syncInterval > 0) {
      syncTimerRef.current = setInterval(syncWithServer, syncInterval);
      
      return () => {
        if (syncTimerRef.current) {
          clearInterval(syncTimerRef.current);
        }
      };
    }
  }, [syncInterval, syncWithServer]);

  // Save to storage periodically
  useEffect(() => {
    const saveInterval = setInterval(saveToStorage, 60000); // Save every minute
    
    return () => clearInterval(saveInterval);
  }, [saveToStorage]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      saveToStorage();
      
      if (syncTimerRef.current) {
        clearInterval(syncTimerRef.current);
      }
    };
  }, [saveToStorage]);

  return {
    // Core methods
    getMessage,
    getMessages,
    setMessage,
    removeMessage,
    getAllCachedMessages,
    
    // Cache management
    clearCache,
    cleanup,
    syncWithServer,
    
    // Batch operations
    fetchMessages,
    
    // State
    cacheStats,
    isLoading,
    lastSync,
    
    // Utilities
    has: (messageId: string) => cacheRef.current.has(messageId),
    size: () => cacheRef.current.getStats().size
  };
};