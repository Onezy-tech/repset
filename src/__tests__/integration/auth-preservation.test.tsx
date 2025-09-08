/**
 * Integration Tests for Authentication Preservation Scenarios
 * Tests form data preservation during authentication flows
 */

import { AuthFlowRedirectHandler } from '@/components/auth/AuthFlowRedirectHandler';
import { AuthFlowHandler } from '@/lib/auth-flow-handler';
import { FormStateManager, MinimalGymData } from '@/lib/form-state-manager';
import { render, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock dependencies
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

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

describe('Authentication Preservation Integration Tests', () => {
  const mockPush = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    
    vi.mocked(useRouter).mockReturnValue({
      push: mockPush,
    } as any);

    // Mock window.location
    Object.defineProperty(window, 'location', {
      value: {
        pathname: '/gym/register-quick',
        href: '',
      },
      writable: true,
    });
  });

  describe('Form Data Preservation During Auth Flow', () => {
    it('should preserve form data when redirecting to authentication', async () => {
      const preserveForAuthSpy = vi.spyOn(FormStateManager, 'preserveForAuth');
      const setReturnUrlSpy = vi.spyOn(AuthFlowHandler as any, 'setReturnUrl');
      
      // Mock window.location.href assignment
      let redirectUrl = '';
      Object.defineProperty(window.location, 'href', {
        set: (url: string) => { redirectUrl = url; },
        get: () => redirectUrl,
      });

      await AuthFlowHandler.preserveAndRedirectToAuth(testFormData);

      expect(preserveForAuthSpy).toHaveBeenCalledWith(testFormData);
      expect(redirectUrl).toBe('/sign-in');
    });

    it('should restore form data after successful authentication', () => {
      // First preserve the data
      FormStateManager.preserveForAuth(testFormData);
      
      // Simulate successful auth
      const restoredData = AuthFlowHandler.handleAuthSuccess();
      
      expect(restoredData).toEqual(testFormData);
      
      // Data should be cleared after restoration
      const secondRestore = AuthFlowHandler.handleAuthSuccess();
      expect(secondRestore).toBeNull();
    });

    it('should handle auth failure and preserve form data for retry', () => {
      const preserveForAuthSpy = vi.spyOn(FormStateManager, 'preserveForAuth');
      const authError = new Error('Authentication failed');

      AuthFlowHandler.handleAuthFailure(authError, testFormData);

      expect(preserveForAuthSpy).toHaveBeenCalledWith(testFormData);
      
      // Should store error information
      const authFlowState = AuthFlowHandler.getAuthFlowState();
      expect(authFlowState.error).toBeTruthy();
      expect(authFlowState.error?.type).toBe('UNKNOWN');
    });

    it('should categorize different types of auth errors correctly', () => {
      const networkError = new Error('Network request failed');
      const unauthorizedError = new Error('Unauthorized access');
      const sessionError = new Error('Session expired');

      AuthFlowHandler.handleAuthFailure(networkError);
      let state = AuthFlowHandler.getAuthFlowState();
      expect(state.error?.type).toBe('NETWORK_ERROR');
      expect(state.error?.retryable).toBe(true);

      AuthFlowHandler.handleAuthFailure(unauthorizedError);
      state = AuthFlowHandler.getAuthFlowState();
      expect(state.error?.type).toBe('AUTH_FAILED');
      expect(state.error?.retryable).toBe(false);

      AuthFlowHandler.handleAuthFailure(sessionError);
      state = AuthFlowHandler.getAuthFlowState();
      expect(state.error?.type).toBe('SESSION_EXPIRED');
      expect(state.error?.retryable).toBe(false);
    });
  });

  describe('Auth Flow Redirect Handler Component', () => {
    it('should redirect to preserved return URL after auth', async () => {
      const { toast } = require('sonner');
      
      // Set up preserved state
      sessionStorage.setItem('gym_registration_return_url', '/gym/register-quick');
      vi.spyOn(AuthFlowHandler, 'shouldRedirectAfterAuth').mockReturnValue(true);
      vi.spyOn(AuthFlowHandler, 'getPostAuthRedirectUrl').mockReturnValue('/gym/register-quick');

      render(
        <AuthFlowRedirectHandler
          successMessage="Auth successful!"
          onRedirect={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('Auth successful!');
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/gym/register-quick');
      }, { timeout: 2000 });
    });

    it('should redirect to fallback URL when no return URL exists', async () => {
      vi.spyOn(AuthFlowHandler, 'shouldRedirectAfterAuth').mockReturnValue(false);

      render(
        <AuthFlowRedirectHandler
          fallbackUrl="/dashboard"
        />
      );

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard');
      });
    });

    it('should handle redirect errors gracefully', async () => {
      const { toast } = require('sonner');
      
      vi.spyOn(AuthFlowHandler, 'shouldRedirectAfterAuth').mockImplementation(() => {
        throw new Error('Redirect error');
      });

      render(
        <AuthFlowRedirectHandler
          fallbackUrl="/dashboard"
        />
      );

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          expect.stringContaining('Authentication successful, but redirect failed')
        );
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard');
      });
    });
  });

  describe('Auth Flow Retry Logic', () => {
    it('should retry auth flow with exponential backoff', async () => {
      const preserveAndRedirectSpy = vi.spyOn(AuthFlowHandler, 'preserveAndRedirectToAuth');
      preserveAndRedirectSpy.mockResolvedValue();

      await AuthFlowHandler.retryAuthFlow(testFormData, 1);

      expect(preserveAndRedirectSpy).toHaveBeenCalledWith(testFormData);
    });

    it('should fail after maximum retry attempts', async () => {
      const preserveAndRedirectSpy = vi.spyOn(AuthFlowHandler, 'preserveAndRedirectToAuth');
      preserveAndRedirectSpy.mockRejectedValue(new Error('Auth failed'));

      await expect(
        AuthFlowHandler.retryAuthFlow(testFormData, 4) // Exceeds max attempts
      ).rejects.toThrow('Maximum retry attempts exceeded');
    });

    it('should implement exponential backoff between retries', async () => {
      const preserveAndRedirectSpy = vi.spyOn(AuthFlowHandler, 'preserveAndRedirectToAuth');
      preserveAndRedirectSpy
        .mockRejectedValueOnce(new Error('First failure'))
        .mockRejectedValueOnce(new Error('Second failure'))
        .mockResolvedValueOnce();

      const startTime = Date.now();
      
      await AuthFlowHandler.retryAuthFlow(testFormData, 2);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should have waited at least 2 seconds (2^2 * 1000ms)
      expect(duration).toBeGreaterThanOrEqual(1900); // Allow some tolerance
    });
  });

  describe('Session Storage Management', () => {
    it('should handle session storage unavailability', () => {
      // Mock sessionStorage to throw errors
      const originalSetItem = sessionStorage.setItem;
      sessionStorage.setItem = vi.fn(() => {
        throw new Error('Storage not available');
      });

      // Should not throw error
      expect(() => {
        FormStateManager.saveFormData(testFormData);
      }).not.toThrow();

      // Restore original method
      sessionStorage.setItem = originalSetItem;
    });

    it('should expire old form data', () => {
      // Mock Date.now to simulate old data
      const originalNow = Date.now;
      Date.now = vi.fn(() => 1000000);
      
      FormStateManager.saveFormData(testFormData);
      
      // Simulate 31 minutes later (past expiration)
      Date.now = vi.fn(() => 1000000 + 31 * 60 * 1000);
      
      const retrieved = FormStateManager.getFormData();
      expect(retrieved).toBeNull();
      
      // Restore original Date.now
      Date.now = originalNow;
    });

    it('should clean up all auth flow state', () => {
      // Set up some state
      FormStateManager.saveFormData(testFormData);
      sessionStorage.setItem('gym_registration_return_url', '/test');
      sessionStorage.setItem('gym_registration_auth_error', '{}');

      AuthFlowHandler.cleanup();

      expect(FormStateManager.getFormData()).toBeNull();
      expect(sessionStorage.getItem('gym_registration_return_url')).toBeNull();
      expect(sessionStorage.getItem('gym_registration_auth_error')).toBeNull();
    });
  });

  describe('Auth Flow State Management', () => {
    it('should correctly determine when redirect is needed after auth', () => {
      // No return URL or preserved data
      expect(AuthFlowHandler.shouldRedirectAfterAuth()).toBe(false);

      // Only return URL, no preserved data
      sessionStorage.setItem('gym_registration_return_url', '/test');
      expect(AuthFlowHandler.shouldRedirectAfterAuth()).toBe(false);

      // Both return URL and preserved data
      FormStateManager.saveFormData(testFormData);
      expect(AuthFlowHandler.shouldRedirectAfterAuth()).toBe(true);
    });

    it('should provide complete auth flow state', () => {
      // Set up state
      sessionStorage.setItem('gym_registration_return_url', '/test-return');
      FormStateManager.saveFormData(testFormData);
      
      const authError = {
        type: 'NETWORK_ERROR' as const,
        message: 'Network failed',
        retryable: true,
        timestamp: Date.now(),
      };
      sessionStorage.setItem('gym_registration_auth_error', JSON.stringify(authError));

      const state = AuthFlowHandler.getAuthFlowState();

      expect(state.hasPreservedData).toBe(true);
      expect(state.returnUrl).toBe('/test-return');
      expect(state.error).toEqual(authError);
    });

    it('should handle corrupted session storage data gracefully', () => {
      // Set invalid JSON in session storage
      sessionStorage.setItem('gym_registration_form_data', 'invalid-json');
      sessionStorage.setItem('gym_registration_auth_error', 'invalid-json');

      // Should not throw errors
      expect(() => {
        const data = FormStateManager.getFormData();
        expect(data).toBeNull();
      }).not.toThrow();

      expect(() => {
        const state = AuthFlowHandler.getAuthFlowState();
        expect(state.error).toBeNull();
      }).not.toThrow();
    });
  });

  describe('Custom Return URLs', () => {
    it('should handle custom return URLs in auth redirect', async () => {
      let redirectUrl = '';
      Object.defineProperty(window.location, 'href', {
        set: (url: string) => { redirectUrl = url; },
        get: () => redirectUrl,
      });

      const customReturnUrl = '/custom-registration-page';
      
      await AuthFlowHandler.preserveAndRedirectToAuth(testFormData, {
        returnUrl: customReturnUrl,
      });

      expect(redirectUrl).toBe(`/sign-in?redirect_url=${encodeURIComponent(customReturnUrl)}`);
      expect(sessionStorage.getItem('gym_registration_return_url')).toBe(customReturnUrl);
    });

    it('should use current pathname as default return URL', async () => {
      window.location.pathname = '/gym/register-quick';
      
      let redirectUrl = '';
      Object.defineProperty(window.location, 'href', {
        set: (url: string) => { redirectUrl = url; },
        get: () => redirectUrl,
      });

      await AuthFlowHandler.preserveAndRedirectToAuth(testFormData);

      expect(sessionStorage.getItem('gym_registration_return_url')).toBe('/gym/register-quick');
    });
  });
});