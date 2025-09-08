/**
 * End-to-End Tests for Complete User Journey
 * Tests the entire user flow from registration to profile completion
 */

import { AuthFlowRedirectHandler } from '@/components/auth/AuthFlowRedirectHandler';
import { StreamlinedGymRegistrationForm } from '@/components/register/StreamlinedGymRegistrationForm';
import { AuthFlowHandler } from '@/lib/auth-flow-handler';
import { FormStateManager, MinimalGymData } from '@/lib/form-state-manager';
import { calculateOverallCompletion } from '@/lib/gym-completion-utils';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock all external dependencies
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('@/trpc', () => ({
  api: {
    gym: {
      create: {
        createMinimal: {
          useMutation: vi.fn(),
        },
      },
      byId: {
        useQuery: vi.fn(),
      },
      update: {
        useMutation: vi.fn(),
      },
    },
    memberProfile: {
      checkProfileCompletion: {
        useQuery: vi.fn(),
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
    end: vi.fn(() => 1500), // Mock 1.5 second duration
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

// Mock components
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

// Mock Profile Completion Dashboard
const MockProfileCompletionDashboard = ({ gymId }: { gymId: string }) => {
  const mockGymData = {
    name: 'Test Fitness Center',
    address: '123 Main Street, New York, NY, 10001, United States',
    phone: '+1 555-123-4567',
    email: 'info@testfitness.com',
    description: 'A modern fitness center with state-of-the-art equipment.',
    workingHours: [
      { day: 'Monday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Tuesday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Wednesday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Thursday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Friday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    ],
    amenities: ['Cardio Equipment', 'Weight Training', 'Personal Training'],
  };

  const completion = calculateOverallCompletion(mockGymData);

  return (
    <div data-testid="profile-completion-dashboard">
      <h2>Complete Your Gym Profile</h2>
      <div data-testid="completion-progress">
        <span>Profile Completion: {completion.overallPercentage}%</span>
        <div data-testid="progress-bar" style={{ width: `${completion.overallPercentage}%` }} />
      </div>
      
      <div data-testid="completion-sections">
        {completion.sections.map((section) => (
          <div key={section.name} data-testid={`section-${section.name.toLowerCase().replace(' ', '-')}`}>
            <h3>{section.name}</h3>
            <span data-testid={`${section.name.toLowerCase().replace(' ', '-')}-status`}>
              {section.isCompleted ? '✓ Complete' : '○ Incomplete'}
            </span>
            <span data-testid={`${section.name.toLowerCase().replace(' ', '-')}-percentage`}>
              {section.completionPercentage}%
            </span>
            {!section.isCompleted && (
              <button data-testid={`complete-${section.name.toLowerCase().replace(' ', '-')}`}>
                Complete {section.name}
              </button>
            )}
          </div>
        ))}
      </div>

      {completion.recommendations.length > 0 && (
        <div data-testid="recommendations">
          <h3>Recommendations</h3>
          {completion.recommendations.map((rec, index) => (
            <div key={index} data-testid={`recommendation-${index}`}>
              {rec}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Test data
const completeUserJourneyData: MinimalGymData = {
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

describe('Complete User Journey E2E Tests', () => {
  const mockPush = vi.fn();
  const mockMutateAsync = vi.fn();
  const mockMutation = vi.fn();
  const mockUpdateMutation = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    
    // Mock router
    const { useRouter } = require('next/navigation');
    vi.mocked(useRouter).mockReturnValue({
      push: mockPush,
    } as any);

    // Mock tRPC mutations
    const { api } = require('@/trpc');
    api.gym.create.createMinimal.useMutation.mockReturnValue({
      mutateAsync: mockMutateAsync,
      isLoading: false,
      error: null,
    });

    api.gym.update.useMutation.mockReturnValue({
      mutateAsync: mockUpdateMutation,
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
  });

  describe('Complete Happy Path Journey', () => {
    it('should complete the entire user journey from registration to profile completion', async () => {
      const user = userEvent.setup();
      const { toast } = require('sonner');

      // Step 1: User starts registration
      mockMutateAsync.mockResolvedValue({ 
        id: 'gym-123', 
        name: 'Test Fitness Center',
        slug: 'test-fitness-center'
      });
      mockMutation.mockImplementation((key, fn) => fn());

      const { rerender } = render(<StreamlinedGymRegistrationForm />);

      // Fill out the registration form
      await user.type(screen.getByLabelText(/gym name/i), completeUserJourneyData.name);
      await user.type(screen.getByLabelText(/street address/i), completeUserJourneyData.address.street);
      await user.type(screen.getByLabelText(/city/i), completeUserJourneyData.address.city);
      await user.type(screen.getByLabelText(/state/i), completeUserJourneyData.address.state);
      await user.type(screen.getByLabelText(/postal code/i), completeUserJourneyData.address.postalCode);
      await user.type(screen.getByLabelText(/phone number/i), completeUserJourneyData.phone);
      await user.type(screen.getByLabelText(/email address/i), completeUserJourneyData.email);

      // Select location
      await user.click(screen.getByTestId('select-location'));

      // Submit registration
      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      // Verify registration API call
      await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalledWith(
          expect.objectContaining({
            name: completeUserJourneyData.name,
            email: completeUserJourneyData.email,
            phone: completeUserJourneyData.phone,
            latitude: completeUserJourneyData.coordinates.latitude,
            longitude: completeUserJourneyData.coordinates.longitude,
          })
        );
      });

      // Verify success message and redirect
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          expect.stringContaining('Gym registered successfully')
        );
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/gym-123/admin/dashboard');
      }, { timeout: 3000 });

      // Step 2: User lands on profile completion dashboard
      rerender(<MockProfileCompletionDashboard gymId="gym-123" />);

      expect(screen.getByTestId('profile-completion-dashboard')).toBeInTheDocument();
      expect(screen.getByText('Complete Your Gym Profile')).toBeInTheDocument();

      // Verify completion status shows partial completion
      const completionProgress = screen.getByTestId('completion-progress');
      expect(completionProgress).toHaveTextContent(/Profile Completion: \d+%/);

      // Verify sections are displayed
      expect(screen.getByTestId('section-basic-information')).toBeInTheDocument();
      expect(screen.getByTestId('section-working-hours')).toBeInTheDocument();
      expect(screen.getByTestId('section-amenities')).toBeInTheDocument();
      expect(screen.getByTestId('section-branding')).toBeInTheDocument();

      // Step 3: User completes additional sections
      const completeBasicInfoButton = screen.getByTestId('complete-basic-information');
      await user.click(completeBasicInfoButton);

      // Mock completion of basic information
      mockUpdateMutation.mockResolvedValue({
        id: 'gym-123',
        description: 'Updated description',
        website: 'https://testfitness.com',
      });

      // Verify recommendations are shown
      const recommendations = screen.getByTestId('recommendations');
      expect(recommendations).toBeInTheDocument();
    });
  });

  describe('Authentication Flow During Registration', () => {
    it('should handle authentication interruption and restoration', async () => {
      const user = userEvent.setup();
      const { toast } = require('sonner');

      // Step 1: User fills form but needs to authenticate
      render(<StreamlinedGymRegistrationForm />);

      await user.type(screen.getByLabelText(/gym name/i), completeUserJourneyData.name);
      await user.type(screen.getByLabelText(/email address/i), completeUserJourneyData.email);
      await user.click(screen.getByTestId('select-location'));

      // Mock authentication required error
      const authError = {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      };
      mockMutateAsync.mockRejectedValue(authError);
      mockMutation.mockImplementation((key, fn) => fn());

      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      // Verify form data is preserved
      const preserveForAuthSpy = vi.spyOn(FormStateManager, 'preserveForAuth');
      
      // Step 2: Simulate auth flow redirect
      await AuthFlowHandler.preserveAndRedirectToAuth(completeUserJourneyData);
      expect(preserveForAuthSpy).toHaveBeenCalled();

      // Step 3: User completes authentication and returns
      const { rerender } = render(<StreamlinedGymRegistrationForm />);
      
      // Mock restored data from auth flow
      const { useGymRegistrationAuthFlow } = require('@/hooks/useAuthFlowRestoration');
      useGymRegistrationAuthFlow.mockReturnValue({
        restoredData: completeUserJourneyData,
        authFlowState: { error: null },
        retryAuth: vi.fn(),
      });

      rerender(<StreamlinedGymRegistrationForm />);

      // Verify form is restored with preserved data
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith(
          expect.stringContaining('form data has been restored')
        );
      });

      expect(screen.getByDisplayValue(completeUserJourneyData.name)).toBeInTheDocument();
      expect(screen.getByDisplayValue(completeUserJourneyData.email)).toBeInTheDocument();

      // Step 4: User can now complete registration successfully
      mockMutateAsync.mockResolvedValue({ 
        id: 'gym-123', 
        name: completeUserJourneyData.name 
      });

      await user.click(screen.getByRole('button', { name: /register gym/i }));

      await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalled();
      });
    });

    it('should handle auth flow redirect component', async () => {
      const { toast } = require('sonner');
      
      // Mock auth flow state
      vi.spyOn(AuthFlowHandler, 'shouldRedirectAfterAuth').mockReturnValue(true);
      vi.spyOn(AuthFlowHandler, 'getPostAuthRedirectUrl').mockReturnValue('/gym/register-quick');

      render(
        <AuthFlowRedirectHandler
          successMessage="Authentication successful!"
          fallbackUrl="/dashboard"
        />
      );

      // Should show loading state
      expect(screen.getByText('Authentication Successful')).toBeInTheDocument();
      expect(screen.getByText('Redirecting you back to your registration...')).toBeInTheDocument();

      // Should show success message and redirect
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith('Authentication successful!');
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/gym/register-quick');
      }, { timeout: 2000 });
    });
  });

  describe('Error Recovery Scenarios', () => {
    it('should handle network errors with retry capability', async () => {
      const user = userEvent.setup();
      const { RegistrationErrorHandler } = require('@/lib/errors/registration-error-handler');

      render(<StreamlinedGymRegistrationForm />);

      // Fill form
      await user.type(screen.getByLabelText(/gym name/i), completeUserJourneyData.name);
      await user.type(screen.getByLabelText(/email address/i), completeUserJourneyData.email);
      await user.click(screen.getByTestId('select-location'));

      // Mock network error
      const networkError = new Error('Network request failed');
      mockMutateAsync.mockRejectedValue(networkError);
      mockMutation.mockImplementation((key, fn) => fn());

      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      // Verify error handling is called
      await waitFor(() => {
        expect(RegistrationErrorHandler.handleSubmissionError).toHaveBeenCalledWith(
          networkError,
          expect.any(Object),
          expect.any(Function)
        );
      });

      // Verify form data is preserved for retry
      expect(FormStateManager.getFormData()).toBeTruthy();
    });

    it('should handle validation errors gracefully', async () => {
      const user = userEvent.setup();

      render(<StreamlinedGymRegistrationForm />);

      // Submit form with missing required fields
      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/gym name is required/i)).toBeInTheDocument();
        expect(screen.getByText(/email address is required/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(mockMutateAsync).not.toHaveBeenCalled();
    });
  });

  describe('Performance and User Experience', () => {
    it('should complete registration within performance targets', async () => {
      const user = userEvent.setup();
      const { registrationPerformanceMonitor } = require('@/lib/bundle-optimization');

      mockMutateAsync.mockResolvedValue({ 
        id: 'gym-123', 
        name: completeUserJourneyData.name 
      });
      mockMutation.mockImplementation((key, fn) => fn());

      render(<StreamlinedGymRegistrationForm />);

      // Fill and submit form
      await user.type(screen.getByLabelText(/gym name/i), completeUserJourneyData.name);
      await user.type(screen.getByLabelText(/email address/i), completeUserJourneyData.email);
      await user.click(screen.getByTestId('select-location'));

      const startTime = Date.now();
      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalled();
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Verify performance monitoring
      expect(registrationPerformanceMonitor.start).toHaveBeenCalledWith('gym-creation');
      expect(registrationPerformanceMonitor.end).toHaveBeenCalledWith('gym-creation');

      // Should complete within 3 seconds (requirement)
      expect(duration).toBeLessThan(3000);
    });

    it('should provide progress feedback during submission', async () => {
      const user = userEvent.setup();

      // Mock slow API response
      mockMutateAsync.mockImplementation(() => 
        new Promise(resolve => 
          setTimeout(() => resolve({ id: 'gym-123', name: 'Test Gym' }), 1000)
        )
      );
      mockMutation.mockImplementation((key, fn) => fn());

      render(<StreamlinedGymRegistrationForm />);

      await user.type(screen.getByLabelText(/gym name/i), completeUserJourneyData.name);
      await user.type(screen.getByLabelText(/email address/i), completeUserJourneyData.email);
      await user.click(screen.getByTestId('select-location'));

      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      // Should show progress indicators
      // Note: This would depend on the actual FormSubmissionProgress component implementation
      // For now, we verify the button state changes
      expect(submitButton).toBeDisabled();
    });
  });

  describe('Data Persistence and Recovery', () => {
    it('should auto-save form data during input', async () => {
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

    it('should clear form data after successful submission', async () => {
      const user = userEvent.setup();
      const clearFormDataSpy = vi.spyOn(FormStateManager, 'clearFormData');

      mockMutateAsync.mockResolvedValue({ 
        id: 'gym-123', 
        name: completeUserJourneyData.name 
      });
      mockMutation.mockImplementation((key, fn) => fn());

      render(<StreamlinedGymRegistrationForm />);

      await user.type(screen.getByLabelText(/gym name/i), completeUserJourneyData.name);
      await user.type(screen.getByLabelText(/email address/i), completeUserJourneyData.email);
      await user.click(screen.getByTestId('select-location'));

      const submitButton = screen.getByRole('button', { name: /register gym/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(clearFormDataSpy).toHaveBeenCalled();
      });
    });
  });
});