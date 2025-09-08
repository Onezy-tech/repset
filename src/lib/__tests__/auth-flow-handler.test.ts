/**
 * Tests for Authentication Flow Handler
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthFlowError, AuthFlowHandler, createAuthFlowError, getAuthFlowRedirectUrl, isAuthFlowPage } from '../auth-flow-handler';
import { FormStateManager, MinimalGymData } from '../form-state-manager';

// Mock FormStateManager
vi.mock('../form-state-manager', () => ({
  FormStateManager: {
    preserveForAuth: vi.fn(),
    restoreAfterAuth: vi.fn(),
    hasPreservedData: vi.fn(),
    clearFormData: vi.fn(),
  },
}));

// Mock window.location
const mockLocation = {
  pathname: '/gym/register-quick',
  href: '',
};

Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true,
});

// Mock sessionStorage
const mockSessionStorage = {
  store: new Map<string, string>(),
  getItem: vi.fn((key: string) => mockSessionStorage.store.get(key) || null),
  setItem: vi.fn((key: string, value: string) => {
    mockSessionStorage.store.set(key, value);
  }),
  removeItem: vi.fn((key: string) => {
    mockSessionStorage.store.delete(key);
  }),
  clear: vi.fn(() => {
    mockSessionStorage.store.clear();
  }),
};

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
});

// Test data
const validGymData: MinimalGymData = {
  name: 'Test Gym',
  address: {
    street: '123 Test Street',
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

describe('AuthFlowHandler', () => {
  beforeEach(() => {
    mockSessionStorage.clear();
    vi.clearAllMocks();
    mockLocation.pathname = '/gym/register-quick';
    mockLocation.href = '';
  });

  describe('preserveAndRedirectToAuth', () => {
    it('should preserve form data and set return URL', async () => {
      const preserveForAuthSpy = vi.mocked(FormStateManager.preserveForAuth);
      
      // Mock window.location.href assignment
      let redirectUrl = '';
      Object.defineProperty(window.location, 'href', {
        set: (url: string) => { redirectUrl = url; },
        get: () => redirectUrl,
      });

      await AuthFlowHandler.preserveAndRedirectToAuth(validGymData);

      expect(preserveForAuthSpy).toHaveBeenCalledWith(validGymData);
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
        'gym_registration_return_url',
        '/gym/register-quick'
      );
      expect(redirectUrl).toBe('/sign-in');
    });

    it('should use custom return URL when provided', async () => {
      const customReturnUrl = '/custom-return';
      
      let redirectUrl = '';
      Object.defineProperty(window.location, 'href', {
        set: (url: string) => { redirectUrl = url; },
        get: () => redirectUrl,
      });

      await AuthFlowHandler.preserveAndRedirectToAuth(validGymData, {
        returnUrl: customReturnUrl,
      });

      expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
        'gym_registration_return_url',
        customReturnUrl
      );
      expect(redirectUrl).toBe(`/sign-in?redirect_url=${encodeURIComponent(customReturnUrl)}`);
    });

    it('should handle errors gracefully', async () => {
      const preserveForAuthSpy = vi.mocked(FormStateManager.preserveForAuth);
      preserveForAuthSpy.mockImplementation(() => {
        throw new Error('Storage error');
      });

      await expect(
        AuthFlowHandler.preserveAndRedirectToAuth(validGymData)
      ).rejects.toThrow('Failed to initiate authentication flow');
    });
  });

  describe('handleAuthSuccess', () => {
    it('should restore form data and clear return URL', () => {
      const mockRestoredData = validGymData;
      const restoreAfterAuthSpy = vi.mocked(FormStateManager.restoreAfterAuth);
      restoreAfterAuthSpy.mockReturnValue(mockRestoredData);

      // Set up return URL
      mockSessionStorage.setItem('gym_registration_return_url', '/test-return');

      const result = AuthFlowHandler.handleAuthSuccess();

      expect(restoreAfterAuthSpy).toHaveBeenCalled();
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('gym_registration_return_url');
      expect(result).toEqual(mockRestoredData);
    });

    it('should return null when no data to restore', () => {
      const restoreAfterAuthSpy = vi.mocked(FormStateManager.restoreAfterAuth);
      restoreAfterAuthSpy.mockReturnValue(null);

      const result = AuthFlowHandler.handleAuthSuccess();

      expect(result).toBeNull();
    });

    it('should handle errors gracefully', () => {
      const restoreAfterAuthSpy = vi.mocked(FormStateManager.restoreAfterAuth);
      restoreAfterAuthSpy.mockImplementation(() => {
        throw new Error('Restore error');
      });

      const result = AuthFlowHandler.handleAuthSuccess();

      expect(result).toBeNull();
    });
  });

  describe('handleAuthFailure', () => {
    it('should preserve form data and handle auth error', () => {
      const preserveForAuthSpy = vi.mocked(FormStateManager.preserveForAuth);
      const error = new Error('unauthorized access');

      // Call the method - should not throw
      expect(() => {
        AuthFlowHandler.handleAuthFailure(error, validGymData);
      }).not.toThrow();

      // Verify form data was preserved
      expect(preserveForAuthSpy).toHaveBeenCalledWith(validGymData);
    });

    it('should categorize different error types correctly', () => {
      const networkError = new Error('Network request failed');
      const sessionError = new Error('Session expired');
      const unknownError = new Error('Something went wrong');

      AuthFlowHandler.handleAuthFailure(networkError);
      let storedError = JSON.parse(mockSessionStorage.store.get('gym_registration_auth_error')!);
      expect(storedError.type).toBe('NETWORK_ERROR');

      AuthFlowHandler.handleAuthFailure(sessionError);
      storedError = JSON.parse(mockSessionStorage.store.get('gym_registration_auth_error')!);
      expect(storedError.type).toBe('SESSION_EXPIRED');

      AuthFlowHandler.handleAuthFailure(unknownError);
      storedError = JSON.parse(mockSessionStorage.store.get('gym_registration_auth_error')!);
      expect(storedError.type).toBe('UNKNOWN');
    });
  });

  describe('shouldRedirectAfterAuth', () => {
    it('should return true when return URL and preserved data exist', () => {
      mockSessionStorage.setItem('gym_registration_return_url', '/test-return');
      const hasPreservedDataSpy = vi.mocked(FormStateManager.hasPreservedData);
      hasPreservedDataSpy.mockReturnValue(true);

      const result = AuthFlowHandler.shouldRedirectAfterAuth();

      expect(result).toBe(true);
    });

    it('should return false when no return URL', () => {
      const hasPreservedDataSpy = vi.mocked(FormStateManager.hasPreservedData);
      hasPreservedDataSpy.mockReturnValue(true);

      const result = AuthFlowHandler.shouldRedirectAfterAuth();

      expect(result).toBe(false);
    });

    it('should return false when no preserved data', () => {
      mockSessionStorage.setItem('gym_registration_return_url', '/test-return');
      const hasPreservedDataSpy = vi.mocked(FormStateManager.hasPreservedData);
      hasPreservedDataSpy.mockReturnValue(false);

      const result = AuthFlowHandler.shouldRedirectAfterAuth();

      expect(result).toBe(false);
    });
  });

  describe('getAuthFlowState', () => {
    it('should return current auth flow state', () => {
      mockSessionStorage.setItem('gym_registration_return_url', '/test-return');
      const hasPreservedDataSpy = vi.mocked(FormStateManager.hasPreservedData);
      hasPreservedDataSpy.mockReturnValue(true);

      const authError: AuthFlowError = {
        type: 'AUTH_FAILED',
        message: 'Test error',
        retryable: false,
        timestamp: Date.now(),
      };
      mockSessionStorage.setItem('gym_registration_auth_error', JSON.stringify(authError));

      const state = AuthFlowHandler.getAuthFlowState();

      expect(state.hasPreservedData).toBe(true);
      expect(state.returnUrl).toBe('/test-return');
      expect(state.error).toEqual(authError);
    });
  });

  describe('retryAuthFlow', () => {
    it('should retry auth flow with exponential backoff', async () => {
      const preserveAndRedirectSpy = vi.spyOn(AuthFlowHandler, 'preserveAndRedirectToAuth');
      preserveAndRedirectSpy.mockResolvedValue();

      await AuthFlowHandler.retryAuthFlow(validGymData, 1);

      expect(preserveAndRedirectSpy).toHaveBeenCalledWith(validGymData);
    });

    it('should throw error after max retry attempts', async () => {
      const preserveAndRedirectSpy = vi.spyOn(AuthFlowHandler, 'preserveAndRedirectToAuth');
      preserveAndRedirectSpy.mockRejectedValue(new Error('Auth failed'));

      await expect(
        AuthFlowHandler.retryAuthFlow(validGymData, 4) // Exceeds max attempts
      ).rejects.toThrow('Maximum retry attempts exceeded');
    });
  });

  describe('cleanup', () => {
    it('should clear all auth flow state', () => {
      const clearFormDataSpy = vi.mocked(FormStateManager.clearFormData);
      
      // Set up some state
      mockSessionStorage.setItem('gym_registration_return_url', '/test');
      mockSessionStorage.setItem('gym_registration_auth_error', '{}');

      AuthFlowHandler.cleanup();

      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('gym_registration_return_url');
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('gym_registration_auth_error');
      expect(clearFormDataSpy).toHaveBeenCalled();
    });
  });
});

describe('Utility Functions', () => {
  describe('createAuthFlowError', () => {
    it('should create auth flow error from generic error', () => {
      const error = new Error('Test error');
      const authError = createAuthFlowError(error, 'AUTH_FAILED');

      expect(authError.type).toBe('AUTH_FAILED');
      expect(authError.message).toBe('Authentication failed. Please check your credentials and try again.');
      expect(authError.retryable).toBe(false);
      expect(authError.timestamp).toBeCloseTo(Date.now(), -2);
    });
  });

  describe('isAuthFlowPage', () => {
    it('should return true for auth pages', () => {
      mockLocation.pathname = '/sign-in';
      expect(isAuthFlowPage()).toBe(true);

      mockLocation.pathname = '/sign-up';
      expect(isAuthFlowPage()).toBe(true);

      mockLocation.pathname = '/auth/callback';
      expect(isAuthFlowPage()).toBe(true);
    });

    it('should return false for non-auth pages', () => {
      mockLocation.pathname = '/gym/register-quick';
      expect(isAuthFlowPage()).toBe(false);

      mockLocation.pathname = '/dashboard';
      expect(isAuthFlowPage()).toBe(false);
    });
  });

  describe('getAuthFlowRedirectUrl', () => {
    it('should create redirect URL with return path', () => {
      mockLocation.pathname = '/gym/register-quick';
      
      const redirectUrl = getAuthFlowRedirectUrl();
      
      expect(redirectUrl).toBe('/sign-in?redirect_url=%2Fgym%2Fregister-quick');
    });

    it('should use custom auth page and return URL', () => {
      const redirectUrl = getAuthFlowRedirectUrl('/sign-up', '/custom-return');
      
      expect(redirectUrl).toBe('/sign-up?redirect_url=%2Fcustom-return');
    });
  });
});