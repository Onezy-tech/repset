/**
 * Unit tests for Form State Manager utilities
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    FormStateManager,
    MinimalGymData,
    convertToApiFormat,
    createEmptyMinimalGymData,
    isSessionStorageAvailable,
    isValidMinimalGymData,
    sanitizeFormData,
    validateMinimalGymData,
} from '../form-state-manager';

// Mock sessionStorage for testing
const mockSessionStorage = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

// Replace global sessionStorage with mock
Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
});

// Test data
const validGymData: MinimalGymData = {
  name: 'Test Gym',
  address: {
    street: '123 Main St',
    city: 'Test City',
    state: 'Test State',
    postalCode: '12345',
    country: 'India',
  },
  phone: '+1234567890',
  email: 'test@example.com',
  coordinates: {
    latitude: 40.7128,
    longitude: -74.0060,
  },
};

describe('FormStateManager', () => {
  beforeEach(() => {
    mockSessionStorage.clear();
  });

  describe('saveFormData and getFormData', () => {
    it('should save and retrieve form data', () => {
      FormStateManager.saveFormData(validGymData);
      const retrieved = FormStateManager.getFormData();
      
      expect(retrieved).toEqual(validGymData);
    });

    it('should return null when no data is stored', () => {
      const retrieved = FormStateManager.getFormData();
      expect(retrieved).toBeNull();
    });

    it('should return null for expired data', () => {
      // Mock Date.now to simulate expired data
      const originalNow = Date.now;
      Date.now = vi.fn(() => 1000000);
      
      FormStateManager.saveFormData(validGymData);
      
      // Simulate 31 minutes later (past expiration)
      Date.now = vi.fn(() => 1000000 + 31 * 60 * 1000);
      
      const retrieved = FormStateManager.getFormData();
      expect(retrieved).toBeNull();
      
      // Restore original Date.now
      Date.now = originalNow;
    });
  });

  describe('clearFormData', () => {
    it('should clear stored form data', () => {
      FormStateManager.saveFormData(validGymData);
      FormStateManager.clearFormData();
      
      const retrieved = FormStateManager.getFormData();
      expect(retrieved).toBeNull();
    });
  });

  describe('preserveForAuth and restoreAfterAuth', () => {
    it('should preserve data for auth and restore it', () => {
      FormStateManager.preserveForAuth(validGymData);
      const restored = FormStateManager.restoreAfterAuth();
      
      expect(restored).toEqual(validGymData);
    });

    it('should clear data after restoration', () => {
      FormStateManager.preserveForAuth(validGymData);
      FormStateManager.restoreAfterAuth();
      
      const secondRestore = FormStateManager.restoreAfterAuth();
      expect(secondRestore).toBeNull();
    });
  });

  describe('hasPreservedData', () => {
    it('should return true when data is preserved', () => {
      FormStateManager.saveFormData(validGymData);
      expect(FormStateManager.hasPreservedData()).toBe(true);
    });

    it('should return false when no data is preserved', () => {
      expect(FormStateManager.hasPreservedData()).toBe(false);
    });
  });

  describe('getReturnUrl', () => {
    it('should return the stored return URL', () => {
      // Mock window.location.pathname
      Object.defineProperty(window, 'location', {
        value: { pathname: '/test-path' },
        writable: true,
      });

      FormStateManager.saveFormData(validGymData);
      const returnUrl = FormStateManager.getReturnUrl();
      
      expect(returnUrl).toBe('/test-path');
    });
  });
});

describe('validateMinimalGymData', () => {
  it('should return no errors for valid data', () => {
    const errors = validateMinimalGymData(validGymData);
    expect(Object.keys(errors)).toHaveLength(0);
  });

  it('should return error for missing gym name', () => {
    const invalidData = { ...validGymData, name: '' };
    const errors = validateMinimalGymData(invalidData);
    
    expect(errors.name).toBe('Gym name is required');
  });

  it('should return error for long gym name', () => {
    const invalidData = { ...validGymData, name: 'a'.repeat(101) };
    const errors = validateMinimalGymData(invalidData);
    
    expect(errors.name).toBe('Gym name must be less than 100 characters');
  });

  it('should return error for missing address fields', () => {
    const invalidData = {
      ...validGymData,
      address: {
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: '',
      },
    };
    const errors = validateMinimalGymData(invalidData);
    
    expect(errors.street).toBe('Street address is required');
    expect(errors.city).toBe('City is required');
    expect(errors.state).toBe('State/Province is required');
    expect(errors.postalCode).toBe('Postal code is required');
    expect(errors.country).toBe('Country is required');
  });

  it('should return error for invalid phone number', () => {
    const invalidData = { ...validGymData, phone: 'invalid-phone' };
    const errors = validateMinimalGymData(invalidData);
    
    expect(errors.phone).toBe('Please enter a valid phone number');
  });

  it('should return error for invalid email', () => {
    const invalidData = { ...validGymData, email: 'invalid-email' };
    const errors = validateMinimalGymData(invalidData);
    
    expect(errors.email).toBe('Please enter a valid email address');
  });

  it('should return error for missing coordinates', () => {
    const invalidData = {
      ...validGymData,
      coordinates: { latitude: 0, longitude: 0 },
    };
    const errors = validateMinimalGymData(invalidData);
    
    expect(errors.coordinates).toBe('Please select your location on the map');
  });

  it('should return error for invalid coordinates', () => {
    const invalidData = {
      ...validGymData,
      coordinates: { latitude: 91, longitude: 181 },
    };
    const errors = validateMinimalGymData(invalidData);
    
    expect(errors.coordinates).toBe('Invalid coordinates selected');
  });
});

describe('isValidMinimalGymData', () => {
  it('should return true for valid data', () => {
    expect(isValidMinimalGymData(validGymData)).toBe(true);
  });

  it('should return false for invalid data', () => {
    const invalidData = { ...validGymData, name: '' };
    expect(isValidMinimalGymData(invalidData)).toBe(false);
  });
});

describe('createEmptyMinimalGymData', () => {
  it('should create empty data structure with defaults', () => {
    const emptyData = createEmptyMinimalGymData();
    
    expect(emptyData.name).toBe('');
    expect(emptyData.address.country).toBe('India');
    expect(emptyData.coordinates.latitude).toBe(0);
    expect(emptyData.coordinates.longitude).toBe(0);
  });
});

describe('convertToApiFormat', () => {
  it('should convert minimal gym data to API format', () => {
    const apiFormat = convertToApiFormat(validGymData);
    
    expect(apiFormat.name).toBe(validGymData.name);
    expect(apiFormat.address).toBe('123 Main St, Test City, Test State, 12345, India');
    expect(apiFormat.phone).toBe(validGymData.phone);
    expect(apiFormat.email).toBe(validGymData.email);
    expect(apiFormat.latitude).toBe(validGymData.coordinates.latitude);
    expect(apiFormat.longitude).toBe(validGymData.coordinates.longitude);
    expect(apiFormat.timezone).toBe('Asia/Kolkata');
  });
});

describe('sanitizeFormData', () => {
  it('should remove script tags from form data', () => {
    const maliciousData: MinimalGymData = {
      ...validGymData,
      name: 'Test<script>alert("xss")</script>Gym',
      address: {
        ...validGymData.address,
        street: '123<script>alert("xss")</script> Main St',
      },
    };

    const sanitized = sanitizeFormData(maliciousData);
    
    expect(sanitized.name).toBe('TestGym');
    expect(sanitized.address.street).toBe('123 Main St');
  });

  it('should preserve valid data', () => {
    const sanitized = sanitizeFormData(validGymData);
    expect(sanitized).toEqual(validGymData);
  });
});

describe('isSessionStorageAvailable', () => {
  it('should return true when sessionStorage is available', () => {
    expect(isSessionStorageAvailable()).toBe(true);
  });

  it('should return false when sessionStorage throws error', () => {
    const originalSetItem = sessionStorage.setItem;
    sessionStorage.setItem = vi.fn(() => {
      throw new Error('Storage not available');
    });

    expect(isSessionStorageAvailable()).toBe(false);

    // Restore original method
    sessionStorage.setItem = originalSetItem;
  });
});