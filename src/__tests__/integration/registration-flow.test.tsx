/**
 * Integration Tests for Complete Registration Flow
 * Tests the entire streamlined gym registration process including authentication preservation
 */

import { StreamlinedGymRegistrationForm } from '@/components/register/StreamlinedGymRegistrationForm';
import { FormStateManager, MinimalGymData } from '@/lib/form-state-manager';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock dependencies
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
}));

import { useRouter } from 'next/navigation';

vi.mock('@/trpc/provider', () => ({
  api: {
    gym: {
      create: {
        createMinimal: {
          useMutation: vi.fn(),
        },
      },
    },
  },
}));

vi.mock('@/hooks/useAuthFlowRestoration', () => ({
  useGymRegistrationAuthFlow: vi.fn(),
}));

vi.mock('@/lib/request-deduplication', () => ({
  useRequestDeduplication: vi.fn(),
}));

vi.mock('@/lib/bundle-optimization', () => ({
  registrationPerformanceMonitor: {
    start: vi.fn(),
    end: vi.fn(),
    report: vi.fn(),
  },
}));

vi.mock('@/lib/errors/registration-error-handler', () => ({
  RegistrationErrorHandler: {
    handleSubmissionError: vi.fn(),
    clearStoredErrors: vi.fn(),
  },
  withErrorHandling: (fn: any) => fn,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

// Mock Google Maps components
vi.mock('@/components/register/LazyMapPicker', () => ({
  default: ({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) => (
    <div data-testid="map-picker">
      <button
        onClick={() => onLocationSelect(40.7128, -74.0060)}
        data-testid="select-location"
      >
        Select Location
      </button>
    </div>
  ),
}));

vi.mock('@/components/register/RegisterGymLayout', () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="register-layout">{children}</div>
  ),
}));

vi.mock('@/components/ui/NetworkStatus', () => ({
  default: () => <div data-testid="network-status">Online</div>,
}));

// Test data
const validGymData: MinimalGymData = {
  name: 'Test Fitness Center',
  address: {
    street: '123 Main Street',
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'United States',
  },
  phone: '+1 555-123-4567',
  email: 'info@testfitness.com',
  coordinates: {
    latitude: 40.7128,
    longitude: -74.0060,
  },
};

describe('StreamlinedGymRegistrationForm Integration Tests', () => {
  const mockPush = vi.fn();
  const mockMutateAsync = vi.fn();
  const mockMutation = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock router
    vi.mocked(useRouter).mockReturnValue({
      push: mockPush,
    } as any);

    // Mock tRPC mutation
    const { api } = require('@/trpc/provider');
    api.gym.create.createMinimal.useMutation.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isLoading: false,
      error: null,
    });

    // Mock auth flow hook
    const { useGymRegistrationAuthFlow } = require('@/hooks/useAuthFlowRestoration');
    useGymRegistrationAuthFlow.mockReturnValue({
      restoredData: null,
      authFlowState: { error: null },
      retryAuth: vi.fn(),
    });

    // Mock request deduplication
    const { useRequestDeduplication } = require('@/lib/request-deduplication');
    useRequestDeduplication.mockReturnValue({
      mutation: mockMutation,
    });

    // Clear session storage
    sessionStorage.clear();
  });

  describe('Complete Registration Flow', () => {
    it('should render the registration form with all required fields', () => {
      render(<StreamlinedGymRegistrationForm />);

      expect(screen.getByLabelText(/gym name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/street address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/city/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/state/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/postal code/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
      expect(screen.getByTestId('map-picker')).toBeInTheDocument();
    });

    it('should successfully submit valid form data', async () => {
      const user = userEvent.setup();
      mockMutateAsync.mockResolvedValue({ id: 'gym-123', name: 'Test Fitness Center' });
      mockMutation.mockImplementation((key, fn) => fn());

      render(<StreamlinedGymRegistrationForm />);

      // Fill out the form
      await user.type(screen.getByLabelText(/gym name/i), validGymData.name);
      await user.type(screen.getByLabelText(/street address/i), validGymData.address.street);
      await user.type(screen.getByLabelText(/city/i), validGymData.address.city);
      await user.type(screen.getByLabelText(/state/i), validGymData.address.state);
      await user.type(screen.getByLabelText(/postal code/i), validGymData.address.postalCode);
      await user.type(screen.getByLabelText(/phone number/i), validGymData.phone);
      await user.type(screen.getByLabelText(/email address/i), validGymData.email);

      // Select location on map
      await user.click(screen.getByTestId('select-location'));

      // Submit form
      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalledWith(
          expect.objectContaining({
            name: validGymData.name,
            address: expect.stringContaining(validGymData.address.street),
            phone: validGymData.phone,
            email: validGymData.email,
            latitude: validGymData.coordinates.latitude,
            longitude: validGymData.coordinates.longitude,
          })
        );
      });

      // Should redirect to gym dashboard
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/gym-123/admin/dashboard');
      }, { timeout: 3000 });
    });

    it('should show validation errors for missing required fields', async () => {
      const user = userEvent.setup();
      render(<StreamlinedGymRegistrationForm />);

      // Try to submit empty form
      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/gym name is required/i)).toBeInTheDocument();
        expect(screen.getByText(/street address is required/i)).toBeInTheDocument();
        expect(screen.getByText(/city is required/i)).toBeInTheDocument();
        expect(screen.getByText(/phone number is required/i)).toBeInTheDocument();
        expect(screen.getByText(/email address is required/i)).toBeInTheDocument();
      });

      expect(mockMutateAsync).not.toHaveBeenCalled();
    });

    it('should auto-save form data to session storage', async () => {
      const user = userEvent.setup();
      const saveFormDataSpy = vi.spyOn(FormStateManager, 'saveFormData');

      render(<StreamlinedGymRegistrationForm />);

      await user.type(screen.getByLabelText(/gym name/i), 'Test Gym');

      // Wait for debounced auto-save
      await waitFor(() => {
        expect(saveFormDataSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Test Gym',
          })
        );
      }, { timeout: 2000 });
    });

    it('should restore form data from session storage on mount', () => {
      const getFormDataSpy = vi.spyOn(FormStateManager, 'getFormData');
      getFormDataSpy.mockReturnValue(validGymData);

      render(<StreamlinedGymRegistrationForm />);

      expect(screen.getByDisplayValue(validGymData.name)).toBeInTheDocument();
      expect(screen.getByDisplayValue(validGymData.address.street)).toBeInTheDocument();
      expect(screen.getByDisplayValue(validGymData.email)).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      const user = userEvent.setup();
      const networkError = new Error('Network request failed');
      mockMutateAsync.mockRejectedValue(networkError);
      mockMutation.mockImplementation((key, fn) => fn());

      const { RegistrationErrorHandler } = require('@/lib/errors/registration-error-handler');

      render(<StreamlinedGymRegistrationForm />);

      // Fill and submit form
      await user.type(screen.getByLabelText(/gym name/i), validGymData.name);
      await user.type(screen.getByLabelText(/email address/i), validGymData.email);
      await user.click(screen.getByTestId('select-location'));

      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(RegistrationErrorHandler.handleSubmissionError).toHaveBeenCalledWith(
          networkError,
          expect.any(Object),
          expect.any(Function)
        );
      });
    });

    it('should handle validation errors from server', async () => {
      const user = userEvent.setup();
      const validationError = {
        code: 'BAD_REQUEST',
        message: 'Invalid email format',
      };
      mockMutateAsync.mockRejectedValue(validationError);
      mockMutation.mockImplementation((key, fn) => fn());

      render(<StreamlinedGymRegistrationForm />);

      // Fill form with invalid email
      await user.type(screen.getByLabelText(/gym name/i), 'Test Gym');
      await user.type(screen.getByLabelText(/email address/i), 'invalid-email');
      await user.click(screen.getByTestId('select-location'));

      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalled();
      });
    });
  });

  describe('Location Features', () => {
    it('should handle current location detection', async () => {
      const user = userEvent.setup();

      // Mock geolocation
      const mockGeolocation = {
        getCurrentPosition: vi.fn((success) => {
          success({
            coords: {
              latitude: 40.7128,
              longitude: -74.0060,
            },
          });
        }),
      };

      Object.defineProperty(navigator, 'geolocation', {
        value: mockGeolocation,
        writable: true,
      });

      // Mock fetch for reverse geocoding
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          results: [{
            address_components: [
              { types: ['street_number'], long_name: '123' },
              { types: ['route'], long_name: 'Main St' },
              { types: ['locality'], long_name: 'New York' },
              { types: ['administrative_area_level_1'], long_name: 'NY' },
              { types: ['postal_code'], long_name: '10001' },
              { types: ['country'], long_name: 'United States' },
            ],
          }],
        }),
      });

      render(<StreamlinedGymRegistrationForm />);

      const locationButton = screen.getByText(/use current location/i);
      await user.click(locationButton);

      await waitFor(() => {
        expect(mockGeolocation.getCurrentPosition).toHaveBeenCalled();
      });

      // Should fill address fields automatically
      await waitFor(() => {
        expect(screen.getByDisplayValue('123 Main St')).toBeInTheDocument();
        expect(screen.getByDisplayValue('New York')).toBeInTheDocument();
        expect(screen.getByDisplayValue('NY')).toBeInTheDocument();
      });
    });

    it('should handle geolocation errors gracefully', async () => {
      const user = userEvent.setup();
      const { toast } = require('sonner');

      // Mock geolocation error
      const mockGeolocation = {
        getCurrentPosition: vi.fn((success, error) => {
          error({
            code: 1, // PERMISSION_DENIED
            message: 'User denied geolocation',
          });
        }),
      };

      Object.defineProperty(navigator, 'geolocation', {
        value: mockGeolocation,
        writable: true,
      });

      render(<StreamlinedGymRegistrationForm />);

      const locationButton = screen.getByText(/use current location/i);
      await user.click(locationButton);

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          expect.stringContaining('Location access denied')
        );
      });
    });
  });
});