import { renderHook, act } from '@testing-library/react';
import { useOptimisticMessages } from '../useOptimisticMessages';
import { MessageType } from '@/types/support';

const mockMessage = {
  id: 'server-msg-1',
  content: 'Server message',
  senderId: 'user-1',
  senderName: 'John Doe',
  senderImageUrl: 'https://example.com/avatar.jpg',
  createdAt: '2024-01-01T12:00:00Z',
  messageType: MessageType.TEXT,
};

const mockMessage2 = {
  id: 'server-msg-2',
  content: 'Another server message',
  senderId: 'user-2',
  senderName: 'Jane Smith',
  senderImageUrl: 'https://example.com/avatar2.jpg',
  createdAt: '2024-01-01T12:01:00Z',
  messageType: MessageType.TEXT,
};

describe('useOptimisticMessages', () => {
  describe('Initialization', () => {
    it('should initialize with empty messages when no initial messages provided', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      expect(result.current.allMessages).toEqual([]);
      expect(result.current.failedMessages).toEqual(new Set());
    });

    it('should initialize with provided initial messages', () => {
      const initialMessages = [mockMessage, mockMessage2];
      const { result } = renderHook(() => useOptimisticMessages(initialMessages));
      
      expect(result.current.allMessages).toEqual(initialMessages);
      expect(result.current.failedMessages).toEqual(new Set());
    });

    it('should sort initial messages by creation time', () => {
      const unsortedMessages = [mockMessage2, mockMessage]; // Later message first
      const { result } = renderHook(() => useOptimisticMessages(unsortedMessages));
      
      expect(result.current.allMessages[0]).toEqual(mockMessage);
      expect(result.current.allMessages[1]).toEqual(mockMessage2);
    });
  });

  describe('Adding Optimistic Messages', () => {
    it('should add optimistic message with generated ID', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { content: 'Optimistic message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      expect(tempId!).toMatch(/^temp-\d+-/);
      expect(result.current.allMessages).toHaveLength(1);
      
      const optimisticMessage = result.current.allMessages[0];
      expect(optimisticMessage.content).toBe('Optimistic message');
      expect(optimisticMessage.senderId).toBe('user-1');
      expect(optimisticMessage.senderName).toBe('John Doe');
      expect(optimisticMessage.senderRole).toBe('MEMBER');
      expect(optimisticMessage.status).toBe('sending');
      expect(optimisticMessage.messageType).toBe(MessageType.TEXT);
    });

    it('should add optimistic message with custom properties', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      act(() => {
        result.current.addOptimisticMessage(
          { 
            content: 'File message',
            messageType: MessageType.ATTACHMENT,
            attachments: [{
              id: 'att-1',
              fileName: 'test.jpg',
              fileUrl: 'https://example.com/test.jpg',
              fileSize: 1024,
              mimeType: 'image/jpeg'
            }]
          },
          'user-1',
          'John Doe',
          'ADMIN'
        );
      });
      
      const optimisticMessage = result.current.allMessages[0];
      expect(optimisticMessage.messageType).toBe(MessageType.ATTACHMENT);
      expect(optimisticMessage.attachments).toHaveLength(1);
      expect(optimisticMessage.senderRole).toBe('ADMIN');
    });

    it('should maintain chronological order when adding optimistic messages', () => {
      const { result } = renderHook(() => useOptimisticMessages([mockMessage]));
      
      act(() => {
        result.current.addOptimisticMessage(
          { content: 'New message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      expect(result.current.allMessages).toHaveLength(2);
      expect(result.current.allMessages[0]).toEqual(mockMessage);
      expect(result.current.allMessages[1].content).toBe('New message');
    });

    it('should handle multiple optimistic messages', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId1: string, tempId2: string;
      
      act(() => {
        tempId1 = result.current.addOptimisticMessage(
          { content: 'First optimistic' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        tempId2 = result.current.addOptimisticMessage(
          { content: 'Second optimistic' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      expect(result.current.allMessages).toHaveLength(2);
      expect(tempId1!).not.toBe(tempId2!);
      expect(result.current.allMessages[0].content).toBe('First optimistic');
      expect(result.current.allMessages[1].content).toBe('Second optimistic');
    });
  });

  describe('Confirming Messages', () => {
    it('should replace optimistic message with confirmed server message', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { content: 'Optimistic message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      const confirmedMessage = {
        ...mockMessage,
        content: 'Optimistic message',
      };
      
      act(() => {
        result.current.confirmMessage(tempId!, confirmedMessage);
      });
      
      expect(result.current.allMessages).toHaveLength(1);
      expect(result.current.allMessages[0]).toEqual(confirmedMessage);
      expect(result.current.failedMessages.has(tempId!)).toBe(false);
    });

    it('should not duplicate confirmed messages', () => {
      const { result } = renderHook(() => useOptimisticMessages([mockMessage]));
      
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { content: 'New message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        result.current.confirmMessage(tempId!, mockMessage); // Same as existing
      });
      
      expect(result.current.allMessages).toHaveLength(1);
      expect(result.current.allMessages[0]).toEqual(mockMessage);
    });

    it('should maintain sort order after confirming messages', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId1: string, tempId2: string;
      
      act(() => {
        tempId1 = result.current.addOptimisticMessage(
          { content: 'First message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        tempId2 = result.current.addOptimisticMessage(
          { content: 'Second message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      const confirmedMessage1 = {
        ...mockMessage,
        content: 'First message',
        createdAt: '2024-01-01T12:00:00Z',
      };
      
      const confirmedMessage2 = {
        ...mockMessage2,
        content: 'Second message',
        createdAt: '2024-01-01T12:01:00Z',
      };
      
      act(() => {
        result.current.confirmMessage(tempId2!, confirmedMessage2);
        result.current.confirmMessage(tempId1!, confirmedMessage1);
      });
      
      expect(result.current.allMessages).toHaveLength(2);
      expect(result.current.allMessages[0]).toEqual(confirmedMessage1);
      expect(result.current.allMessages[1]).toEqual(confirmedMessage2);
    });

    it('should remove failed status when message is confirmed', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { content: 'Message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        result.current.failMessage(tempId!);
      });
      
      expect(result.current.failedMessages.has(tempId!)).toBe(true);
      
      act(() => {
        result.current.confirmMessage(tempId!, mockMessage);
      });
      
      expect(result.current.failedMessages.has(tempId!)).toBe(false);
    });
  });

  describe('Failing Messages', () => {
    it('should mark message as failed and update status', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { content: 'Message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        result.current.failMessage(tempId!);
      });
      
      expect(result.current.failedMessages.has(tempId!)).toBe(true);
      
      const failedMessage = result.current.allMessages.find(m => m.id === tempId!);
      expect(failedMessage?.status).toBe('failed');
    });

    it('should handle failing non-existent message gracefully', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      act(() => {
        result.current.failMessage('non-existent-id');
      });
      
      expect(result.current.failedMessages.has('non-existent-id')).toBe(true);
      expect(result.current.allMessages).toHaveLength(0);
    });
  });

  describe('Retrying Messages', () => {
    it('should reset message status and remove from failed set', async () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { content: 'Message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        result.current.failMessage(tempId!);
      });
      
      expect(result.current.failedMessages.has(tempId!)).toBe(true);
      
      const retryFn = vi.fn().mockResolvedValue(undefined);
      
      await act(async () => {
        await result.current.retryMessage(tempId!, retryFn);
      });
      
      expect(result.current.failedMessages.has(tempId!)).toBe(false);
      expect(retryFn).toHaveBeenCalled();
      
      const retriedMessage = result.current.allMessages.find(m => m.id === tempId!);
      expect(retriedMessage?.status).toBe('sending');
    });

    it('should handle retry function errors', async () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { content: 'Message' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        result.current.failMessage(tempId!);
      });
      
      const retryFn = vi.fn().mockRejectedValue(new Error('Retry failed'));
      
      await expect(
        act(async () => {
          await result.current.retryMessage(tempId!, retryFn);
        })
      ).rejects.toThrow('Retry failed');
      
      expect(retryFn).toHaveBeenCalled();
    });

    it('should handle retrying non-existent message', async () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      const retryFn = vi.fn().mockResolvedValue(undefined);
      
      await act(async () => {
        await result.current.retryMessage('non-existent-id', retryFn);
      });
      
      expect(result.current.failedMessages.has('non-existent-id')).toBe(false);
      expect(retryFn).toHaveBeenCalled();
    });
  });

  describe('Updating Server Messages', () => {
    it('should update server messages and maintain optimistic messages', () => {
      const { result } = renderHook(() => useOptimisticMessages([mockMessage]));
      
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { content: 'Optimistic' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      const newServerMessages = [mockMessage, mockMessage2];
      
      act(() => {
        result.current.updateServerMessages(newServerMessages);
      });
      
      expect(result.current.allMessages).toHaveLength(3);
      expect(result.current.allMessages[0]).toEqual(mockMessage);
      expect(result.current.allMessages[1]).toEqual(mockMessage2);
      expect(result.current.allMessages[2].content).toBe('Optimistic');
    });

    it('should handle empty server messages update', () => {
      const { result } = renderHook(() => useOptimisticMessages([mockMessage]));
      
      act(() => {
        result.current.updateServerMessages([]);
      });
      
      expect(result.current.allMessages).toHaveLength(0);
    });

    it('should maintain chronological order after server update', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      // Add optimistic message with earlier timestamp
      let tempId: string;
      act(() => {
        tempId = result.current.addOptimisticMessage(
          { 
            content: 'Optimistic',
            createdAt: '2024-01-01T11:59:00Z' // Earlier than mockMessage
          },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        result.current.updateServerMessages([mockMessage]);
      });
      
      expect(result.current.allMessages).toHaveLength(2);
      expect(result.current.allMessages[0].content).toBe('Optimistic');
      expect(result.current.allMessages[1]).toEqual(mockMessage);
    });
  });

  describe('Message Sorting and Ordering', () => {
    it('should maintain chronological order with mixed server and optimistic messages', () => {
      const { result } = renderHook(() => useOptimisticMessages([mockMessage]));
      
      // Add optimistic message with timestamp between existing messages
      act(() => {
        result.current.addOptimisticMessage(
          { 
            content: 'Middle message',
            createdAt: '2024-01-01T12:00:30Z' // Between mockMessage and mockMessage2
          },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        result.current.updateServerMessages([mockMessage, mockMessage2]);
      });
      
      expect(result.current.allMessages).toHaveLength(3);
      expect(result.current.allMessages[0]).toEqual(mockMessage);
      expect(result.current.allMessages[1].content).toBe('Middle message');
      expect(result.current.allMessages[2]).toEqual(mockMessage2);
    });

    it('should handle messages with identical timestamps', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      const sameTimeMessage = {
        ...mockMessage,
        id: 'same-time-msg',
        content: 'Same time message',
      };
      
      act(() => {
        result.current.updateServerMessages([mockMessage, sameTimeMessage]);
      });
      
      expect(result.current.allMessages).toHaveLength(2);
      // Should maintain stable sort order
      expect(result.current.allMessages[0]).toEqual(mockMessage);
      expect(result.current.allMessages[1]).toEqual(sameTimeMessage);
    });

    it('should handle invalid timestamps gracefully', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      act(() => {
        result.current.addOptimisticMessage(
          { 
            content: 'Invalid timestamp',
            createdAt: 'invalid-date'
          },
          'user-1',
          'John Doe',
          'MEMBER'
        );
      });
      
      act(() => {
        result.current.updateServerMessages([mockMessage]);
      });
      
      expect(result.current.allMessages).toHaveLength(2);
      // Should not crash and should include both messages
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle undefined initial messages', () => {
      const { result } = renderHook(() => useOptimisticMessages(undefined));
      
      expect(result.current.allMessages).toEqual([]);
    });

    it('should handle null message properties gracefully', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      act(() => {
        result.current.addOptimisticMessage(
          { content: null as any },
          null as any,
          null as any,
          'MEMBER'
        );
      });
      
      expect(result.current.allMessages).toHaveLength(1);
      expect(result.current.allMessages[0].content).toBeNull();
    });

    it('should handle concurrent operations correctly', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      let tempId1: string, tempId2: string;
      
      // Add multiple optimistic messages rapidly
      act(() => {
        tempId1 = result.current.addOptimisticMessage(
          { content: 'Message 1' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
        tempId2 = result.current.addOptimisticMessage(
          { content: 'Message 2' },
          'user-1',
          'John Doe',
          'MEMBER'
        );
        
        // Fail one while confirming another
        result.current.failMessage(tempId1);
        result.current.confirmMessage(tempId2, mockMessage);
      });
      
      expect(result.current.allMessages).toHaveLength(2);
      expect(result.current.failedMessages.has(tempId1!)).toBe(true);
      expect(result.current.failedMessages.has(tempId2!)).toBe(false);
    });

    it('should maintain referential stability for failed messages set', () => {
      const { result } = renderHook(() => useOptimisticMessages());
      
      const initialFailedMessages = result.current.failedMessages;
      
      act(() => {
        result.current.updateServerMessages([mockMessage]);
      });
      
      // Should be the same reference if no failed messages changed
      expect(result.current.failedMessages).toBe(initialFailedMessages);
    });
  });
});