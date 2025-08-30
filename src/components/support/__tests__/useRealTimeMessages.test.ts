import { renderHook, act } from '@testing-library/react';
import { useRealTimeMessages } from '@/hooks/useRealTimeMessages';

// Mock the API utils
jest.mock('@/lib/api', () => ({
  api: {
    useUtils: () => ({
      support: {
        tickets: {
          getById: {
            invalidate: jest.fn(),
          },
        },
      },
    }),
  },
}));

// Mock EventSource
const mockEventSource = {
  close: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  onopen: null as any,
  onmessage: null as any,
  onerror: null as any,
  readyState: 1,
  url: '',
  withCredentials: false,
  CONNECTING: 0,
  OPEN: 1,
  CLOSED: 2,
  dispatchEvent: jest.fn(),
};

Object.defineProperty(window, 'EventSource', {
  writable: true,
  value: jest.fn(() => mockEventSource),
});

// Mock fetch
global.fetch = jest.fn();

describe('useRealTimeMessages', () => {
  const defaultOptions = {
    ticketId: 'test-ticket-123',
    currentUserId: 'user-123',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockEventSource.close.mockClear();
    (window.EventSource as jest.Mock).mockClear();
    (global.fetch as jest.Mock).mockClear();
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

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

  it('should handle new message events', () => {
    const onNewMessage = jest.fn();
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
          },
        },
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
    });
  });

  it('should handle typing events', () => {
    const onTyping = jest.fn();
    const { result } = renderHook(() => 
      useRealTimeMessages({ ...defaultOptions, onTyping })
    );
    
    const typingEvent = {
      data: JSON.stringify({
        type: 'TYPING',
        ticketId: 'test-ticket-123',
        userId: 'other-user',
        data: { isTyping: true },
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
      }),
    };
    
    act(() => {
      if (mockEventSource.onmessage) {
        mockEventSource.onmessage(stopTypingEvent as MessageEvent);
      }
    });
    
    expect(result.current.typingUsers).not.toContain('other-user');
  });

  it('should send typing indicator', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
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

  it('should handle connection errors and retry', () => {
    jest.useFakeTimers();
    
    const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
    
    act(() => {
      if (mockEventSource.onerror) {
        mockEventSource.onerror({} as Event);
      }
    });
    
    expect(result.current.connectionStatus).toBe('error');
    expect(mockEventSource.close).toHaveBeenCalled();
    
    // Fast-forward time to trigger retry
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    
    // Should attempt to reconnect
    expect(window.EventSource).toHaveBeenCalledTimes(2);
    
    jest.useRealTimers();
  });

  it('should stop retrying after max attempts', () => {
    jest.useFakeTimers();
    
    const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
    
    // Simulate 5 consecutive errors (max retries)
    for (let i = 0; i < 5; i++) {
      act(() => {
        if (mockEventSource.onerror) {
          mockEventSource.onerror({} as Event);
        }
      });
      
      act(() => {
        jest.advanceTimersByTime(Math.pow(2, i) * 1000);
      });
    }
    
    // One more error should not trigger retry
    act(() => {
      if (mockEventSource.onerror) {
        mockEventSource.onerror({} as Event);
      }
    });
    
    expect(result.current.connectionStatus).toBe('disconnected');
    
    jest.useRealTimers();
  });

  it('should cleanup on unmount', () => {
    const { unmount } = renderHook(() => useRealTimeMessages(defaultOptions));
    
    unmount();
    
    expect(mockEventSource.close).toHaveBeenCalled();
  });

  it('should handle malformed message data gracefully', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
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

  it('should reconnect manually when requested', () => {
    const { result } = renderHook(() => useRealTimeMessages(defaultOptions));
    
    // Clear the initial EventSource call
    (window.EventSource as jest.Mock).mockClear();
    
    act(() => {
      result.current.reconnect();
    });
    
    expect(window.EventSource).toHaveBeenCalledWith(
      '/api/support/tickets/test-ticket-123/stream'
    );
  });
});