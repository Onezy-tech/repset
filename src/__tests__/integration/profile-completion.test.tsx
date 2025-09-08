/**
 * Integration Tests for Profile Completion Functionality
 * Tests the gym profile completion dashboard and progress tracking
 */

import { useProfileCompletion } from '@/hooks/useProfileCompletion';
import {
    calculateAmenitiesCompletion,
    calculateBasicInfoCompletion,
    calculateBrandingCompletion,
    calculateOverallCompletion,
    calculateWorkingHoursCompletion,
    getNextRecommendedAction,
} from '@/lib/gym-completion-utils';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock dependencies
vi.mock('@/trpc/provider', () => ({
  api: {
    memberProfile: {
      checkProfileCompletion: {
        useQuery: vi.fn(),
      },
    },
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
  usePathname: vi.fn(),
}));

// Test gym data with different completion levels
const minimalGymData = {
  name: 'Test Gym',
  address: '123 Test St, Test City, Test State, 12345, India',
  phone: '+91 98765 43210',
  email: 'test@testgym.com',
};

const partiallyCompleteGymData = {
  ...minimalGymData,
  description: 'A great gym with modern equipment and friendly staff.',
  website: 'https://testgym.com',
  workingHours: [
    { day: 'Monday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Tuesday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Wednesday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Thursday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Friday', openTime: '06:00', closeTime: '22:00', isOpen: true },
  ],
  amenities: ['Cardio Equipment', 'Weight Training', 'Personal Training'],
};

const fullyCompleteGymData = {
  ...partiallyCompleteGymData,
  workingHours: [
    { day: 'Monday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Tuesday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Wednesday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Thursday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Friday', openTime: '06:00', closeTime: '22:00', isOpen: true },
    { day: 'Saturday', openTime: '08:00', closeTime: '20:00', isOpen: true },
    { day: 'Sunday', openTime: '08:00', closeTime: '18:00', isOpen: true },
  ],
  amenities: [
    'Cardio Equipment', 'Weight Training', 'Personal Training',
    'Group Classes', 'Locker Rooms', 'Parking', 'WiFi', 'Air Conditioning'
  ],
  logoUrl: 'https://example.com/logo.png',
  coverImageUrl: 'https://example.com/cover.jpg',
  images: [
    { url: 'https://example.com/gym1.jpg', caption: 'Main workout area' },
    { url: 'https://example.com/gym2.jpg', caption: 'Cardio section' },
    { url: 'https://example.com/gym3.jpg', caption: 'Weight training area' },
  ],
};

// Mock Profile Completion Dashboard Component
const MockProfileCompletionDashboard = ({ gymData }: { gymData: any }) => {
  const completion = calculateOverallCompletion(gymData);
  const nextAction = getNextRecommendedAction(gymData);

  return (
    <div data-testid="profile-completion-dashboard">
      <div data-testid="completion-percentage">{completion.overallPercentage}%</div>
      <div data-testid="completed-sections">{completion.completedSections}/{completion.totalSections}</div>
      <div data-testid="next-action">{nextAction.action}</div>
      <div data-testid="next-section">{nextAction.sectionName}</div>
      
      {completion.sections.map((section) => (
        <div key={section.name} data-testid={`section-${section.name.toLowerCase().replace(' ', '-')}`}>
          <span data-testid={`${section.name.toLowerCase().replace(' ', '-')}-completed`}>
            {section.isCompleted ? 'Complete' : 'Incomplete'}
          </span>
          <span data-testid={`${section.name.toLowerCase().replace(' ', '-')}-percentage`}>
            {section.completionPercentage}%
          </span>
        </div>
      ))}
    </div>
  );
};

describe('Profile Completion Integration Tests', () => {
  const mockPush = vi.fn();
  const mockUseQuery = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    
    const { useRouter, usePathname } = require('next/navigation');
    vi.mocked(useRouter).mockReturnValue({ push: mockPush } as any);
    vi.mocked(usePathname).mockReturnValue('/gym-123/admin/management');

    const { api } = require('@/trpc/provider');
    api.memberProfile.checkProfileCompletion.useQuery = mockUseQuery;
  });

  describe('Profile Completion Calculations', () => {
    it('should calculate basic info completion correctly', () => {
      const minimalCompletion = calculateBasicInfoCompletion(minimalGymData);
      expect(minimalCompletion.isCompleted).toBe(false);
      expect(minimalCompletion.completionPercentage).toBe(57); // 4/7 fields completed
      expect(minimalCompletion.missingFields).toContain('Description');

      const completeBasicInfo = {
        ...minimalGymData,
        description: 'A great gym with modern equipment and friendly staff members.',
        website: 'https://testgym.com',
        timezone: 'Asia/Kolkata',
      };
      
      const completeCompletion = calculateBasicInfoCompletion(completeBasicInfo);
      expect(completeCompletion.isCompleted).toBe(true);
      expect(completeCompletion.completionPercentage).toBe(100);
    });

    it('should calculate working hours completion correctly', () => {
      const noHoursCompletion = calculateWorkingHoursCompletion({});
      expect(noHoursCompletion.isCompleted).toBe(false);
      expect(noHoursCompletion.completionPercentage).toBe(0);

      const partialHoursCompletion = calculateWorkingHoursCompletion(partiallyCompleteGymData);
      expect(partialHoursCompletion.isCompleted).toBe(true); // 5 days >= minimum
      expect(partialHoursCompletion.completionPercentage).toBeGreaterThan(70);

      const fullHoursCompletion = calculateWorkingHoursCompletion(fullyCompleteGymData);
      expect(fullHoursCompletion.isCompleted).toBe(true);
      expect(fullHoursCompletion.completionPercentage).toBe(100);
    });

    it('should calculate amenities completion correctly', () => {
      const noAmenitiesCompletion = calculateAmenitiesCompletion({});
      expect(noAmenitiesCompletion.isCompleted).toBe(false);
      expect(noAmenitiesCompletion.completionPercentage).toBe(0);

      const minimalAmenitiesCompletion = calculateAmenitiesCompletion(partiallyCompleteGymData);
      expect(minimalAmenitiesCompletion.isCompleted).toBe(true); // 3 amenities >= minimum
      expect(minimalAmenitiesCompletion.completionPercentage).toBeGreaterThan(35);

      const fullAmenitiesCompletion = calculateAmenitiesCompletion(fullyCompleteGymData);
      expect(fullAmenitiesCompletion.isCompleted).toBe(true);
      expect(fullAmenitiesCompletion.completionPercentage).toBe(100);
    });

    it('should calculate branding completion correctly', () => {
      const noBrandingCompletion = calculateBrandingCompletion({});
      expect(noBrandingCompletion.isCompleted).toBe(false);
      expect(noBrandingCompletion.completionPercentage).toBe(0);
      expect(noBrandingCompletion.missingFields).toContain('Logo');
      expect(noBrandingCompletion.missingFields).toContain('Cover Image');
      expect(noBrandingCompletion.missingFields).toContain('Gallery Images');

      const fullBrandingCompletion = calculateBrandingCompletion(fullyCompleteGymData);
      expect(fullBrandingCompletion.isCompleted).toBe(true);
      expect(fullBrandingCompletion.completionPercentage).toBe(100);
    });

    it('should calculate overall completion correctly', () => {
      const minimalCompletion = calculateOverallCompletion(minimalGymData);
      expect(minimalCompletion.overallPercentage).toBeLessThan(50);
      expect(minimalCompletion.isFullyCompleted).toBe(false);
      expect(minimalCompletion.highPriorityMissing).toContain('Working Hours');

      const partialCompletion = calculateOverallCompletion(partiallyCompleteGymData);
      expect(partialCompletion.overallPercentage).toBeGreaterThan(50);
      expect(partialCompletion.overallPercentage).toBeLessThan(100);

      const fullCompletion = calculateOverallCompletion(fullyCompleteGymData);
      expect(fullCompletion.overallPercentage).toBe(100);
      expect(fullCompletion.isFullyCompleted).toBe(true);
    });
  });

  describe('Next Recommended Action', () => {
    it('should prioritize basic information first', () => {
      const incompleteBasicInfo = { name: '', address: '', phone: '', email: '' };
      const nextAction = getNextRecommendedAction(incompleteBasicInfo);
      
      expect(nextAction.sectionName).toBe('Basic Information');
      expect(nextAction.priority).toBe('high');
    });

    it('should recommend working hours after basic info', () => {
      const nextAction = getNextRecommendedAction(minimalGymData);
      
      expect(nextAction.sectionName).toBe('Working Hours');
      expect(nextAction.priority).toBe('high');
    });

    it('should recommend amenities after working hours', () => {
      const gymWithHours = {
        ...minimalGymData,
        workingHours: partiallyCompleteGymData.workingHours,
      };
      
      const nextAction = getNextRecommendedAction(gymWithHours);
      
      expect(nextAction.sectionName).toBe('Amenities');
      expect(nextAction.priority).toBe('medium');
    });

    it('should recommend branding last', () => {
      const gymWithoutBranding = {
        ...partiallyCompleteGymData,
        logoUrl: undefined,
        coverImageUrl: undefined,
        images: [],
      };
      
      const nextAction = getNextRecommendedAction(gymWithoutBranding);
      
      expect(nextAction.sectionName).toBe('Branding & Images');
      expect(nextAction.priority).toBe('medium');
    });

    it('should indicate completion when all sections are done', () => {
      const nextAction = getNextRecommendedAction(fullyCompleteGymData);
      
      expect(nextAction.sectionName).toBe('Profile Complete');
      expect(nextAction.action).toBe('Your gym profile is complete!');
      expect(nextAction.priority).toBe('low');
    });
  });

  describe('Profile Completion Dashboard Component', () => {
    it('should display completion percentage correctly', () => {
      render(<MockProfileCompletionDashboard gymData={partiallyCompleteGymData} />);
      
      const percentage = screen.getByTestId('completion-percentage');
      expect(percentage.textContent).toMatch(/\d+%/);
      
      const completedSections = screen.getByTestId('completed-sections');
      expect(completedSections.textContent).toMatch(/\d+\/\d+/);
    });

    it('should show next recommended action', () => {
      render(<MockProfileCompletionDashboard gymData={minimalGymData} />);
      
      const nextAction = screen.getByTestId('next-action');
      expect(nextAction.textContent).toBeTruthy();
      
      const nextSection = screen.getByTestId('next-section');
      expect(nextSection.textContent).toBeTruthy();
    });

    it('should display section completion status', () => {
      render(<MockProfileCompletionDashboard gymData={partiallyCompleteGymData} />);
      
      // Check basic information section
      const basicInfoStatus = screen.getByTestId('basic-information-completed');
      expect(basicInfoStatus.textContent).toBe('Incomplete');
      
      // Check working hours section
      const workingHoursStatus = screen.getByTestId('working-hours-completed');
      expect(workingHoursStatus.textContent).toBe('Complete');
      
      // Check amenities section
      const amenitiesStatus = screen.getByTestId('amenities-completed');
      expect(amenitiesStatus.textContent).toBe('Complete');
      
      // Check branding section
      const brandingStatus = screen.getByTestId('branding-completed');
      expect(brandingStatus.textContent).toBe('Incomplete');
    });

    it('should show completion percentages for each section', () => {
      render(<MockProfileCompletionDashboard gymData={partiallyCompleteGymData} />);
      
      const basicInfoPercentage = screen.getByTestId('basic-information-percentage');
      expect(basicInfoPercentage.textContent).toMatch(/\d+%/);
      
      const workingHoursPercentage = screen.getByTestId('working-hours-percentage');
      expect(workingHoursPercentage.textContent).toMatch(/\d+%/);
    });
  });

  describe('useProfileCompletion Hook', () => {
    it('should return completion data when available', () => {
      const mockCompletionData = {
        data: {
          isComplete: false,
          completionPercentage: 65,
          missingFields: ['description', 'logo'],
        },
      };

      mockUseQuery.mockReturnValue({
        data: mockCompletionData,
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      const TestComponent = () => {
        const completion = useProfileCompletion({ gymId: 'gym-123' });
        
        return (
          <div>
            <div data-testid="is-complete">{completion.isComplete.toString()}</div>
            <div data-testid="percentage">{completion.completionPercentage}</div>
            <div data-testid="missing-count">{completion.missingFields.length}</div>
          </div>
        );
      };

      render(<TestComponent />);

      expect(screen.getByTestId('is-complete')).toHaveTextContent('false');
      expect(screen.getByTestId('percentage')).toHaveTextContent('65');
      expect(screen.getByTestId('missing-count')).toHaveTextContent('2');
    });

    it('should handle loading state', () => {
      mockUseQuery.mockReturnValue({
        data: null,
        isLoading: true,
        error: null,
        refetch: vi.fn(),
      });

      const TestComponent = () => {
        const completion = useProfileCompletion({ gymId: 'gym-123' });
        
        return (
          <div>
            <div data-testid="is-loading">{completion.isLoading.toString()}</div>
            <div data-testid="percentage">{completion.completionPercentage}</div>
          </div>
        );
      };

      render(<TestComponent />);

      expect(screen.getByTestId('is-loading')).toHaveTextContent('true');
      expect(screen.getByTestId('percentage')).toHaveTextContent('0');
    });

    it('should handle error state gracefully', () => {
      mockUseQuery.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Failed to fetch'),
        refetch: vi.fn(),
      });

      const TestComponent = () => {
        const completion = useProfileCompletion({ gymId: 'gym-123' });
        
        return (
          <div>
            <div data-testid="is-complete">{completion.isComplete.toString()}</div>
            <div data-testid="should-redirect">{completion.shouldRedirect.toString()}</div>
          </div>
        );
      };

      render(<TestComponent />);

      expect(screen.getByTestId('is-complete')).toHaveTextContent('false');
      expect(screen.getByTestId('should-redirect')).toHaveTextContent('false');
    });

    it('should provide refetch functionality', () => {
      const mockRefetch = vi.fn();
      
      mockUseQuery.mockReturnValue({
        data: { data: { isComplete: true, completionPercentage: 100, missingFields: [] } },
        isLoading: false,
        error: null,
        refetch: mockRefetch,
      });

      const TestComponent = () => {
        const completion = useProfileCompletion({ gymId: 'gym-123' });
        
        return (
          <button onClick={completion.refetch} data-testid="refetch-button">
            Refetch
          </button>
        );
      };

      render(<TestComponent />);
      
      const refetchButton = screen.getByTestId('refetch-button');
      fireEvent.click(refetchButton);

      expect(mockRefetch).toHaveBeenCalled();
    });
  });

  describe('Profile Completion Recommendations', () => {
    it('should provide specific recommendations for incomplete sections', () => {
      const basicInfoCompletion = calculateBasicInfoCompletion(minimalGymData);
      expect(basicInfoCompletion.recommendations).toContain(
        expect.stringContaining('Consider adding: Description')
      );

      const amenitiesCompletion = calculateAmenitiesCompletion({ amenities: [] });
      expect(amenitiesCompletion.recommendations).toContain(
        expect.stringContaining('Add at least 3 amenities')
      );

      const brandingCompletion = calculateBrandingCompletion({});
      expect(brandingCompletion.recommendations).toContain('Upload a professional gym logo');
      expect(brandingCompletion.recommendations).toContain('Add an attractive cover image');
      expect(brandingCompletion.recommendations).toContain('Upload at least 3 gallery photos');
    });

    it('should prioritize high-impact recommendations', () => {
      const completion = calculateOverallCompletion(minimalGymData);
      
      // Should have at most 3 top recommendations
      expect(completion.recommendations.length).toBeLessThanOrEqual(3);
      
      // High priority missing sections should be identified
      expect(completion.highPriorityMissing).toContain('Working Hours');
    });
  });
});