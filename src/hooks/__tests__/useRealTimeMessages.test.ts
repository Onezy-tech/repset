import { renderHook, act } from '@testing-library/react';
import { useRealTimeMessages } from '../useRealTimeMessages';
import { toast } from 'sonner';

// Mock the API utils
vi.mock('@/lib/api', () => ({
  api: {
    useUtils: () => ({
      support: {
        tickets: {
          getById: {
            invalidate: vi.fn(),
          },
        },
      },
    }),
  },
}));

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

// Mock EventSource
const mockEventSource = {
  close: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  onopen: null as any,
  onmessage: null as any,
  onerror: null as any,
  readyState: 1,
  url: '',
  withCredentials: false,
  CONNECTING: 0,
  OPEN: 1,
  CLOSED: 2,
  dispatchEvent: vi.fn(),
};

Object.defineProperty(window, 'EventSource', {
  writable: true,
  value: vi.fn(() => mockEventSource),
});

// Mock fetch
global.fetch = vi.fn();

describe('useRealTimeMessages', () => {
  const defaultOptions = {
    ticketId: 'test-ticket-123',
    currentUserId: 'user-123',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockEventSource.close.mockClear();
    (window.EventSource as any).mockClear();
    (global.fetch as any).mockClear();
    vi.clearAllTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  describe('Connection Management', () => {
    it('should initialize with connecting status', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      expect(result.current.connectionStatus).toBe('connecting');
      expect(result.current.typingUsers).toEqual([]);
    });

    it('should create EventSource with correct URL', () => {
      renderHook(() => useRealTimeMessages(defaultOptions));
      
      expect(window.EventSource).toHaveBeenCalledWith(
        '/api/support/tickets/test-ticket-123/stream'
      );
    });

    it('should update connection status to connected on open', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      act(() => {
        if (mockEventSource.onopen) {
          mockEventSource.onopen({} as Event);
        }
      });
      
      expect(result.current.connectionStatus).toBe('connected');
    });

    it('should update last activity on connection', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      const initialActivity = result.current.lastActivity;
      
      act(() => {
        if (mockEventSource.onopen) {
          mockEventSource.onopen({} as Event);
        }
      });
      
      expect(result.current.lastActivity.getTime()).toBeGreaterThanOrEqual(initialActivity.getTime());
    });

    it('should handle connection errors and set error status', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      act(() => {
        if (mockEventSource.onerror) {
          mockEventSource.onerror({} as Event);
        }
      });
      
      expect(result.current.connectionStatus).toBe('error');
      expect(mockEventSource.close).toHaveBeenCalled();
    });

    it('should cleanup EventSource on unmount', () => {
      const { unmount } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      unmount();
      
      expect(mockEventSource.close).toHaveBeenCalled();
    });
  });

  describe('Message Event Handling', () => {
    it('should handle new message events', () => {
      const onNewMessage = vi.fn();
      const { result } = renderHook(() => 
        useRealTimeMessages({ ...defaultOptions, onNewMessage })
      );
      
      const messageEvent = {
        data: JSON.stringify({
          type: 'NEW_MESSAGE',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: {
            message: {
              id: 'msg-123',
              content: 'Hello world',
              senderId: 'other-user',
              senderName: 'Other User',
              createdAt: '2024-01-01T12:00:00Z',
              messageType: 'TEXT',
            },
          },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(messageEvent as MessageEvent);
        }
      });
      
      expect(onNewMessage).toHaveBeenCalledWith({
        id: 'msg-123',
        content: 'Hello world',
        senderId: 'other-user',
        senderName: 'Other User',
        createdAt: '2024-01-01T12:00:00Z',
        messageType: 'TEXT',
      });
    });

    it('should handle message updated events', () => {
      const onMessageUpdated = vi.fn();
      const { result } = renderHook(() => 
        useRealTimeMessages({ ...defaultOptions, onMessageUpdated })
      );
      
      const updateEvent = {
        data: JSON.stringify({
          type: 'MESSAGE_UPDATED',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: {
            message: {
              id: 'msg-123',
              content: 'Updated message',
              senderId: 'other-user',
            },
          },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(updateEvent as MessageEvent);
        }
      });
      
      expect(onMessageUpdated).toHaveBeenCalledWith({
        id: 'msg-123',
        content: 'Updated message',
        senderId: 'other-user',
      });
    });

    it('should handle message deleted events', () => {
      const onMessageDeleted = vi.fn();
      const { result } = renderHook(() => 
        useRealTimeMessages({ ...defaultOptions, onMessageDeleted })
      );
      
      const deleteEvent = {
        data: JSON.stringify({
          type: 'MESSAGE_DELETED',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: {
            messageId: 'msg-123',
          },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(deleteEvent as MessageEvent);
        }
      });
      
      expect(onMessageDeleted).toHaveBeenCalledWith('msg-123');
    });

    it('should update last activity on message events', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      const initialActivity = result.current.lastActivity;
      
      const messageEvent = {
        data: JSON.stringify({
          type: 'NEW_MESSAGE',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: { message: { id: 'msg-123' } },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(messageEvent as MessageEvent);
        }
      });
      
      expect(result.current.lastActivity.getTime()).toBeGreaterThan(initialActivity.getTime());
    });
  });

  describe('Typing Indicators', () => {
    it('should handle typing events from other users', () => {
      const onTyping = vi.fn();
      const { result } = renderHook(() => 
        useRealTimeMessages({ ...defaultOptions, onTyping })
      );
      
      const typingEvent = {
        data: JSON.stringify({
          type: 'TYPING',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: { isTyping: true },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(typingEvent as MessageEvent);
        }
      });
      
      expect(result.current.typingUsers).toContain('other-user');
      expect(onTyping).toHaveBeenCalledWith('other-user', true);
    });

    it('should not add current user to typing users', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      const typingEvent = {
        data: JSON.stringify({
          type: 'TYPING',
          ticketId: 'test-ticket-123',
          userId: 'user-123', // Same as currentUserId
          data: { isTyping: true },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(typingEvent as MessageEvent);
        }
      });
      
      expect(result.current.typingUsers).not.toContain('user-123');
    });

    it('should remove user from typing when they stop typing', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // User starts typing
      const startTypingEvent = {
        data: JSON.stringify({
          type: 'TYPING',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: { isTyping: true },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(startTypingEvent as MessageEvent);
        }
      });
      
      expect(result.current.typingUsers).toContain('other-user');
      
      // User stops typing
      const stopTypingEvent = {
        data: JSON.stringify({
          type: 'TYPING',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: { isTyping: false },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(stopTypingEvent as MessageEvent);
        }
      });
      
      expect(result.current.typingUsers).not.toContain('other-user');
    });

    it('should handle multiple users typing simultaneously', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // First user starts typing
      const user1TypingEvent = {
        data: JSON.stringify({
          type: 'TYPING',
          ticketId: 'test-ticket-123',
          userId: 'user-1',
          data: { isTyping: true },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      // Second user starts typing
      const user2TypingEvent = {
        data: JSON.stringify({
          type: 'TYPING',
          ticketId: 'test-ticket-123',
          userId: 'user-2',
          data: { isTyping: true },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(user1TypingEvent as MessageEvent);
          mockEventSource.onmessage(user2TypingEvent as MessageEvent);
        }
      });
      
      expect(result.current.typingUsers).toContain('user-1');
      expect(result.current.typingUsers).toContain('user-2');
      expect(result.current.typingUsers).toHaveLength(2);
    });

    it('should send typing indicator correctly', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });
      
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      await act(async () => {
        result.current.sendTypingIndicator(true);
      });
      
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/support/tickets/test-ticket-123/typing',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            isTyping: true,
            userId: 'user-123',
            timestamp: expect.any(String),
          }),
        }
      );
    });

    it('should handle typing indicator errors gracefully', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Network error'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation();
      
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      await act(async () => {
        result.current.sendTypingIndicator(true);
      });
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Error sending typing indicator:',
        expect.any(Error)
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('User Presence Events', () => {
    it('should handle user joined events', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation();
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      const joinEvent = {
        data: JSON.stringify({
          type: 'USER_JOINED',
          ticketId: 'test-ticket-123',
          userId: 'new-user',
          data: {},
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(joinEvent as MessageEvent);
        }
      });
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'User new-user joined ticket test-ticket-123'
      );
      
      consoleSpy.mockRestore();
    });

    it('should handle user left events and remove from typing users', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation();
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // First, add user to typing users
      const typingEvent = {
        data: JSON.stringify({
          type: 'TYPING',
          ticketId: 'test-ticket-123',
          userId: 'leaving-user',
          data: { isTyping: true },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(typingEvent as MessageEvent);
        }
      });
      
      expect(result.current.typingUsers).toContain('leaving-user');
      
      // Then user leaves
      const leaveEvent = {
        data: JSON.stringify({
          type: 'USER_LEFT',
          ticketId: 'test-ticket-123',
          userId: 'leaving-user',
          data: {},
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(leaveEvent as MessageEvent);
        }
      });
      
      expect(result.current.typingUsers).not.toContain('leaving-user');
      expect(consoleSpy).toHaveBeenCalledWith(
        'User leaving-user left ticket test-ticket-123'
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('Error Handling and Resilience', () => {
    it('should handle malformed message data gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation();
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      const malformedEvent = {
        data: 'invalid json',
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(malformedEvent as MessageEvent);
        }
      });
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Error parsing real-time message:',
        expect.any(Error)
      );
      
      consoleSpy.mockRestore();
    });

    it('should handle missing message data gracefully', () => {
      const onNewMessage = vi.fn();
      const { result } = renderHook(() => 
        useRealTimeMessages({ ...defaultOptions, onNewMessage })
      );
      
      const eventWithoutMessage = {
        data: JSON.stringify({
          type: 'NEW_MESSAGE',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: {}, // No message data
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(eventWithoutMessage as MessageEvent);
        }
      });
      
      expect(onNewMessage).not.toHaveBeenCalled();
    });

    it('should handle unknown event types gracefully', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      const unknownEvent = {
        data: JSON.stringify({
          type: 'UNKNOWN_EVENT',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: {},
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(unknownEvent as MessageEvent);
        }
      });
      
      // Should not crash or cause errors
      expect(result.current.connectionStatus).toBe('connecting');
    });
  });

  describe('Connection Retry Logic', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should retry connection with exponential backoff', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Simulate connection error
      act(() => {
        if (mockEventSource.onerror) {
          mockEventSource.onerror({} as Event);
        }
      });
      
      expect(result.current.connectionStatus).toBe('error');
      expect(mockEventSource.close).toHaveBeenCalled();
      
      // Fast-forward time to trigger first retry (1 second)
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      
      // Should attempt to reconnect
      expect(window.EventSource).toHaveBeenCalledTimes(2);
    });

    it('should increase retry delay exponentially', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Simulate multiple connection errors
      for (let i = 0; i < 3; i++) {
        act(() => {
          if (mockEventSource.onerror) {
            mockEventSource.onerror({} as Event);
          }
        });
        
        const expectedDelay = Math.min(Math.pow(2, i) * 1000, 30000);
        act(() => {
          vi.advanceTimersByTime(expectedDelay);
        });
      }
      
      // Should have attempted multiple reconnections
      expect(window.EventSource).toHaveBeenCalledTimes(4); // Initial + 3 retries
    });

    it('should stop retrying after max attempts and show error toast', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Simulate 5 consecutive errors (max retries)
      for (let i = 0; i < 5; i++) {
        act(() => {
          if (mockEventSource.onerror) {
            mockEventSource.onerror({} as Event);
          }
        });
        
        const delay = Math.min(Math.pow(2, i) * 1000, 30000);
        act(() => {
          vi.advanceTimersByTime(delay);
        });
      }
      
      // One more error should not trigger retry
      act(() => {
        if (mockEventSource.onerror) {
          mockEventSource.onerror({} as Event);
        }
      });
      
      expect(result.current.connectionStatus).toBe('disconnected');
      expect(toast.error).toHaveBeenCalledWith(
        'Lost connection to real-time updates. Please refresh the page.'
      );
    });

    it('should reset retry count on successful connection', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Simulate error and retry
      act(() => {
        if (mockEventSource.onerror) {
          mockEventSource.onerror({} as Event);
        }
      });
      
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      
      // Simulate successful reconnection
      act(() => {
        if (mockEventSource.onopen) {
          mockEventSource.onopen({} as Event);
        }
      });
      
      expect(result.current.connectionStatus).toBe('connected');
      
      // Another error should start from retry count 0
      act(() => {
        if (mockEventSource.onerror) {
          mockEventSource.onerror({} as Event);
        }
      });
      
      act(() => {
        vi.advanceTimersByTime(1000); // Should be 1 second delay, not higher
      });
      
      expect(window.EventSource).toHaveBeenCalledTimes(4); // Initial + retry + reconnect + retry after reset
    });
  });

  describe('Manual Reconnection', () => {
    it('should allow manual reconnection', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Clear the initial EventSource call
      (window.EventSource as any).mockClear();
      
      act(() => {
        result.current.reconnect();
      });
      
      expect(window.EventSource).toHaveBeenCalledWith(
        '/api/support/tickets/test-ticket-123/stream'
      );
    });

    it('should reset retry count on manual reconnection', () => {
      vi.useFakeTimers();
      
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Simulate multiple errors to increase retry count
      for (let i = 0; i < 3; i++) {
        act(() => {
          if (mockEventSource.onerror) {
            mockEventSource.onerror({} as Event);
          }
        });
        
        act(() => {
          vi.advanceTimersByTime(Math.pow(2, i) * 1000);
        });
      }
      
      // Manual reconnection should reset retry count
      act(() => {
        result.current.reconnect();
      });
      
      // Next error should use initial delay (1 second)
      act(() => {
        if (mockEventSource.onerror) {
          mockEventSource.onerror({} as Event);
        }
      });
      
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      
      expect(window.EventSource).toHaveBeenCalledTimes(6); // Initial + 3 auto retries + manual + auto retry after manual
      
      vi.useRealTimers();
    });
  });

  describe('Heartbeat and Connection Monitoring', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should detect stale connections and reconnect', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Set connection as connected
      act(() => {
        if (mockEventSource.onopen) {
          mockEventSource.onopen({} as Event);
        }
      });
      
      expect(result.current.connectionStatus).toBe('connected');
      
      // Fast-forward time beyond heartbeat threshold (60 seconds)
      act(() => {
        vi.advanceTimersByTime(65000);
      });
      
      // Should trigger reconnection
      expect(window.EventSource).toHaveBeenCalledTimes(2);
    });

    it('should not reconnect if recent activity detected', () => {
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Set connection as connected
      act(() => {
        if (mockEventSource.onopen) {
          mockEventSource.onopen({} as Event);
        }
      });
      
      // Simulate recent message activity
      const messageEvent = {
        data: JSON.stringify({
          type: 'NEW_MESSAGE',
          ticketId: 'test-ticket-123',
          userId: 'other-user',
          data: { message: { id: 'msg-123' } },
          timestamp: '2024-01-01T12:00:00Z',
        }),
      };
      
      act(() => {
        if (mockEventSource.onmessage) {
          mockEventSource.onmessage(messageEvent as MessageEvent);
        }
      });
      
      // Fast-forward time but not beyond activity threshold
      act(() => {
        vi.advanceTimersByTime(35000);
      });
      
      // Should not trigger reconnection
      expect(window.EventSource).toHaveBeenCalledTimes(1);
    });
  });

  describe('Debounced Typing Indicator', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should auto-clear typing indicator after timeout', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Send typing indicator
      await act(async () => {
        result.current.sendTypingIndicator(true);
      });
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.stringContaining('"isTyping":true'),
        })
      );
      
      // Fast-forward time to trigger auto-clear
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      
      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.stringContaining('"isTyping":false'),
        })
      );
    });

    it('should clear previous timeout when new typing indicator sent', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });
      
      const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
      
      // Send first typing indicator
      await act(async () => {
        result.current.sendTypingIndicator(true);
      });
      
      // Send second typing indicator before timeout
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      
      await act(async () => {
        result.current.sendTypingIndicator(true);
      });
      
      // Fast-forward to original timeout
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      
      // Should not have sent auto-clear yet
      expect(global.fetch).toHaveBeenCalledTimes(2);
      
      // Fast-forward to new timeout
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      
      // Now should send auto-clear
      expect(global.fetch).toHaveBeenCalledTimes(3);
    });
  });
});