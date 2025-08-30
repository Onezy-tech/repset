import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MessageInput } from '../MessageInput';
import { toast } from 'sonner';

// Mock sonner toast
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock file upload utilities
jest.mock('@/lib/support/fileUpload', () => ({
  validateFilesForUpload: jest.fn(() => ({ isValid: true, errors: [] })),
  formatFileSize: jest.fn((size) => `${size} bytes`),
  isImageFile: jest.fn((type) => type.startsWith('image/')),
  getFileTypeIcon: jest.fn(() => 'file'),
}));

describe('Enhanced MessageInput', () => {
  const mockOnSendMessage = jest.fn();
  const mockOnFileUpload = jest.fn();
  const mockOnTyping = jest.fn();
  const mockOnStopTyping = jest.fn();
  const mockOnFilesChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const defaultProps = {
    onSendMessage: mockOnSendMessage,
    onFileUpload: mockOnFileUpload,
    onTyping: mockOnTyping,
    onStopTyping: mockOnStopTyping,
    onFilesChange: mockOnFilesChange,
  };

  it('renders message input with placeholder', () => {
    render(<MessageInput {...defaultProps} placeholder="Type your message..." />);
    
    expect(screen.getByPlaceholderText('Type your message...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /attach files/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
  });

  it('handles text input and auto-resize', async () => {
    const user = userEvent.setup();
    render(<MessageInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    
    await user.type(textarea, 'Hello world');
    
    expect(textarea).toHaveValue('Hello world');
    expect(mockOnTyping).toHaveBeenCalled();
  });

  it('sends message on Enter key press', async () => {
    const user = userEvent.setup();
    mockOnSendMessage.mockResolvedValue(undefined);
    
    render(<MessageInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    
    await user.type(textarea, 'Test message');
    await user.keyboard('{Enter}');
    
    await waitFor(() => {
      expect(mockOnSendMessage).toHaveBeenCalledWith({
        content: 'Test message',
        attachments: undefined,
      });
    });
  });

  it('adds new line on Shift+Enter', async () => {
    const user = userEvent.setup();
    render(<MessageInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    
    await user.type(textarea, 'Line 1');
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    await user.type(textarea, 'Line 2');
    
    expect(textarea).toHaveValue('Line 1\nLine 2');
  });

  it('clears message on Escape key', async () => {
    const user = userEvent.setup();
    render(<MessageInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    
    await user.type(textarea, 'Test message');
    await user.keyboard('{Escape}');
    
    expect(textarea).toHaveValue('');
  });

  it('handles file selection and preview', async () => {
    const user = userEvent.setup();
    const mockFile = new File(['test'], 'test.txt', { type: 'text/plain' });
    
    render(<MessageInput {...defaultProps} />);
    
    const fileInput = screen.getByRole('button', { name: /attach files/i });
    const hiddenInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    
    // Mock file selection
    Object.defineProperty(hiddenInput, 'files', {
      value: [mockFile],
      writable: false,
    });
    
    fireEvent.change(hiddenInput);
    
    await waitFor(() => {
      expect(screen.getByText('test.txt')).toBeInTheDocument();
      expect(mockOnFilesChange).toHaveBeenCalledWith([mockFile]);
    });
  });

  it('removes individual files from preview', async () => {
    const user = userEvent.setup();
    const mockFile = new File(['test'], 'test.txt', { type: 'text/plain' });
    
    render(<MessageInput {...defaultProps} selectedFiles={[mockFile]} />);
    
    await waitFor(() => {
      expect(screen.getByText('test.txt')).toBeInTheDocument();
    });
    
    const removeButton = screen.getByRole('button', { name: /remove file/i });
    await user.click(removeButton);
    
    expect(mockOnFilesChange).toHaveBeenCalledWith([]);
  });

  it('shows keyboard shortcuts help when typing', async () => {
    const user = userEvent.setup();
    render(<MessageInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'Test');
    
    expect(screen.getByText('Press Enter to send')).toBeInTheDocument();
    expect(screen.getByText('Shift+Enter for new line')).toBeInTheDocument();
    expect(screen.getByText('Esc to clear')).toBeInTheDocument();
  });

  it('disables send button when message is empty and no files', () => {
    render(<MessageInput {...defaultProps} />);
    
    const sendButton = screen.getByRole('button', { name: /send message/i });
    expect(sendButton).toBeDisabled();
  });

  it('enables send button when message has content', async () => {
    const user = userEvent.setup();
    render(<MessageInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    const sendButton = screen.getByRole('button', { name: /send message/i });
    
    await user.type(textarea, 'Test message');
    
    expect(sendButton).not.toBeDisabled();
  });

  it('shows character count for long messages', async () => {
    const user = userEvent.setup();
    render(<MessageInput {...defaultProps} />);
    
    const textarea = screen.getByRole('textbox');
    const longMessage = 'a'.repeat(501);
    
    await user.type(textarea, longMessage);
    
    expect(screen.getByText('501/2000')).toBeInTheDocument();
  });

  it('handles drag and drop when enabled', async () => {
    const mockFile = new File(['test'], 'test.txt', { type: 'text/plain' });
    
    render(<MessageInput {...defaultProps} allowDragDrop={true} />);
    
    const dropZone = screen.getByText('Type your message...').closest('div');
    
    // Simulate drag enter
    fireEvent.dragEnter(dropZone!, {
      dataTransfer: {
        files: [mockFile],
      },
    });
    
    expect(screen.getByText('Drop files here to attach')).toBeInTheDocument();
  });

  it('respects maxFiles limit', async () => {
    const user = userEvent.setup();
    const mockFiles = [
      new File(['test1'], 'test1.txt', { type: 'text/plain' }),
      new File(['test2'], 'test2.txt', { type: 'text/plain' }),
      new File(['test3'], 'test3.txt', { type: 'text/plain' }),
    ];
    
    render(<MessageInput {...defaultProps} maxFiles={2} />);
    
    const hiddenInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    
    Object.defineProperty(hiddenInput, 'files', {
      value: mockFiles,
      writable: false,
    });
    
    fireEvent.change(hiddenInput);
    
    // Should only accept first 2 files due to maxFiles limit
    await waitFor(() => {
      expect(mockOnFilesChange).toHaveBeenCalledWith([mockFiles[0], mockFiles[1]]);
    });
  });
});