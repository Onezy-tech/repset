import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EnhancedFileUpload } from '../EnhancedFileUpload';
import { toast } from 'sonner';

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

// Mock file validation functions
vi.mock('../FileAttachmentDisplay', () => ({
  validateFileSecurity: vi.fn(),
  validateFileSize: vi.fn(),
  formatFileSize: vi.fn((size) => `${size} bytes`),
}));

describe('EnhancedFileUpload', () => {
  const mockOnFilesSelected = vi.fn();
  
  const defaultProps = {
    onFilesSelected: mockOnFilesSelected,
    maxFiles: 5,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: [
      'image/jpeg', 'image/png', 'application/pdf', 'text/plain'
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default validation mocks
    const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
    validateFileSecurity.mockReturnValue({ isValid: true });
    validateFileSize.mockReturnValue({ isValid: true });
  });

  describe('Component Rendering', () => {
    it('should render upload area with correct text', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      expect(screen.getByText('Drop files here or click to select')).toBeInTheDocument();
      expect(screen.getByText('Max 5 files, 10485760 bytes each')).toBeInTheDocument();
    });

    it('should render with custom props', () => {
      render(
        <EnhancedFileUpload
          {...defaultProps}
          maxFiles={3}
          maxFileSize={5 * 1024 * 1024}
        />
      );
      
      expect(screen.getByText('Max 3 files, 5242880 bytes each')).toBeInTheDocument();
    });

    it('should show disabled state when disabled prop is true', () => {
      render(<EnhancedFileUpload {...defaultProps} disabled={true} />);
      
      const uploadArea = screen.getByText('Drop files here or click to select').closest('div');
      expect(uploadArea).toHaveClass('opacity-50', 'cursor-not-allowed');
    });

    it('should have proper accessibility attributes', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      expect(fileInput).toHaveAttribute('type', 'file');
      expect(fileInput).toHaveAttribute('multiple');
    });
  });

  describe('File Selection via Click', () => {
    it('should trigger file input when upload area is clicked', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      const uploadArea = screen.getByText('Drop files here or click to select').closest('div');
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const clickSpy = vi.spyOn(fileInput, 'click');
      
      fireEvent.click(uploadArea!);
      
      expect(clickSpy).toHaveBeenCalled();
    });

    it('should not trigger file input when disabled', () => {
      render(<EnhancedFileUpload {...defaultProps} disabled={true} />);
      
      const uploadArea = screen.getByText('Drop files here or click to select').closest('div');
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const clickSpy = vi.spyOn(fileInput, 'click');
      
      fireEvent.click(uploadArea!);
      
      expect(clickSpy).not.toHaveBeenCalled();
    });

    it('should handle file selection through input', () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ isValid: true });
      validateFileSize.mockReturnValue({ isValid: true });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const mockFile = new File(['test content'], 'test.txt', { type: 'text/plain' });
      Object.defineProperty(mockFile, 'size', { value: 1024 });
      
      fireEvent.change(fileInput, {
        target: { files: [mockFile] }
      });
      
      expect(mockOnFilesSelected).toHaveBeenCalledWith([mockFile]);
    });
  });

  describe('Drag and Drop Functionality', () => {
    it('should handle drag enter and show active state', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      const uploadArea = screen.getByText('Drop files here or click to select').closest('div');
      
      fireEvent.dragEnter(uploadArea!);
      
      expect(uploadArea).toHaveClass('border-blue-500', 'bg-blue-50');
    });

    it('should handle drag leave and remove active state', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      const uploadArea = screen.getByText('Drop files here or click to select').closest('div');
      
      fireEvent.dragEnter(uploadArea!);
      expect(uploadArea).toHaveClass('border-blue-500', 'bg-blue-50');
      
      fireEvent.dragLeave(uploadArea!);
      expect(uploadArea).not.toHaveClass('border-blue-500', 'bg-blue-50');
    });

    it('should handle drag over without changing state', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      const uploadArea = screen.getByText('Drop files here or click to select').closest('div');
      
      fireEvent.dragOver(uploadArea!);
      
      // Should maintain active state from dragEnter
      expect(uploadArea).toHaveClass('border-blue-500', 'bg-blue-50');
    });

    it('should handle file drop and process files', () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ isValid: true });
      validateFileSize.mockReturnValue({ isValid: true });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const uploadArea = screen.getByText('Drop files here or click to select').closest('div');
      
      const mockFile = new File(['test content'], 'test.txt', { type: 'text/plain' });
      Object.defineProperty(mockFile, 'size', { value: 1024 });
      
      fireEvent.drop(uploadArea!, {
        dataTransfer: {
          files: [mockFile]
        }
      });
      
      expect(mockOnFilesSelected).toHaveBeenCalledWith([mockFile]);
      expect(uploadArea).not.toHaveClass('border-blue-500', 'bg-blue-50');
    });

    it('should prevent default behavior on drag events', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      const uploadArea = screen.getByText('Drop files here or click to select').closest('div');
      
      const dragEnterEvent = new Event('dragenter', { bubbles: true });
      const preventDefaultSpy = vi.spyOn(dragEnterEvent, 'preventDefault');
      
      fireEvent(uploadArea!, dragEnterEvent);
      
      expect(preventDefaultSpy).toHaveBeenCalled();
    });
  });

  describe('File Validation', () => {
    it('should validate file size and reject oversized files', () => {
      const { validateFileSize } = require('../FileAttachmentDisplay');
      validateFileSize.mockReturnValue({ 
        isValid: false, 
        error: 'File too large' 
      });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const largeFile = new File(['large content'], 'large.txt', { type: 'text/plain' });
      Object.defineProperty(largeFile, 'size', { value: 20 * 1024 * 1024 }); // 20MB
      
      fireEvent.change(fileInput, {
        target: { files: [largeFile] }
      });
      
      expect(toast.error).toHaveBeenCalledWith('File too large');
      expect(mockOnFilesSelected).not.toHaveBeenCalled();
    });

    it('should validate file type and reject unsupported types', () => {
      const { validateFileSecurity } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ 
        isValid: false, 
        error: 'File type not supported' 
      });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const unsupportedFile = new File(['content'], 'malware.exe', { type: 'application/octet-stream' });
      
      fireEvent.change(fileInput, {
        target: { files: [unsupportedFile] }
      });
      
      expect(toast.error).toHaveBeenCalledWith('File type not supported');
      expect(mockOnFilesSelected).not.toHaveBeenCalled();
    });

    it('should validate maximum file count', () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ isValid: true });
      validateFileSize.mockReturnValue({ isValid: true });

      render(<EnhancedFileUpload {...defaultProps} maxFiles={2} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const files = [
        new File(['1'], 'file1.txt', { type: 'text/plain' }),
        new File(['2'], 'file2.txt', { type: 'text/plain' }),
        new File(['3'], 'file3.txt', { type: 'text/plain' }),
      ];
      
      fireEvent.change(fileInput, {
        target: { files }
      });
      
      expect(toast.error).toHaveBeenCalledWith('Maximum 2 files allowed');
      expect(mockOnFilesSelected).toHaveBeenCalledWith([files[0], files[1]]);
    });

    it('should pass valid files to callback', () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ isValid: true });
      validateFileSize.mockReturnValue({ isValid: true });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const validFiles = [
        new File(['content1'], 'file1.txt', { type: 'text/plain' }),
        new File(['content2'], 'file2.jpg', { type: 'image/jpeg' }),
      ];
      
      fireEvent.change(fileInput, {
        target: { files: validFiles }
      });
      
      expect(mockOnFilesSelected).toHaveBeenCalledWith(validFiles);
    });

    it('should filter out invalid files and pass only valid ones', () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
      
      // Mock different validation results for different files
      validateFileSecurity.mockImplementation((fileName) => {
        if (fileName === 'malware.exe') {
          return { isValid: false, error: 'Dangerous file type' };
        }
        return { isValid: true };
      });
      
      validateFileSize.mockImplementation((size) => {
        if (size > 10 * 1024 * 1024) {
          return { isValid: false, error: 'File too large' };
        }
        return { isValid: true };
      });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const mixedFiles = [
        new File(['valid'], 'valid.txt', { type: 'text/plain' }),
        new File(['malware'], 'malware.exe', { type: 'application/octet-stream' }),
        new File(['large'], 'large.txt', { type: 'text/plain' }),
      ];
      
      // Set sizes
      Object.defineProperty(mixedFiles[0], 'size', { value: 1024 });
      Object.defineProperty(mixedFiles[1], 'size', { value: 1024 });
      Object.defineProperty(mixedFiles[2], 'size', { value: 20 * 1024 * 1024 });
      
      fireEvent.change(fileInput, {
        target: { files: mixedFiles }
      });
      
      expect(toast.error).toHaveBeenCalledWith('Dangerous file type');
      expect(toast.error).toHaveBeenCalledWith('File too large');
      expect(mockOnFilesSelected).toHaveBeenCalledWith([mixedFiles[0]]);
    });
  });

  describe('Security Measures', () => {
    it('should call security validation for each file', () => {
      const { validateFileSecurity } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ isValid: true });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const files = [
        new File(['content1'], 'file1.txt', { type: 'text/plain' }),
        new File(['content2'], 'file2.jpg', { type: 'image/jpeg' }),
      ];
      
      fireEvent.change(fileInput, {
        target: { files }
      });
      
      expect(validateFileSecurity).toHaveBeenCalledWith('file1.txt', 'text/plain');
      expect(validateFileSecurity).toHaveBeenCalledWith('file2.jpg', 'image/jpeg');
    });

    it('should prevent execution of dangerous file types', () => {
      const { validateFileSecurity } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ 
        isValid: false, 
        error: 'Executable files are not allowed' 
      });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const dangerousFile = new File(['malicious code'], 'virus.exe', { 
        type: 'application/octet-stream' 
      });
      
      fireEvent.change(fileInput, {
        target: { files: [dangerousFile] }
      });
      
      expect(toast.error).toHaveBeenCalledWith('Executable files are not allowed');
      expect(mockOnFilesSelected).not.toHaveBeenCalled();
    });

    it('should validate MIME types against allowed list', () => {
      render(
        <EnhancedFileUpload 
          {...defaultProps} 
          allowedTypes={['image/jpeg', 'image/png']}
        />
      );
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      expect(fileInput).toHaveAttribute('accept', 'image/jpeg,image/png');
    });

    it('should handle files with no extension', () => {
      const { validateFileSecurity } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ isValid: true });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const noExtensionFile = new File(['content'], 'README', { type: 'text/plain' });
      
      fireEvent.change(fileInput, {
        target: { files: [noExtensionFile] }
      });
      
      expect(validateFileSecurity).toHaveBeenCalledWith('README', 'text/plain');
    });
  });

  describe('User Experience Features', () => {
    it('should show file count and size limits in UI', () => {
      const { formatFileSize } = require('../FileAttachmentDisplay');
      formatFileSize.mockReturnValue('10 MB');

      render(
        <EnhancedFileUpload 
          {...defaultProps}
          maxFiles={3}
          maxFileSize={10 * 1024 * 1024}
        />
      );
      
      expect(screen.getByText(/Max 3 files/)).toBeInTheDocument();
    });

    it('should provide helpful error messages', () => {
      const { validateFileSize } = require('../FileAttachmentDisplay');
      validateFileSize.mockReturnValue({ 
        isValid: false, 
        error: 'File size 15 MB exceeds maximum allowed size of 10 MB' 
      });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const largeFile = new File(['large content'], 'large.txt', { type: 'text/plain' });
      
      fireEvent.change(fileInput, {
        target: { files: [largeFile] }
      });
      
      expect(toast.error).toHaveBeenCalledWith(
        'File size 15 MB exceeds maximum allowed size of 10 MB'
      );
    });

    it('should handle empty file selection gracefully', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      fireEvent.change(fileInput, {
        target: { files: [] }
      });
      
      expect(mockOnFilesSelected).not.toHaveBeenCalled();
    });

    it('should handle null file list gracefully', () => {
      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      fireEvent.change(fileInput, {
        target: { files: null }
      });
      
      expect(mockOnFilesSelected).not.toHaveBeenCalled();
    });
  });

  describe('Integration with File Preview', () => {
    it('should work with file preview components', () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ isValid: true });
      validateFileSize.mockReturnValue({ isValid: true });

      const onFilesSelectedWithPreview = vi.fn((files) => {
        // Simulate preview generation
        files.forEach((file: File) => {
          expect(file).toBeInstanceOf(File);
          expect(file.name).toBeTruthy();
          expect(file.type).toBeTruthy();
        });
      });

      render(
        <EnhancedFileUpload 
          {...defaultProps}
          onFilesSelected={onFilesSelectedWithPreview}
        />
      );
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const imageFile = new File(['image data'], 'test.jpg', { type: 'image/jpeg' });
      
      fireEvent.change(fileInput, {
        target: { files: [imageFile] }
      });
      
      expect(onFilesSelectedWithPreview).toHaveBeenCalledWith([imageFile]);
    });
  });

  describe('Performance Considerations', () => {
    it('should handle large numbers of files efficiently', () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
      validateFileSecurity.mockReturnValue({ isValid: true });
      validateFileSize.mockReturnValue({ isValid: true });

      render(<EnhancedFileUpload {...defaultProps} maxFiles={50} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      // Create many files
      const manyFiles = Array.from({ length: 30 }, (_, i) => 
        new File([`content ${i}`], `file${i}.txt`, { type: 'text/plain' })
      );
      
      fireEvent.change(fileInput, {
        target: { files: manyFiles }
      });
      
      expect(mockOnFilesSelected).toHaveBeenCalledWith(manyFiles);
      expect(validateFileSecurity).toHaveBeenCalledTimes(30);
      expect(validateFileSize).toHaveBeenCalledTimes(30);
    });

    it('should not block UI during validation', async () => {
      const { validateFileSecurity, validateFileSize } = require('../FileAttachmentDisplay');
      
      // Simulate slow validation
      validateFileSecurity.mockImplementation(() => {
        return new Promise(resolve => 
          setTimeout(() => resolve({ isValid: true }), 10)
        );
      });
      validateFileSize.mockReturnValue({ isValid: true });

      render(<EnhancedFileUpload {...defaultProps} />);
      
      const fileInput = screen.getByRole('button', { hidden: true });
      
      const file = new File(['content'], 'test.txt', { type: 'text/plain' });
      
      fireEvent.change(fileInput, {
        target: { files: [file] }
      });
      
      // UI should remain responsive
      expect(screen.getByText('Drop files here or click to select')).toBeInTheDocument();
    });
  });
});