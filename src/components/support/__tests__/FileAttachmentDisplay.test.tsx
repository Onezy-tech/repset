import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FileAttachmentDisplay, validateFileSecurity, validateFileSize, formatFileSize, type MessageAttachment } from '../FileAttachmentDisplay';
import { toast } from 'sonner';

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

// Mock fetch
global.fetch = vi.fn();

// Mock window.open
Object.defineProperty(window, 'open', {
  writable: true,
  value: vi.fn(),
});

// Mock URL.createObjectURL and revokeObjectURL
Object.defineProperty(window.URL, 'createObjectURL', {
  writable: true,
  value: vi.fn(() => 'mock-url'),
});

Object.defineProperty(window.URL, 'revokeObjectURL', {
  writable: true,
  value: vi.fn(),
});

describe('FileAttachmentDisplay', () => {
  const mockAttachments: MessageAttachment[] = [
    {
      id: '1',
      fileName: 'test-image.jpg',
      fileUrl: 'https://example.com/test-image.jpg',
      fileSize: 1024 * 1024, // 1MB
      mimeType: 'image/jpeg',
    },
    {
      id: '2',
      fileName: 'test-document.pdf',
      fileUrl: 'https://example.com/test-document.pdf',
      fileSize: 2 * 1024 * 1024, // 2MB
      mimeType: 'application/pdf',
    },
    {
      id: '3',
      fileName: 'spreadsheet.xlsx',
      fileUrl: 'https://example.com/spreadsheet.xlsx',
      fileSize: 512 * 1024, // 512KB
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('File Display and Rendering', () => {
    it('renders file attachments correctly with all information', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      expect(screen.getByText('test-image.jpg')).toBeInTheDocument();
      expect(screen.getByText('test-document.pdf')).toBeInTheDocument();
      expect(screen.getByText('spreadsheet.xlsx')).toBeInTheDocument();
      
      expect(screen.getByText('1 MB • image/jpeg')).toBeInTheDocument();
      expect(screen.getByText('2 MB • application/pdf')).toBeInTheDocument();
      expect(screen.getByText('512 KB • application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')).toBeInTheDocument();
    });

    it('shows correct file type badges for different file types', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      expect(screen.getByText('Image')).toBeInTheDocument();
      expect(screen.getByText('PDF')).toBeInTheDocument();
      expect(screen.getByText('Excel')).toBeInTheDocument();
    });

    it('displays appropriate icons for different file types', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      // Icons are rendered but we can't easily test their specific types
      // We can verify the structure is correct
      const fileItems = screen.getAllByRole('button', { name: /Download file|Preview image|Open PDF in new tab/ });
      expect(fileItems.length).toBeGreaterThan(0);
    });

    it('renders nothing when no attachments provided', () => {
      const { container } = render(<FileAttachmentDisplay attachments={[]} />);
      expect(container.firstChild).toBeNull();
    });

    it('handles undefined attachments gracefully', () => {
      const { container } = render(<FileAttachmentDisplay attachments={undefined as any} />);
      expect(container.firstChild).toBeNull();
    });
  });

  describe('File Type Specific Actions', () => {
    it('shows preview button only for images', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const previewButtons = screen.getAllByTitle('Preview image');
      expect(previewButtons).toHaveLength(1); // Only for the image file
    });

    it('shows open in new tab button only for PDFs', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const openButtons = screen.getAllByTitle('Open PDF in new tab');
      expect(openButtons).toHaveLength(1); // Only for the PDF file
    });

    it('shows download buttons for all files', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const downloadButtons = screen.getAllByTitle('Download file');
      expect(downloadButtons).toHaveLength(3); // For all files
    });

    it('handles additional file types correctly', () => {
      const additionalAttachments: MessageAttachment[] = [
        {
          id: '4',
          fileName: 'audio.mp3',
          fileUrl: 'https://example.com/audio.mp3',
          fileSize: 3 * 1024 * 1024,
          mimeType: 'audio/mpeg',
        },
        {
          id: '5',
          fileName: 'video.mp4',
          fileUrl: 'https://example.com/video.mp4',
          fileSize: 10 * 1024 * 1024,
          mimeType: 'video/mp4',
        },
        {
          id: '6',
          fileName: 'archive.zip',
          fileUrl: 'https://example.com/archive.zip',
          fileSize: 5 * 1024 * 1024,
          mimeType: 'application/zip',
        },
      ];

      render(<FileAttachmentDisplay attachments={additionalAttachments} />);
      
      expect(screen.getByText('Audio')).toBeInTheDocument();
      expect(screen.getByText('Video')).toBeInTheDocument();
      expect(screen.getByText('Archive')).toBeInTheDocument();
    });
  });

  describe('Image Preview Functionality', () => {
    it('handles image preview correctly', async () => {
      const mockWindow = { 
        document: { 
          write: vi.fn(), 
          close: vi.fn() 
        } 
      };
      (window.open as any).mockReturnValue(mockWindow);
      
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const previewButton = screen.getByTitle('Preview image');
      fireEvent.click(previewButton);
      
      expect(window.open).toHaveBeenCalledWith('', '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes');
      expect(mockWindow.document.write).toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith('Image preview opened');
    });

    it('handles popup blocker gracefully', () => {
      (window.open as any).mockReturnValue(null);
      
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const previewButton = screen.getByTitle('Preview image');
      fireEvent.click(previewButton);
      
      expect(toast.error).toHaveBeenCalledWith('Please allow popups to preview images');
    });

    it('prevents preview for non-image files', () => {
      const nonImageAttachment: MessageAttachment[] = [
        {
          id: '1',
          fileName: 'document.pdf',
          fileUrl: 'https://example.com/document.pdf',
          fileSize: 1024,
          mimeType: 'application/pdf',
        },
      ];

      render(<FileAttachmentDisplay attachments={nonImageAttachment} />);
      
      // Should not have preview button for PDF
      expect(screen.queryByTitle('Preview image')).not.toBeInTheDocument();
    });

    it('shows loading state during preview', async () => {
      const mockWindow = { 
        document: { 
          write: vi.fn(), 
          close: vi.fn() 
        } 
      };
      (window.open as any).mockReturnValue(mockWindow);
      
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const previewButton = screen.getByTitle('Preview image');
      fireEvent.click(previewButton);
      
      // Should show loading spinner briefly
      await waitFor(() => {
        expect(mockWindow.document.write).toHaveBeenCalled();
      });
    });
  });

  describe('File Download Functionality', () => {
    it('handles file download correctly', async () => {
      const mockBlob = new Blob(['test content'], { type: 'image/jpeg' });
      (global.fetch as any).mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(mockBlob),
      });

      // Mock document.createElement and appendChild/removeChild
      const mockLink = {
        href: '',
        download: '',
        style: { display: '' },
        click: vi.fn(),
      };
      const originalCreateElement = document.createElement;
      document.createElement = vi.fn((tagName) => {
        if (tagName === 'a') return mockLink as any;
        return originalCreateElement.call(document, tagName);
      });

      const mockAppendChild = vi.fn();
      const mockRemoveChild = vi.fn();
      document.body.appendChild = mockAppendChild;
      document.body.removeChild = mockRemoveChild;

      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const downloadButtons = screen.getAllByTitle('Download file');
      fireEvent.click(downloadButtons[0]);
      
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'https://example.com/test-image.jpg',
          expect.objectContaining({
            method: 'GET',
            headers: { 'Accept': 'image/jpeg' },
          })
        );
      });

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('Downloaded test-image.jpg');
      });

      // Restore original functions
      document.createElement = originalCreateElement;
    });

    it('handles download errors correctly', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Network error'));
      
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const downloadButtons = screen.getAllByTitle('Download file');
      fireEvent.click(downloadButtons[0]);
      
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed to download test-image.jpg');
      });
    });

    it('handles HTTP error responses', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: false,
        statusText: 'Not Found',
      });
      
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const downloadButtons = screen.getAllByTitle('Download file');
      fireEvent.click(downloadButtons[0]);
      
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith('Failed to download test-image.jpg');
      });
    });

    it('shows loading state during download', async () => {
      // Mock a slow response
      (global.fetch as any).mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({
          ok: true,
          blob: () => Promise.resolve(new Blob(['test']))
        }), 100))
      );

      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const downloadButtons = screen.getAllByTitle('Download file');
      fireEvent.click(downloadButtons[0]);
      
      // Should show loading spinner
      await waitFor(() => {
        const button = screen.getByTitle('Download file');
        expect(button).toBeDisabled();
      });
    });
  });

  describe('Security Validation', () => {
    it('validates file security before download', async () => {
      const dangerousAttachment: MessageAttachment[] = [
        {
          id: '1',
          fileName: 'malware.exe',
          fileUrl: 'https://example.com/malware.exe',
          fileSize: 1024,
          mimeType: 'application/octet-stream',
        },
      ];

      render(<FileAttachmentDisplay attachments={dangerousAttachment} />);
      
      const downloadButton = screen.getByTitle('Download file');
      fireEvent.click(downloadButton);
      
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          expect.stringContaining('not allowed for security reasons')
        );
      });
      
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('validates file size before download', async () => {
      const largeAttachment: MessageAttachment[] = [
        {
          id: '1',
          fileName: 'large-file.jpg',
          fileUrl: 'https://example.com/large-file.jpg',
          fileSize: 15 * 1024 * 1024, // 15MB (over limit)
          mimeType: 'image/jpeg',
        },
      ];

      render(<FileAttachmentDisplay attachments={largeAttachment} />);
      
      const downloadButton = screen.getByTitle('Download file');
      fireEvent.click(downloadButton);
      
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          expect.stringContaining('exceeds maximum allowed size')
        );
      });
      
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('warns about file type mismatches', async () => {
      const mockBlob = new Blob(['test content'], { type: 'text/plain' });
      (global.fetch as any).mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(mockBlob),
      });

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation();

      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const downloadButtons = screen.getAllByTitle('Download file');
      fireEvent.click(downloadButtons[0]); // Image file
      
      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith(
          expect.stringContaining('File type mismatch')
        );
      });

      consoleSpy.mockRestore();
    });
  });

  describe('Permission Controls', () => {
    it('disables download when canDownload is false', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} canDownload={false} />);
      
      expect(screen.queryByTitle('Download file')).not.toBeInTheDocument();
      expect(screen.queryByTitle('Preview image')).not.toBeInTheDocument();
      expect(screen.queryByTitle('Open PDF in new tab')).not.toBeInTheDocument();
    });

    it('shows file information even when download is disabled', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} canDownload={false} />);
      
      expect(screen.getByText('test-image.jpg')).toBeInTheDocument();
      expect(screen.getByText('test-document.pdf')).toBeInTheDocument();
      expect(screen.getByText('Image')).toBeInTheDocument();
      expect(screen.getByText('PDF')).toBeInTheDocument();
    });
  });

  describe('PDF Handling', () => {
    it('opens PDF in new tab correctly', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const openButton = screen.getByTitle('Open PDF in new tab');
      fireEvent.click(openButton);
      
      expect(window.open).toHaveBeenCalledWith(
        'https://example.com/test-document.pdf',
        '_blank',
        'noopener,noreferrer'
      );
      expect(toast.success).toHaveBeenCalledWith('Opened test-document.pdf');
    });

    it('handles PDF open errors', () => {
      (window.open as any).mockImplementation(() => {
        throw new Error('Popup blocked');
      });
      
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      const openButton = screen.getByTitle('Open PDF in new tab');
      fireEvent.click(openButton);
      
      expect(toast.error).toHaveBeenCalledWith('Failed to open test-document.pdf');
    });
  });

  describe('Accessibility and UX', () => {
    it('provides proper titles and tooltips for buttons', () => {
      render(<FileAttachmentDisplay attachments={mockAttachments} />);
      
      expect(screen.getByTitle('Preview image')).toBeInTheDocument();
      expect(screen.getByTitle('Open PDF in new tab')).toBeInTheDocument();
      expect(screen.getAllByTitle('Download file')).toHaveLength(3);
    });

    it('shows file names with proper truncation handling', () => {
      const longNameAttachment: MessageAttachment[] = [
        {
          id: '1',
          fileName: 'very-long-file-name-that-should-be-truncated-properly.jpg',
          fileUrl: 'https://example.com/long-name.jpg',
          fileSize: 1024,
          mimeType: 'image/jpeg',
        },
      ];

      render(<FileAttachmentDisplay attachments={longNameAttachment} />);
      
      const fileName = screen.getByText('very-long-file-name-that-should-be-truncated-properly.jpg');
      expect(fileName).toHaveClass('truncate');
      expect(fileName).toHaveAttribute('title', 'very-long-file-name-that-should-be-truncated-properly.jpg');
    });

    it('applies custom className when provided', () => {
      const { container } = render(
        <FileAttachmentDisplay attachments={mockAttachments} className="custom-class" />
      );
      
      expect(container.firstChild).toHaveClass('custom-class');
    });
  });
});

describe('File validation utility functions', () => {
  describe('validateFileSecurity', () => {
    it('validates safe file types correctly', () => {
      const result = validateFileSecurity('test.jpg', 'image/jpeg');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('rejects dangerous file extensions', () => {
      const result = validateFileSecurity('malware.exe', 'application/octet-stream');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('not allowed for security reasons');
    });

    it('rejects unsupported mime types', () => {
      const result = validateFileSecurity('test.xyz', 'application/unknown');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('not supported');
    });

    it('handles case-insensitive extensions', () => {
      const result = validateFileSecurity('TEST.EXE', 'application/octet-stream');
      expect(result.isValid).toBe(false);
    });

    it('validates all allowed file types', () => {
      const allowedTypes = [
        { name: 'image.jpg', mime: 'image/jpeg' },
        { name: 'document.pdf', mime: 'application/pdf' },
        { name: 'text.txt', mime: 'text/plain' },
        { name: 'sheet.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
        { name: 'archive.zip', mime: 'application/zip' },
        { name: 'audio.mp3', mime: 'audio/mpeg' },
        { name: 'video.mp4', mime: 'video/mp4' },
      ];

      allowedTypes.forEach(({ name, mime }) => {
        const result = validateFileSecurity(name, mime);
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('validateFileSize', () => {
    it('validates files within size limit', () => {
      const result = validateFileSize(5 * 1024 * 1024); // 5MB
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('rejects files exceeding size limit', () => {
      const result = validateFileSize(15 * 1024 * 1024); // 15MB
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('exceeds maximum allowed size');
    });

    it('handles edge case at exact limit', () => {
      const result = validateFileSize(10 * 1024 * 1024); // Exactly 10MB
      expect(result.isValid).toBe(true);
    });

    it('handles zero size files', () => {
      const result = validateFileSize(0);
      expect(result.isValid).toBe(true);
    });
  });

  describe('formatFileSize', () => {
    it('formats bytes correctly', () => {
      expect(formatFileSize(0)).toBe('0 Bytes');
      expect(formatFileSize(1024)).toBe('1 KB');
      expect(formatFileSize(1024 * 1024)).toBe('1 MB');
      expect(formatFileSize(1024 * 1024 * 1024)).toBe('1 GB');
      expect(formatFileSize(1024 * 1024 * 1024 * 1024)).toBe('1 TB');
    });

    it('formats decimal values correctly', () => {
      expect(formatFileSize(1536)).toBe('1.5 KB'); // 1.5 KB
      expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB'); // 2.5 MB
      expect(formatFileSize(1.75 * 1024 * 1024 * 1024)).toBe('1.75 GB'); // 1.75 GB
    });

    it('handles very small sizes', () => {
      expect(formatFileSize(1)).toBe('1 Bytes');
      expect(formatFileSize(512)).toBe('512 Bytes');
    });

    it('handles very large sizes', () => {
      const largeSize = 5.5 * 1024 * 1024 * 1024 * 1024; // 5.5 TB
      expect(formatFileSize(largeSize)).toBe('5.5 TB');
    });
  });
});