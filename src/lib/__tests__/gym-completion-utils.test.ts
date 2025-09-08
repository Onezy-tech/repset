/**
 * Tests for Gym Profile Completion Utilities
 */

import { describe, expect, it } from 'vitest';
import {
    calculateAmenitiesCompletion,
    calculateBasicInfoCompletion,
    calculateBrandingCompletion,
    calculateOverallCompletion,
    calculateWorkingHoursCompletion,
    getNextRecommendedAction,
} from '../gym-completion-utils';

describe('Gym Completion Utilities', () => {
  const mockGymMinimal = {
    name: 'Test Gym',
    address: '123 Test St',
    phone: '+1234567890',
    email: 'test@gym.com',
  };

  const mockGymComplete = {
    ...mockGymMinimal,
    description: 'A comprehensive fitness facility with state-of-the-art equipment and professional trainers.',
    website: 'https://testgym.com',
    timezone: 'America/New_York',
    workingHours: [
      { day: 'Monday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Tuesday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Wednesday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Thursday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Friday', openTime: '06:00', closeTime: '22:00', isOpen: true },
      { day: 'Saturday', openTime: '08:00', closeTime: '20:00', isOpen: true },
      { day: 'Sunday', openTime: '08:00', closeTime: '18:00', isOpen: true },
    ],
    amenities: ['Cardio Equipment', 'Weight Training', 'Personal Training', 'Group Classes', 'Locker Rooms'],
    logoUrl: 'https://example.com/logo.png',
    coverImageUrl: 'https://example.com/cover.jpg',
    images: [
      { url: 'https://example.com/gym1.jpg' },
      { url: 'https://example.com/gym2.jpg' },
      { url: 'https://example.com/gym3.jpg' },
    ],
  };

  describe('calculateBasicInfoCompletion', () => {
    it('should return incomplete for minimal gym data', () => {
      const result = calculateBasicInfoCompletion(mockGymMinimal);
      expect(result.isCompleted).toBe(false);
      expect(result.completionPercentage).toBeLessThan(100);
      expect(result.missingFields).toContain('Description');
    });

    it('should return complete for full basic info', () => {
      const result = calculateBasicInfoCompletion(mockGymComplete);
      expect(result.isCompleted).toBe(true);
      expect(result.completionPercentage).toBe(100);
      expect(result.missingFields).toHaveLength(0);
    });
  });

  describe('calculateWorkingHoursCompletion', () => {
    it('should return incomplete for gym without working hours', () => {
      const result = calculateWorkingHoursCompletion(mockGymMinimal);
      expect(result.isCompleted).toBe(false);
      expect(result.completionPercentage).toBe(0);
      expect(result.missingFields).toContain('Working Hours');
    });

    it('should return complete for gym with working hours', () => {
      const result = calculateWorkingHoursCompletion(mockGymComplete);
      expect(result.isCompleted).toBe(true);
      expect(result.completionPercentage).toBe(100);
    });
  });

  describe('calculateAmenitiesCompletion', () => {
    it('should return incomplete for gym without amenities', () => {
      const result = calculateAmenitiesCompletion(mockGymMinimal);
      expect(result.isCompleted).toBe(false);
      expect(result.completionPercentage).toBe(0);
    });

    it('should return complete for gym with sufficient amenities', () => {
      const result = calculateAmenitiesCompletion(mockGymComplete);
      expect(result.isCompleted).toBe(true);
      expect(result.completionPercentage).toBeGreaterThan(50);
    });
  });

  describe('calculateBrandingCompletion', () => {
    it('should return incomplete for gym without branding', () => {
      const result = calculateBrandingCompletion(mockGymMinimal);
      expect(result.isCompleted).toBe(false);
      expect(result.completionPercentage).toBe(0);
    });

    it('should return complete for gym with full branding', () => {
      const result = calculateBrandingCompletion(mockGymComplete);
      expect(result.isCompleted).toBe(true);
      expect(result.completionPercentage).toBe(100);
    });
  });

  describe('calculateOverallCompletion', () => {
    it('should calculate overall completion correctly', () => {
      const result = calculateOverallCompletion(mockGymComplete);
      expect(result.overallPercentage).toBeGreaterThanOrEqual(90);
      expect(result.isFullyCompleted).toBe(true);
      expect(result.completedSections).toBe(result.totalSections);
    });

    it('should identify incomplete sections', () => {
      const result = calculateOverallCompletion(mockGymMinimal);
      expect(result.overallPercentage).toBeLessThan(100);
      expect(result.isFullyCompleted).toBe(false);
      expect(result.completedSections).toBeLessThan(result.totalSections);
    });
  });

  describe('getNextRecommendedAction', () => {
    it('should recommend basic info for minimal gym', () => {
      const result = getNextRecommendedAction(mockGymMinimal);
      expect(result.sectionId).toBe('info');
      expect(result.priority).toBe('high');
    });

    it('should recommend completion message for complete gym', () => {
      const result = getNextRecommendedAction(mockGymComplete);
      expect(result.sectionId).toBe('overview');
      expect(result.action).toContain('complete');
    });
  });
});