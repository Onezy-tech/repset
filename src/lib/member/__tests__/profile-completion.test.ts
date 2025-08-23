import { 
  isProfileComplete, 
  getMissingRequiredFields, 
  getProfileCompletionStatus,
  getFieldDisplayName,
  isRequiredField,
  PROFILE_COMPLETION_CONFIG
} from '../profile-completion';
import { Profile } from '@/types/member/profile';

// Mock complete profile
const completeProfile: Partial<Profile> = {
  firstName: 'John',
  lastName: 'Doe',
  dateOfBirth: '1990-01-01',
  gender: 'MALE',
  phone: '+1234567890',
  emergencyContact: 'Jane Doe',
  emergencyPhone: '+1234567891',
  height: '180 cm',
  weight: '75 kg',
  primaryGoal: 'Lose weight',
};

// Mock incomplete profile
const incompleteProfile: Partial<Profile> = {
  firstName: 'John',
  lastName: '',
  dateOfBirth: '1990-01-01',
  gender: 'MALE',
  phone: '',
  emergencyContact: 'Jane Doe',
  emergencyPhone: '+1234567891',
  height: '180 cm',
  weight: '75 kg',
  primaryGoal: '',
};

describe('Profile Completion System', () => {
  describe('isProfileComplete', () => {
    test('should return true for complete profile', () => {
      expect(isProfileComplete(completeProfile)).toBe(true);
    });

    test('should return false for incomplete profile', () => {
      expect(isProfileComplete(incompleteProfile)).toBe(false);
    });

    test('should handle empty profile', () => {
      expect(isProfileComplete({})).toBe(false);
    });
  });

  describe('getMissingRequiredFields', () => {
    test('should return empty array for complete profile', () => {
      const missing = getMissingRequiredFields(completeProfile);
      expect(missing).toHaveLength(0);
    });

    test('should return missing fields for incomplete profile', () => {
      const missing = getMissingRequiredFields(incompleteProfile);
      expect(missing).toContain('lastName');
      expect(missing).toContain('phone');
      expect(missing).toContain('primaryGoal');
      expect(missing).toHaveLength(3);
    });

    test('should return all required fields for empty profile', () => {
      const missing = getMissingRequiredFields({});
      expect(missing).toHaveLength(PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS.length);
    });
  });

  describe('getProfileCompletionStatus', () => {
    test('should return complete status for complete profile', () => {
      const status = getProfileCompletionStatus(completeProfile);
      expect(status.isComplete).toBe(true);
      expect(status.missingFields).toHaveLength(0);
      expect(status.completionPercentage).toBeGreaterThan(50);
    });

    test('should return incomplete status with details', () => {
      const status = getProfileCompletionStatus(incompleteProfile);
      expect(status.isComplete).toBe(false);
      expect(status.missingFields.length).toBeGreaterThan(0);
      expect(status.completionPercentage).toBeGreaterThan(0);
      expect(status.completionPercentage).toBeLessThan(100);
    });
  });

  describe('getFieldDisplayName', () => {
    test('should return proper display names', () => {
      expect(getFieldDisplayName('firstName')).toBe('First Name');
      expect(getFieldDisplayName('emergencyPhone')).toBe('Emergency Phone');
      expect(getFieldDisplayName('primaryGoal')).toBe('Primary Goal');
    });

    test('should return original name for unknown fields', () => {
      expect(getFieldDisplayName('unknownField')).toBe('unknownField');
    });
  });

  describe('isRequiredField', () => {
    test('should identify required fields correctly', () => {
      expect(isRequiredField('firstName')).toBe(true);
      expect(isRequiredField('lastName')).toBe(true);
      expect(isRequiredField('primaryGoal')).toBe(true);
    });

    test('should identify optional fields correctly', () => {
      expect(isRequiredField('address')).toBe(false);
      expect(isRequiredField('occupation')).toBe(false);
      expect(isRequiredField('unknownField')).toBe(false);
    });
  });

  describe('Configuration', () => {
    test('should have valid configuration structure', () => {
      expect(PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS).toBeDefined();
      expect(PROFILE_COMPLETION_CONFIG.OPTIONAL_FIELDS).toBeDefined();
      expect(PROFILE_COMPLETION_CONFIG.FIELD_LABELS).toBeDefined();
      
      expect(Array.isArray(PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS)).toBe(true);
      expect(Array.isArray(PROFILE_COMPLETION_CONFIG.OPTIONAL_FIELDS)).toBe(true);
      expect(typeof PROFILE_COMPLETION_CONFIG.FIELD_LABELS).toBe('object');
    });

    test('should have labels for all required fields', () => {
      PROFILE_COMPLETION_CONFIG.REQUIRED_FIELDS.forEach(field => {
        expect(PROFILE_COMPLETION_CONFIG.FIELD_LABELS[field]).toBeDefined();
      });
    });
  });
});