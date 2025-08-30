import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VirtualizedMessageList } from '../VirtualizedMessageList';
import { LazyFileAttachment } from '../LazyFileAttachment';
import { PerformanceMonitor } from '../PerformanceMonitor';
import { useMemoryManagement } from '../../../hooks/useMemoryManagement';
import { useMessageCache } from '../../../hooks/useMessageCache';
import { useOptimizedRealTime } from '../../../hooks/useOptimizedRealTime';

// Mock react-window
vi.mock('react-window', () => ({
  FixedSizeList: ({ children, itemCount, itemData }: any) => (
    <div data-testid="virtualized-list">
      {Array.from({ length: Math.min(itemCount, 10) }, (_, index) => 
        children({ index, style: {}, data: itemData })
      )}
    </div>
  )
}));

// Mock API
vi.mock('../../../lib/api', () => ({
  api: {
    useUtils: () => ({
      support: {
        tickets: {
          getById: {
            invalidate: vi.fn()
          }
        },
        messages: {
          getByTicket: {
            fetch: vi.fn().mockResolvedValue({
              success: true,
              data: []
            })
          },
          getById: {
            fetch: vi.fn().mockResolvedValue({
              success: true,
              data: null
            })
          },
          getBatch: {
            fetch: vi.fn().mockResolvedValue({
              success: true,
              data: []
            })
          }
        }
      }
    })
  }
}));

// Mock performance API
Object.defineProperty(window, 'performance', {
  value: {
    now: vi.fn(() => Date.now()),
    memory: {
      usedJSHeapSize: 50 * 1024 * 1024, // 50MB
      totalJSHeapSize: 100 * 1024 * 1024, // 100MB
      jsHeapSizeLimit: 2 * 1024 * 1024 * 1024 // 2GB
    }
  }
});

// Mock fetch
global.fetch = vi.fn();

const mockMessages = Array.from({ length: 150 }, (_, index) => ({
  id: `msg-${index}`,
  content: `Test message ${index}`,
  senderId: index % 2 === 0 ? 'user1' : 'user2',
  senderName: index % 2 === 0 ? 'User 1' : 'User 2',
  senderRole: 'MEMBER' as const,
  createdAt: new Date(Date.now() - (150 - index) * 60000).toISOString(),
  messageType: 'TEXT' as const,
  attachments: []
}));

describe('Performance Optimizations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('VirtualizedMessageList', () => {
    it('should render virtualized list for large message counts', () => {
      render(
        <VirtualizedMessageList
          messages={mockMessages}
          currentUserId="user1"
          currentUserRole="MEMBER"
          height={600}
        />
      );

      expect(screen.getByTestId('virtualized-list')).toBeInTheDocument();
    });

    it('should handle scroll events', () => {
      const onScroll = vi.fn();
      
      render(
        <VirtualizedMessageList
          messages={mockMessages}
          currentUserId="user1"
          currentUserRole="MEMBER"
          height={600}
          onScroll={onScroll}
        />
      );

      // Simulate scroll event
      const list = screen.getByTestId('virtualized-list');
      fireEvent.scroll(list, { target: { scrollTop: 100 } });
    });

    it('should show empty state when no messages', () => {
      render(
        <VirtualizedMessageList
          messages={[]}
          currentUserId="user1"
          currentUserRole="MEMBER"
          height={600}
        />
      );

      // Should show empty state (mocked in the component)
      expect(screen.getByText(/no messages/i)).toBeInTheDocument();
    });
  });

  describe('LazyFileAttachment', () => {
    const mockAttachment = {
      id: 'file-1',
      fileName: 'test.pdf',
      fileUrl: 'https://example.com/test.pdf',
      fileSize: 1024 * 1024, // 1MB
      mimeType: 'application/pdf'
    };

    beforeEach(() => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(new Blob(['test'], { type: 'application/pdf' }))
      });
    });

    it('should render file attachment with lazy loading', () => {
      render(
        <LazyFileAttachment
          attachment={mockAttachment}
          canDownload={true}
          showPreview={true}
        />
      );

      expect(screen.getByText('test.pdf')).toBeInTheDocument();
      expect(screen.getByText('1.00 MB')).toBeInTheDocument();
    });

    it('should handle file download', async () => {
      // Mock URL.createObjectURL
      global.URL.createObjectURL = vi.fn(() => 'blob:test-url');
      global.URL.revokeObjectURL = vi.fn();

      // Mock document.createElement and appendChild
      const mockLink = {
        href: '',
        download: '',
        click: vi.fn()
      };
      vi.spyOn(document, 'createElement').mockReturnValue(mockLink as any);
      vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockLink as any);
      vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockLink as any);

      render(
        <LazyFileAttachment
          attachment={mockAttachment}
          canDownload={true}
        />
      );

      const downloadButton = screen.getByTitle('Download file');
      fireEvent.click(downloadButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(mockAttachment.fileUrl, expect.any(Object));
      });
    });

    it('should preload on hover when enabled', async () => {
      render(
        <LazyFileAttachment
          attachment={mockAttachment}
          preloadOnHover={true}
        />
      );

      const container = screen.getByText('test.pdf').closest('div');
      fireEvent.mouseEnter(container!);

      // Wait for preload timeout
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalled();
      }, { timeout: 1000 });
    });
  });

  describe('PerformanceMonitor', () => {
    it('should render performance metrics', () => {
      render(
        <PerformanceMonitor
          messageCount={150}
          cacheStats={{
            size: 100,
            hitRate: 85,
            memoryUsage: 50
          }}
          connectionStatus="connected"
          isVisible={true}
        />
      );

      expect(screen.getByText('Performance Monitor')).toBeInTheDocument();
      expect(screen.getByText(/render time/i)).toBeInTheDocument();
      expect(screen.getByText(/memory/i)).toBeInTheDocument();
    });

    it('should generate optimization suggestions', () => {
      const onSuggestion = vi.fn();
      
      render(
        <PerformanceMonitor
          messageCount={1500} // Large count should trigger suggestion
          cacheStats={{
            size: 100,
            hitRate: 50, // Low hit rate should trigger suggestion
            memoryUsage: 150 // High memory should trigger suggestion
          }}
          connectionStatus="connected"
          isVisible={true}
          onOptimizationSuggestion={onSuggestion}
        />
      );

      expect(onSuggestion).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.stringContaining('virtualization'),
          expect.stringContaining('memory'),
          expect.stringContaining('cache')
        ])
      );
    });

    it('should toggle monitoring state', () => {
      render(
        <PerformanceMonitor
          messageCount={50}
          connectionStatus="connected"
          isVisible={false}
        />
      );

      const toggleButton = screen.getByText(/monitor performance/i);
      fireEvent.click(toggleButton);

      expect(screen.getByText(/stop performance/i)).toBeInTheDocument();
    });
  });

  describe('Memory Management Hook', () => {
    it('should track memory usage', () => {
      const TestComponent = () => {
        const memory = useMemoryManagement(mockMessages.slice(0, 10), {
          maxMessages: 50,
          maxMemoryMB: 10
        });

        return (
          <div>
            <span>Messages: {memory.memoryStats.messageCount}</span>
            <span>Memory: {memory.memoryStats.estimatedMemoryUsage.toFixed(1)}MB</span>
            <span>Should Cleanup: {memory.shouldCleanup.toString()}</span>
          </div>
        );
      };

      render(<TestComponent />);

      expect(screen.getByText('Messages: 10')).toBeInTheDocument();
      expect(screen.getByText(/Memory: \d+\.\d+MB/)).toBeInTheDocument();
    });
  });

  describe('Message Cache Hook', () => {
    it('should cache messages efficiently', async () => {
      const TestComponent = () => {
        const cache = useMessageCache('ticket-1', {
          maxSize: 100,
          enablePersistence: false
        });

        React.useEffect(() => {
          // Add some test messages to cache
          mockMessages.slice(0, 5).forEach(msg => {
            cache.setMessage(msg);
          });
        }, [cache]);

        return (
          <div>
            <span>Cache Size: {cache.size()}</span>
            <span>Hit Rate: {cache.cacheStats.hitRate.toFixed(1)}%</span>
          </div>
        );
      };

      render(<TestComponent />);

      await waitFor(() => {
        expect(screen.getByText('Cache Size: 5')).toBeInTheDocument();
      });
    });
  });

  describe('Optimized Real-Time Hook', () => {
    it('should handle connection management', () => {
      const TestComponent = () => {
        const realTime = useOptimizedRealTime({
          ticketId: 'ticket-1',
          currentUserId: 'user1',
          enableHeartbeat: true,
          enableBatching: true
        });

        return (
          <div>
            <span>Status: {realTime.connectionStatus}</span>
            <span>Typing Users: {realTime.typingUsers.length}</span>
          </div>
        );
      };

      render(<TestComponent />);

      expect(screen.getByText(/Status:/)).toBeInTheDocument();
      expect(screen.getByText(/Typing Users:/)).toBeInTheDocument();
    });
  });

  describe('Integration Tests', () => {
    it('should handle large message volumes efficiently', async () => {
      const largeMessageSet = Array.from({ length: 2000 }, (_, index) => ({
        id: `msg-${index}`,
        content: `Message ${index} with some content that might be longer to test memory usage`,
        senderId: `user-${index % 10}`,
        senderName: `User ${index % 10}`,
        senderRole: 'MEMBER' as const,
        createdAt: new Date(Date.now() - (2000 - index) * 1000).toISOString(),
        messageType: 'TEXT' as const,
        attachments: index % 20 === 0 ? [{
          id: `file-${index}`,
          fileName: `file-${index}.pdf`,
          fileUrl: `https://example.com/file-${index}.pdf`,
          fileSize: 1024 * 1024,
          mimeType: 'application/pdf'
        }] : []
      }));

      render(
        <VirtualizedMessageList
          messages={largeMessageSet}
          currentUserId="user-1"
          currentUserRole="MEMBER"
          height={600}
        />
      );

      // Should render without performance issues
      expect(screen.getByTestId('virtualized-list')).toBeInTheDocument();
    });

    it('should maintain performance with multiple file attachments', () => {
      const messagesWithFiles = Array.from({ length: 50 }, (_, index) => ({
        id: `msg-${index}`,
        content: `Message with files ${index}`,
        senderId: 'user1',
        senderName: 'User 1',
        senderRole: 'MEMBER' as const,
        createdAt: new Date().toISOString(),
        messageType: 'ATTACHMENT' as const,
        attachments: Array.from({ length: 3 }, (_, fileIndex) => ({
          id: `file-${index}-${fileIndex}`,
          fileName: `document-${index}-${fileIndex}.pdf`,
          fileUrl: `https://example.com/file-${index}-${fileIndex}.pdf`,
          fileSize: 1024 * 1024 * (fileIndex + 1), // 1MB, 2MB, 3MB
          mimeType: 'application/pdf'
        }))
      }));

      render(
        <VirtualizedMessageList
          messages={messagesWithFiles}
          currentUserId="user1"
          currentUserRole="MEMBER"
          height={600}
        />
      );

      expect(screen.getByTestId('virtualized-list')).toBeInTheDocument();
    });
  });
});