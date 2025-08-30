import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { UnifiedChatInterface } from '../UnifiedChatInterface';

// Mock the API and hooks
vi.mock('@/lib/api', () => ({
  api: {
    support: {
      tickets: {
        getById: {
          useQuery: vi.fn(() => ({
            data: {
              data: {
                id: 'test-ticket',
                ticketNumber: 'T-001',
                subject: 'Test Ticket',
                status: 'OPEN',
                createdAt: new Date(),
                messages: []
              }
            },
            isLoading: false,
            error: null,
            refetch: vi.fn()
          }))
        }
      },
      messages: {
        send: {
          useMutation: vi.fn(() => ({
            mutateAsync: vi.fn(),
            isPending: false
          }))
        }
      }
    }
  }
}));

// Mock all the hooks
vi.mock('@/hooks/useOptimizedRealTime', () => ({
  useOptimizedRealTime: vi.fn(() => ({
    connectionStatus: 'connected',
    typingUsers: [],
    sendTypingIndicator: vi.fn(),
    reconnect: vi.fn()
  }))
}));

vi.mock('@/hooks/useOptimisticMessages', () => ({
  useOptimisticMessages: vi.fn(() => ({
    allMessages: [],
    addOptimisticMessage: vi.fn(),
    confirmMessage: vi.fn(),
    failMessage: vi.fn(),
    retryMessage: vi.fn(),
    addRealTimeMessage: vi.fn(),
    updateMessage: vi.fn(),
    removeMessage: vi.fn(),
    failedMessages: [],
    sendingMessages: [],
    getMessageStatus: vi.fn(),
    getRetryInfo: vi.fn(() => null),
    clearFailedMessages: vi.fn(),
    cleanup: vi.fn()
  }))
}));

vi.mock('@/hooks/useMemoryManagement', () => ({
  useMemoryManagement: vi.fn(() => ({
    shouldCleanup: false,
    memoryStats: { estimatedMemoryUsage: 50 },
    triggerCleanup: vi.fn(),
    isCleaningUp: false,
    clearCache: vi.fn()
  }))
}));

vi.mock('@/hooks/useMessageCache', () => ({
  useMessageCache: vi.fn(() => ({
    setMessage: vi.fn(),
    removeMessage: vi.fn(),
    clearCache: vi.fn(),
    cacheStats: {}
  }))
}));

vi.mock('../VirtualizedMessageList', () => ({
  useVirtualizedMessages: vi.fn(() => ({
    handleScroll: vi.fn(),
    autoScrollToBottom: vi.fn(),
    showScrollButton: false
  })),
  VirtualizedMessageList: vi.fn(() => <div>Virtualized Messages</div>)
}));

vi.mock('../ErrorHandling', () => ({
  useErrorHandler: vi.fn(() => ({
    handleError: vi.fn()
  })),
  SupportErrorBoundary: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

vi.mock('../NotificationSystem', () => ({
  useNotifications: vi.fn(() => ({})),
  SupportNotifications: {
    messageSent: vi.fn(),
    messageFailed: vi.fn(),
    connectionLost: vi.fn(),
    connectionRestored: vi.fn(),
    featureNotAvailable: vi.fn(),
    connectionFailed: vi.fn(),
    accessDenied: vi.fn(),
    fileUploadTooLarge: vi.fn(),
    fileTypeNotAllowed: vi.fn(),
    fileUploadStarted: vi.fn(),
    fileUploadSuccess: vi.fn(),
    fileUploadFailed: vi.fn()
  },
  showErrorToast: vi.fn(),
  showSuccessToast: vi.fn()
}));

// Mock other components
vi.mock('../EnhancedMessageItem', () => ({
  EnhancedMessageItem: vi.fn(() => <div>Enhanced Message Item</div>)
}));

vi.mock('../MessageInput', () => ({
  MessageInput: vi.fn(() => <div>Message Input</div>)
}));

vi.mock('../ConnectionStatus', () => ({
  ConnectionStatus: vi.fn(() => <div>Connection Status</div>)
}));

vi.mock('../TypingIndicator', () => ({
  TypingIndicator: vi.fn(() => <div>Typing Indicator</div>)
}));

vi.mock('../ChatLoadingStates', () => ({
  ChatLoadingSkeleton: vi.fn(() => <div>Loading...</div>),
  ChatErrorState: vi.fn(() => <div>Error State</div>),
  EmptyMessagesState: vi.fn(() => <div>No messages</div>),
  ConnectionErrorState: vi.fn(() => <div>Connection Error</div>)
}));

vi.mock('../BatchMessageStatus', () => ({
  BatchMessageStatus: vi.fn(() => <div>Batch Status</div>)
}));

vi.mock('../PerformanceMonitor', () => ({
  PerformanceMonitor: vi.fn(() => <div>Performance Monitor</div>),
  useRenderPerformance: vi.fn(() => ({
    startMeasurement: vi.fn(),
    endMeasurement: vi.fn(() => 10)
  }))
}));

describe('UnifiedChatInterface', () => {
  const mockProps = {
    ticketId: 'test-ticket-id',
    currentUser: {
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      role: 'MEMBER' as const
    },
    dashboardContext: 'test-context',
    gymId: 'gym-1'
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing', () => {
    render(<UnifiedChatInterface {...mockProps} />);
    
    // Should render the ticket subject
    expect(screen.getByText('Test Ticket')).toBeInTheDocument();
    
    // Should render the ticket number
    expect(screen.getByText('Ticket #T-001')).toBeInTheDocument();
  });

  it('displays correct user role badge', () => {
    render(<UnifiedChatInterface {...mockProps} />);
    
    // Should show Member badge for the current user
    expect(screen.getByText('Member')).toBeInTheDocument();
  });

  it('shows empty messages state when no messages', () => {
    render(<UnifiedChatInterface {...mockProps} />);
    
    // Should show empty state
    expect(screen.getByText('No messages')).toBeInTheDocument();
  });
});