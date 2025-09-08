/**
 * Tests for AuthFlowRedirectHandler component
 */

import { AuthFlowHandler } from '@/lib/auth-flow-handler';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import { afterEach } from 'node:test';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthFlowRedirectHandler, useAuthFlowRedirect } from '../AuthFlowRedirectHandler';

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

vi.mock('@/lib/auth-flow-handler', () => ({
  AuthFlowHandler: {
    shouldRedirectAfterAuth: vi.fn(),
    getPostAuthRedirectUrl: vi.fn(),
  },
}));

const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

describe('AuthFlowRedirectHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue(mockRouter);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should render loading state by default', () => {
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(false);

    render(<AuthFlowRedirectHandler />);

    expect(screen.getByText('Authentication Successful')).toBeInTheDocument();
    expect(screen.getByText('Redirecting you back to your registration...')).toBeInTheDocument();
  });

  it('should not render when showLoading is false', () => {
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(false);

    const { container } = render(<AuthFlowRedirectHandler showLoading={false} />);

    expect(container.firstChild).toBeNull();
  });

  it('should redirect to return URL when auth flow redirect is needed', async () => {
    const returnUrl = '/gym/register-quick';
    
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(true);
    vi.mocked(AuthFlowHandler.getPostAuthRedirectUrl).mockReturnValue(returnUrl);

    render(<AuthFlowRedirectHandler />);

    // Fast-forward timers to trigger the redirect
    act(() => {
      vi.advanceTimersByTime(1500);
    });

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Authentication successful! Redirecting...');
      expect(mockRouter.push).toHaveBeenCalledWith(returnUrl);
    });
  });

  it('should use custom success message', async () => {
    const customMessage = 'Welcome back!';
    const returnUrl = '/gym/register-quick';
    
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(true);
    vi.mocked(AuthFlowHandler.getPostAuthRedirectUrl).mockReturnValue(returnUrl);

    render(<AuthFlowRedirectHandler successMessage={customMessage} />);

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(customMessage);
    });
  });

  it('should call onRedirect callback when redirecting', async () => {
    const returnUrl = '/gym/register-quick';
    const onRedirect = vi.fn();
    
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(true);
    vi.mocked(AuthFlowHandler.getPostAuthRedirectUrl).mockReturnValue(returnUrl);

    render(<AuthFlowRedirectHandler onRedirect={onRedirect} />);

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    await waitFor(() => {
      expect(onRedirect).toHaveBeenCalledWith(returnUrl);
    });
  });

  it('should redirect to fallback URL when no auth redirect is needed', async () => {
    const fallbackUrl = '/dashboard';
    
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(false);

    render(<AuthFlowRedirectHandler fallbackUrl={fallbackUrl} />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith(fallbackUrl);
    });
  });

  it('should handle errors gracefully', async () => {
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockImplementation(() => {
      throw new Error('Auth handler error');
    });

    render(<AuthFlowRedirectHandler fallbackUrl="/dashboard" />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Authentication successful, but redirect failed. Please navigate manually.'
      );
      expect(mockRouter.push).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('should not redirect when no fallback URL and no auth redirect', async () => {
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(false);

    render(<AuthFlowRedirectHandler fallbackUrl={undefined} />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    await waitFor(() => {
      expect(mockRouter.push).not.toHaveBeenCalled();
    });
  });
});

describe('useAuthFlowRedirect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue(mockRouter);
  });

  it('should handle redirect when auth flow redirect is needed', async () => {
    const returnUrl = '/gym/register-quick';
    
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(true);
    vi.mocked(AuthFlowHandler.getPostAuthRedirectUrl).mockReturnValue(returnUrl);

    const { result } = renderHook(() => useAuthFlowRedirect());

    const redirectResult = await act(async () => {
      return result.current.handleRedirect('Success!');
    });

    expect(redirectResult).toBe(true);
    expect(toast.success).toHaveBeenCalledWith('Success!');
    expect(mockRouter.push).toHaveBeenCalledWith(returnUrl);
  });

  it('should use fallback URL when no auth redirect is needed', async () => {
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(false);

    const { result } = renderHook(() => useAuthFlowRedirect());

    const redirectResult = await act(async () => {
      return result.current.handleRedirect(undefined, '/fallback');
    });

    expect(redirectResult).toBe(true);
    expect(mockRouter.push).toHaveBeenCalledWith('/fallback');
  });

  it('should return false when no redirect is possible', async () => {
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(false);

    const { result } = renderHook(() => useAuthFlowRedirect());

    const redirectResult = await act(async () => {
      return result.current.handleRedirect();
    });

    expect(redirectResult).toBe(false);
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('should handle errors and return false', async () => {
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockImplementation(() => {
      throw new Error('Handler error');
    });

    const { result } = renderHook(() => useAuthFlowRedirect());

    const redirectResult = await act(async () => {
      return result.current.handleRedirect();
    });

    expect(redirectResult).toBe(false);
  });

  it('should check if redirect is needed', () => {
    vi.mocked(AuthFlowHandler.shouldRedirectAfterAuth).mockReturnValue(true);

    const { result } = renderHook(() => useAuthFlowRedirect());

    expect(result.current.checkShouldRedirect()).toBe(true);
  });

  it('should get redirect URL', () => {
    const returnUrl = '/gym/register-quick';
    vi.mocked(AuthFlowHandler.getPostAuthRedirectUrl).mockReturnValue(returnUrl);

    const { result } = renderHook(() => useAuthFlowRedirect());

    expect(result.current.getRedirectUrl()).toBe(returnUrl);
  });
});