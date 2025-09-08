/**
 * Unit tests for useAuthFlowRestoration hook
 */

import { AuthFlowHandler } from '@/lib/auth-flow-handler';
import { MinimalGymData } from '@/lib/form-state-manager';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthFlowRestoration } from '../useAuthFlowRestoration';

// Mock dependencies
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('@/lib/auth-flow-handler');

// Test data
const testFormData: MinimalGymData = {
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
    latitude: 19.0760,
    longitude: 72.8777,
  },
};

describe('useAuthFlowRestoration', () => {
  const mockPush = vi.fn();
  const mockGetAuthFlowState = vi.fn();
  const mockHandleAuthSuccess = vi.fn();
  const mockShouldRedirectAfterAuth = vi.fn();
  const mockGetPostAuthRedirectUrl = vi.fn();
  const mockRetryAuthFlow = vi.fn();
  const mockCleanup = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    
    const { useRouter } = require('next/navigation');
    vi.mocked(useRouter).mockReturnValue({ push: mockPush } as any);

    // Mock AuthFlowHandler methods
    (AuthFlowHandler.getAuthFlowState as any) = mockGetAuthFlowState;
    (AuthFlowHandler.handleAuthSuccess as any) = mockHandleAuthSuccess;
    (AuthFlowHandler.shouldRedirectAfterAuth as any) = mockShouldRedirectAfterAuth;
    (AuthFlowHandler.getPostAuthRedirectUrl as any) = mockGetPostAuthRedirectUrl;
    (AuthFlowHandler.retryAuthFlow as any) = mockRetryAuthFlow;
    (AuthFlowHandler.cleanup as any) = mockCleanup;

    // Default mock implementations
    mockGetAuthFlowState.mockReturnValue({
      isAuthRequired: false,
      hasPreservedData: false,
      returnUrl: null,
      error: null,
    });
    mockHandleAuthSuccess.mockReturnValue(null);
    mockShouldRedirectAfterAuth.mockReturnValue(false);
    mockGetPostAuthRedirectUrl.mockReturnValue(null);
  });

  describe('Basic Hook Functionality', () => {
    it('should initialize with default state', async () => {
      const { result } = renderHook(() => useAuthFlowRestoration());

      expect(result.current.isLoading).toBe(true);
      expect(result.current.restoredData).toBeNull();
      expect(result.current.authFlowState).toEqual({
        isAuthRequired: false,
        hasPreservedData: false,
        returnUrl: null,
        error: null,
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
    });

    it('should get auth flow state on mount', async () => {
      const mockState = {
        isAuthRequired: false,
        hasPreservedData: true,
        returnUrl: '/test-return',
        error: null,
      };
      mockGetAuthFlowState.mockReturnValue(mockState);

      const { result } = renderHook(() => useAuthFlowRestoration());

      await waitFor(() => {
        expect(result.current.authFlowState).toEqual(mockState);
        expect(mockGetAuthFlowState).toHaveBeenCalled();
      });
    });
  });

  describe('Data Restoration', () => {
    it('should restore data when preserved data exists', async () => {
      mockGetAuthFlowState.mockReturnValue({
        isAuthRequired: false,
        hasPreservedData: true,
        returnUrl: '/test-return',
        error: null,
      });
      mockHandleAuthSuccess.mockReturnValue(testFormData);

      const onDataRestored = vi.fn();
      const onAuthSuccess = vi.fn();

      const { result } = renderHook(() => 
        useAuthFlowRestoration({
          onDataRestored,
          onAuthSuccess,
        })
      );

      await waitFor(() => {
        expect(result.current.restoredData).toEqual(testFormData);
        expect(onDataRestored).toHaveBeenCalledWith(testFormData);
        expect(onAuthSuccess).toHaveBeenCalled();
        expect(mockHandleAuthSuccess).toHaveBeenCalled();
      });
    });

    it('should not restore data when no preserved data exists', async () => {
      mockGetAuthFlowState.mockReturnValue({
        isAuthRequired: false,
        hasPreservedData: false,
        returnUrl: null,
        error: null,
      });

      const onDataRestored = vi.fn();

      const { result } = renderHook(() => 
        useAuthFlowRestoration({
          onDataRestored,
        })
      );

      await waitFor(() => {
        expect(result.current.restoredData).toBeNull();
        expect(onDataRestored).not.toHaveBeenCalled();
        expect(mockHandleAuthSuccess).not.toHaveBeenCalled();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle auth errors', async () => {
      const authError = {
        type: 'AUTH_FAILED' as const,
        message: 'Authentication failed',
        retryable: false,
        timestamp: Date.now(),
      };

      mockGetAuthFlowState.mockReturnValue({
        isAuthRequired: false,
        hasPreservedData: false,
        returnUrl: null,
        error: authError,
      });

      const onAuthError = vi.fn();

      const { result } = renderHook(() => 
        useAuthFlowRestoration({
          onAuthError,
        })
      );

      await waitFor(() => {
        expect(result.current.authFlowState.error).toEqual(authError);
        expect(onAuthError).toHaveBeenCalledWith(authError);
      });
    });

    it('should handle restoration errors gracefully', async () => {
      mockGetAuthFlowState.mockReturnValue({
        isAuthRequired: false,
        hasPreservedData: true,
        returnUrl: '/test-return',
        error: null,
      });
      mockHandleAuthSuccess.mockImplementation(() => {
        throw new Error('Restoration failed');
      });

      const onAuthError = vi.fn();

      const { result } = renderHook(() => 
        useAuthFlowRestoration({
          onAuthError,
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(onAuthError).toHaveBeenCalledWith(expect.any(Error));
      });
    });
  });

  describe('Auto Redirect', () => {
    it('should auto-redirect when enabled and conditions are met', async () => {
      mockGetAuthFlowState.mockReturnValue({
        isAuthRequired: false,
        hasPreservedData: false,
        returnUrl: null,
        error: null,
      });
      mockShouldRedirectAfterAuth.mockReturnValue(true);
      mockGetPostAuthRedirectUrl.mockReturnValue('/redirect-target');

      // Mock window.location.pathname
      Object.defineProperty(window, 'location', {
        value: { pathname: '/current-path' },
        writable: true,
      });

      renderHook(() => 
        useAuthFlowRestoration({
          autoRedirect: true,
        })
      );

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/redirect-target');
      });
    });

    it('should not auto-redirect when disabled', async () => {
      mockShouldRedirectAfterAuth.mockReturnValue(true);
      mockGetPostAuthRedirectUrl.mockReturnValue('/redirect-target');

      renderHook(() => 
        useAuthFlowRestoration({
          autoRedirect: false,
        })
      );

      await waitFor(() => {
        expect(mockPush).not.toHaveBeenCalled();
      });
    });

    it('should not redirect to same page', async () => {
      mockGetAuthFlowState.mockReturnValue({
        isAuthRequired: false,
        hasPreservedData: false,
        returnUrl: null,
        error: null,
      });
      mockShouldRedirectAfterAuth.mockReturnValue(true);
      mockGetPostAuthRedirectUrl.mockReturnValue('/current-path');

      Object.defineProperty(window, 'location', {
        value: { pathname: '/current-path' },
        writable: true,
      });

      renderHook(() => 
        useAuthFlowRestoration({
          autoRedirect: true,
        })
      );

      await waitFor(() => {
        expect(mockPush).not.toHaveBeenCalled();
      });
    });
  });

  describe('Retry Auth Flow', () => {
    it('should retry auth flow successfully', async () => {
      mockRetryAuthFlow.mockResolvedValue(undefined);

      const { result } = renderHook(() => useAuthFlowRestoration());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.retryAuth(testFormData);
      });

      expect(mockRetryAuthFlow).toHaveBeenCalledWith(testFormData);
    });

    it('should handle retry auth flow errors', async () => {
      const retryError = new Error('Retry failed');
      mockRetryAuthFlow.mockRejectedValue(retryError);

      const onAuthError = vi.fn();

      const { result } = renderHook(() => 
        useAuthFlowRestoration({
          onAuthError,
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await expect(
        act(async () => {
          await result.current.retryAuth(testFormData);
        })
      ).rejects.toThrow('Retry failed');

      expect(onAuthError).toHaveBeenCalledWith(retryError);
    });

    it('should set loading state during retry', async () => {
      let resolveRetry: () => void;
      const retryPromise = new Promise<void>((resolve) => {
        resolveRetry = resolve;
      });
      mockRetryAuthFlow.mockReturnValue(retryPromise);

      const { result } = renderHook(() => useAuthFlowRestoration());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.retryAuth(testFormData);
      });

      expect(result.current.isLoading).toBe(true);

      act(() => {
        resolveRetry!();
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
    });
  });

  describe('Clear Auth State', () => {
    it('should clear auth state and reset hook state', async () => {
      mockGetAuthFlowState.mockReturnValue({
        isAuthRequired: false,
        hasPreservedData: true,
        returnUrl: '/test-return',
        error: null,
      });
      mockHandleAuthSuccess.mockReturnValue(testFormData);

      const { result } = renderHook(() => useAuthFlowRestoration());

      await waitFor(() => {
        expect(result.current.restoredData).toEqual(testFormData);
      });

      act(() => {
        result.current.clearAuthState();
      });

      expect(mockCleanup).toHaveBeenCalled();
      expect(result.current.authFlowState).toEqual({
        isAuthRequired: false,
        hasPreservedData: false,
        returnUrl: null,
        error: null,
      });
      expect(result.current.restoredData).toBeNull();
    });
  });
});

describe('useGymRegistrationAuthFlow', () => {
  it('should use auth flow restoration with correct options', () => {
    const mockUseAuthFlowRestoration = vi.fn();
    
    // Mock the base hook
    vi.doMock('../useAuthFlowRestoration', () => ({
      useAuthFlowRestoration: mockUseAuthFlowRestoration,
    }));

    const { useGymRegistrationAuthFlow } = require('../useAuthFlowRestoration');

    useGymRegistrationAuthFlow();

    expect(mockUseAuthFlowRestoration).toHaveBeenCalledWith({
      autoRedirect: false,
    });
  });
});