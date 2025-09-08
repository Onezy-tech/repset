import RegistrationFormSubmission from '@/components/register/RegistrationFormSubmission';
import RegistrationErrorBoundary from '@/components/ui/error-boundaries/RegistrationErrorBoundary';
import { RegistrationErrorHandler } from '@/lib/errors/registration-error-handler';
import { MinimalGymData } from '@/lib/form-state-manager';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock dependencies
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/lib/form-state-manager', () => ({
  FormStateManager: {
    saveFormData: vi.fn(),
    getFormData: vi.fn(),
    clearFormData: vi.fn(),
    preserveForAuth: vi.fn(),
    restoreAfterAuth: vi.fn(),
    hasPreservedData: vi.fn(),
  },
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => React.createElement('div', props, children),
  },
  AnimatePresence: ({ children }: any) => children,
}));

vi.mock('@/components/ui/NetworkStatus', () => ({
  default: () => null,
  useNetworkStatus: () => ({ isOnline: true, wasOffline: false }),
}));

vi.mock('@/lib/request-deduplication', () => ({
  useRequestDeduplication: () => ({
    deduplicate: vi.fn(),
    fetch: vi.fn(),
    mutation: vi.fn((key, fn) => fn()),
    clear: vi.fn(),
    getStats: vi.fn(),
  }),
  requestDeduplicator: {
    deduplicate: vi.fn(),
    fetch: vi.fn(),
    mutation: vi.fn(),
    clear: vi.fn(),
    getStats: vi.fn(),
  },
}));

describe('Registration Error Handling', () => {
  const mockFormData: MinimalGymData = {
    name: 'Test Gym',
    address: {
      street: '123 Test St',
      city: 'Test City',
      state: 'Test State',
      postalCode: '12345',
      country: 'India',
    },
    phone: '+91 98765 43210',
    email: 'test@testgym.com',
    coordinates: {
      latitude: 12.9716,
      longitude: 77.5946,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock sessionStorage
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
      },
      writable: true,
    });
  });

  describe('RegistrationErrorHandler', () => {
    describe('categorizeError', () => {
      it('should categorize network errors correctly', () => {
        const networkError = new Error('Network request failed');
        networkError.name = 'NetworkError';
        
        const result = RegistrationErrorHandler.categorizeError(networkError);
        
        expect(result.type).toBe('NETWORK');
        expect(result.retryable).toBe(true);
        expect(result.userMessage).toContain('Connection error');
      });

      it('should categorize auth errors correctly', () => {
        const authError = { message: 'UNAUTHORIZED', status: 401 };
        
        const result = RegistrationErrorHandler.categorizeError(authError);
        
        expect(result.type).toBe('AUTH');
        expect(result.retryable).toBe(false);
        expect(result.userMessage).toContain('sign in');
      });

      it('should categorize validation errors correctly', () => {
        const validationError = { message: 'Validation failed', status: 400 };
        
        const result = RegistrationErrorHandler.categorizeError(validationError);
        
        expect(result.type).toBe('VALIDATION');
        expect(result.retryable).toBe(false);
        expect(result.userMessage).toContain('form data');
      });

      it('should categorize server errors correctly', () => {
        const serverError = { message: 'Internal server error', status: 500 };
        
        const result = RegistrationErrorHandler.categorizeError(serverError);
        
        expect(result.type).toBe('SERVER');
        expect(result.retryable).toBe(true);
        expect(result.userMessage).toContain('Server error');
      });
    });

    describe('checkNetworkConnectivity', () => {
      it('should return true when network is available', async () => {
        global.fetch = vi.fn().mockResolvedValue({ ok: true });
        
        const result = await RegistrationErrorHandler.checkNetworkConnectivity();
        
        expect(result).toBe(true);
      });

      it('should return false when network is unavailable', async () => {
        global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));
        
        const result = await RegistrationErrorHandler.checkNetworkConnectivity();
        
        expect(result).toBe(false);
      });
    });
  });

  describe('RegistrationErrorBoundary', () => {
    // Component that throws an error for testing
    const ErrorThrowingComponent = ({ shouldThrow }: { shouldThrow: boolean }) => {
      if (shouldThrow) {
        throw new Error('Test error for error boundary');
      }
      return React.createElement('div', null, 'No error');
    };

    it('should render children when no error occurs', () => {
      render(
        React.createElement(RegistrationErrorBoundary, null,
          React.createElement(ErrorThrowingComponent, { shouldThrow: false })
        )
      );
      
      expect(screen.getByText('No error')).toBeInTheDocument();
    });

    it('should render error UI when error occurs', () => {
      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      render(
        React.createElement(RegistrationErrorBoundary, { formData: mockFormData },
          React.createElement(ErrorThrowingComponent, { shouldThrow: true })
        )
      );
      
      expect(screen.getByText('Registration Error')).toBeInTheDocument();
      
      consoleSpy.mockRestore();
    });
  });

  describe('RegistrationFormSubmission', () => {
    const mockOnSubmit = vi.fn();

    beforeEach(() => {
      mockOnSubmit.mockClear();
    });

    it('should render submit button with correct text', () => {
      render(
        React.createElement(RegistrationFormSubmission, {
          formData: mockFormData,
          onSubmit: mockOnSubmit,
          isSubmitting: false,
        })
      );
      
      expect(screen.getByText('Register Gym')).toBeInTheDocument();
    });

    it('should show loading state when submitting', () => {
      render(
        React.createElement(RegistrationFormSubmission, {
          formData: mockFormData,
          onSubmit: mockOnSubmit,
          isSubmitting: true,
        })
      );
      
      expect(screen.getByText('Registering...')).toBeInTheDocument();
    });

    it('should disable submit button when disabled prop is true', () => {
      render(
        React.createElement(RegistrationFormSubmission, {
          formData: mockFormData,
          onSubmit: mockOnSubmit,
          isSubmitting: false,
          disabled: true,
        })
      );
      
      const submitButton = screen.getByRole('button');
      expect(submitButton).toBeDisabled();
    });
  });

  describe('Error Recovery', () => {
    it('should store and retrieve errors for debugging', () => {
      const error = new Error('Test error');
      const registrationError = RegistrationErrorHandler.categorizeError(error);
      
      RegistrationErrorHandler.storeError(registrationError);
      
      const storedErrors = RegistrationErrorHandler.getStoredErrors();
      expect(storedErrors).toHaveLength(1);
      expect(storedErrors[0].message).toBe('Test error');
    });

    it('should clear stored errors', () => {
      const error = new Error('Test error');
      const registrationError = RegistrationErrorHandler.categorizeError(error);
      
      RegistrationErrorHandler.storeError(registrationError);
      RegistrationErrorHandler.clearStoredErrors();
      
      const storedErrors = RegistrationErrorHandler.getStoredErrors();
      expect(storedErrors).toHaveLength(0);
    });

    it('should calculate retry delay with exponential backoff', () => {
      const delay1 = RegistrationErrorHandler.calculateRetryDelay(1);
      const delay2 = RegistrationErrorHandler.calculateRetryDelay(2);
      const delay3 = RegistrationErrorHandler.calculateRetryDelay(3);
      
      expect(delay2).toBeGreaterThan(delay1);
      expect(delay3).toBeGreaterThan(delay2);
      expect(delay3).toBeLessThanOrEqual(10000); // Max delay
    });
  });
});