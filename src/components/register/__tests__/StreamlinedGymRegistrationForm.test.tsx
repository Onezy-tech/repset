import { FormStateManager } from '@/lib/form-state-manager';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StreamlinedGymRegistrationForm } from '../StreamlinedGymRegistrationForm';

// Mock the dependencies
vi.mock('@/trpc', () => ({
  api: {
    gym: {
      create: {
        createMinimal: {
          useMutation: vi.fn(() => ({
            mutateAsync: vi.fn(),
            isPending: false,
          })),
        },
      },
    },
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
  })),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

vi.mock('@/lib/request-deduplication', () => ({
  useRequestDeduplication: () => ({
    deduplicate: vi.fn(),
    fetch: vi.fn(),
    mutation: vi.fn((key, fn) => fn()),
    clear: vi.fn(),
    getStats: vi.fn(),
  }),
}));

vi.mock('@/lib/bundle-optimization', () => ({
  registrationPerformanceMonitor: {
    start: vi.fn(),
    end: vi.fn(() => 100),
    getMetric: vi.fn(),
    getAllMetrics: vi.fn(),
    report: vi.fn(),
    clear: vi.fn(),
  },
  initializePerformanceOptimizations: vi.fn(),
}));

vi.mock('../FormSubmissionProgress', () => ({
  default: () => null,
}));

vi.mock('@/components/ui/NetworkStatus', () => ({
  default: () => null,
}));

vi.mock('../LazyMapPicker', () => ({
  default: function MockLazyMapPicker({ onLocationSelect }: any) {
    return (
      <div data-testid="map-picker">
        <button
          onClick={() => onLocationSelect(19.076, 72.8777)}
          data-testid="set-location"
        >
          Set Location
        </button>
      </div>
    );
  },
}));

vi.mock('../RegisterGymLayout', () => ({
  default: function MockRegisterGymLayout({ children }: any) {
    return <div data-testid="register-layout">{children}</div>;
  },
}));

// Mock FormStateManager
vi.mock('@/lib/form-state-manager', () => ({
  FormStateManager: {
    getFormData: vi.fn(() => null),
    saveFormData: vi.fn(),
    clearFormData: vi.fn(),
    preserveForAuth: vi.fn(),
  },
  createEmptyMinimalGymData: vi.fn(() => ({
    name: '',
    address: {
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
    },
    phone: '',
    email: '',
    coordinates: {
      latitude: 0,
      longitude: 0,
    },
  })),
  validateMinimalGymData: vi.fn(() => ({})),
  convertToApiFormat: vi.fn((data) => data),
  sanitizeFormData: vi.fn((data) => data),
}));

describe('StreamlinedGymRegistrationForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the form with all required fields', () => {
    render(<StreamlinedGymRegistrationForm />);
    
    // Check for main heading
    expect(screen.getByText('Register Your Gym')).toBeInTheDocument();
    
    // Check for form fields
    expect(screen.getByLabelText(/gym name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/street address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/city/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/state/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/postal code/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/country/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    
    // Check for map picker
    expect(screen.getByTestId('map-picker')).toBeInTheDocument();
    
    // Check for submit button
    expect(screen.getByRole('button', { name: /register gym/i })).toBeInTheDocument();
  });

  it('allows user to fill out the form', async () => {
    render(<StreamlinedGymRegistrationForm />);
    
    // Fill out form fields
    fireEvent.change(screen.getByLabelText(/gym name/i), {
      target: { value: 'Test Gym' },
    });
    
    fireEvent.change(screen.getByLabelText(/street address/i), {
      target: { value: '123 Test Street' },
    });
    
    fireEvent.change(screen.getByLabelText(/city/i), {
      target: { value: 'Test City' },
    });
    
    fireEvent.change(screen.getByLabelText(/state/i), {
      target: { value: 'Test State' },
    });
    
    fireEvent.change(screen.getByLabelText(/postal code/i), {
      target: { value: '12345' },
    });
    
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: '+91 98765 43210' },
    });
    
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'test@example.com' },
    });
    
    // Set location using map picker
    fireEvent.click(screen.getByTestId('set-location'));
    
    // Verify form values are updated
    expect(screen.getByDisplayValue('Test Gym')).toBeInTheDocument();
    expect(screen.getByDisplayValue('123 Test Street')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test City')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test State')).toBeInTheDocument();
    expect(screen.getByDisplayValue('12345')).toBeInTheDocument();
    expect(screen.getByDisplayValue('+91 98765 43210')).toBeInTheDocument();
    expect(screen.getByDisplayValue('test@example.com')).toBeInTheDocument();
  });

  it('shows validation errors for empty required fields', async () => {
    const mockValidateMinimalGymData = require('@/lib/form-state-manager').validateMinimalGymData;
    mockValidateMinimalGymData.mockReturnValue({
      name: 'Gym name is required',
      street: 'Street address is required',
      city: 'City is required',
      state: 'State/Province is required',
      postalCode: 'Postal code is required',
      phone: 'Phone number is required',
      email: 'Email address is required',
      coordinates: 'Please select your location on the map',
    });

    render(<StreamlinedGymRegistrationForm />);
    
    // Try to submit empty form
    fireEvent.click(screen.getByRole('button', { name: /register gym/i }));
    
    // Wait for validation errors to appear
    await waitFor(() => {
      expect(screen.getByText('Gym name is required')).toBeInTheDocument();
      expect(screen.getByText('Street address is required')).toBeInTheDocument();
      expect(screen.getByText('City is required')).toBeInTheDocument();
      expect(screen.getByText('State/Province is required')).toBeInTheDocument();
      expect(screen.getByText('Postal code is required')).toBeInTheDocument();
      expect(screen.getByText('Phone number is required')).toBeInTheDocument();
      expect(screen.getByText('Email address is required')).toBeInTheDocument();
      expect(screen.getByText('Please select your location on the map')).toBeInTheDocument();
    });
  });

  it('loads preserved form data on mount', () => {
    const mockFormData = {
      name: 'Preserved Gym',
      address: {
        street: '456 Preserved St',
        city: 'Preserved City',
        state: 'Preserved State',
        postalCode: '67890',
        country: 'India',
      },
      phone: '+91 87654 32109',
      email: 'preserved@example.com',
      coordinates: {
        latitude: 19.076,
        longitude: 72.8777,
      },
    };

    const mockGetFormData = FormStateManager.getFormData as any;
    mockGetFormData.mockReturnValue(mockFormData);

    render(<StreamlinedGymRegistrationForm />);
    
    // Verify preserved data is loaded
    expect(screen.getByDisplayValue('Preserved Gym')).toBeInTheDocument();
    expect(screen.getByDisplayValue('456 Preserved St')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Preserved City')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Preserved State')).toBeInTheDocument();
    expect(screen.getByDisplayValue('67890')).toBeInTheDocument();
    expect(screen.getByDisplayValue('+91 87654 32109')).toBeInTheDocument();
    expect(screen.getByDisplayValue('preserved@example.com')).toBeInTheDocument();
  });

  it('auto-saves form data as user types', async () => {
    const mockSaveFormData = FormStateManager.saveFormData as any;
    
    render(<StreamlinedGymRegistrationForm />);
    
    // Type in gym name
    fireEvent.change(screen.getByLabelText(/gym name/i), {
      target: { value: 'Auto Save Gym' },
    });
    
    // Wait for debounced auto-save
    await waitFor(() => {
      expect(mockSaveFormData).toHaveBeenCalled();
    }, { timeout: 2000 });
  });

  it('handles location selection from map picker', () => {
    render(<StreamlinedGymRegistrationForm />);
    
    // Click set location button in map picker
    fireEvent.click(screen.getByTestId('set-location'));
    
    // Verify location status indicator changes
    expect(screen.getByText('Set')).toBeInTheDocument();
  });

  it('formats phone number as user types', () => {
    render(<StreamlinedGymRegistrationForm />);
    
    const phoneInput = screen.getByLabelText(/phone number/i);
    
    // Type phone number
    fireEvent.change(phoneInput, {
      target: { value: '9876543210' },
    });
    
    // Verify formatting
    expect(phoneInput).toHaveValue('98765 43210');
  });
});