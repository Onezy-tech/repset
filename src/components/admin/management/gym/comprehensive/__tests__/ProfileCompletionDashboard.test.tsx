/**
 * Tests for ProfileCompletionDashboard Component
 */

import { render, screen } from '@testing-library/react';
import { beforeEach } from 'node:test';
import { vi } from 'vitest';
import ProfileCompletionDashboard from '../ProfileCompletionDashboard';

// Mock the tRPC API
vi.mock('@/trpc', () => ({
  api: {
    gym: {
      byId: {
        getGymById: {
          useQuery: vi.fn(() => ({
            data: {
              data: {
                name: 'Test Gym',
                description: 'A test gym description',
                address: '123 Test St',
                phone: '+1234567890',
                email: 'test@gym.com',
                workingHours: [
                  { day: 'Monday', openTime: '06:00', closeTime: '22:00', isOpen: true }
                ],
                amenities: ['Cardio', 'Weights'],
                logoUrl: null,
                coverImageUrl: null,
                images: [],
              }
            },
            isLoading: false,
            refetch: vi.fn(),
          })),
        },
      },
    },
  },
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

// Mock sonner
vi.mock('sonner', () => ({
  toast: {
    info: vi.fn(),
  },
}));

describe('ProfileCompletionDashboard', () => {
  const mockProps = {
    gymId: 'test-gym-id',
    onSectionNavigate: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the profile completion dashboard', () => {
    render(<ProfileCompletionDashboard {...mockProps} />);
    
    expect(screen.getByText('Profile Completion')).toBeInTheDocument();
    expect(screen.getByText('Complete your gym profile to attract more members')).toBeInTheDocument();
  });

  it('displays completion sections', () => {
    render(<ProfileCompletionDashboard {...mockProps} />);
    
    expect(screen.getByText('Basic Information')).toBeInTheDocument();
    expect(screen.getByText('Working Hours')).toBeInTheDocument();
    expect(screen.getByText('Amenities & Equipment')).toBeInTheDocument();
    expect(screen.getByText('Branding & Images')).toBeInTheDocument();
  });

  it('shows overall progress', () => {
    render(<ProfileCompletionDashboard {...mockProps} />);
    
    expect(screen.getByText('Overall Progress')).toBeInTheDocument();
    // Should show some completion percentage
    expect(screen.getByText(/\d+%/)).toBeInTheDocument();
  });

  it('displays next recommended action when not complete', () => {
    render(<ProfileCompletionDashboard {...mockProps} />);
    
    expect(screen.getByText('Recommended Next Step')).toBeInTheDocument();
  });

  it('calls onSectionNavigate when section is clicked', () => {
    render(<ProfileCompletionDashboard {...mockProps} />);
    
    const basicInfoSection = screen.getByText('Basic Information').closest('div');
    if (basicInfoSection) {
      basicInfoSection.click();
      expect(mockProps.onSectionNavigate).toHaveBeenCalledWith('info');
    }
  });
});