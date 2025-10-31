/**
 * Form State Management Utilities for Streamlined Gym Registration
 * 
 * This module provides utilities for preserving form data during authentication flows
 * and managing minimal gym registration data.
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Minimal gym data required for streamlined registration
 */
export interface MinimalGymData {
  name: string;
  description?: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  phone: string;
  email: string;
  website?: string;
  coordinates: {
    latitude: number;
    longitude: number;
  } | null;
  operatingHours?: Record<string, {
    open: string;
    close: string;
    isClosed: boolean;
  }>;
  amenities?: string[];
  services?: string[];
}

/**
 * Form data preserved in session storage during authentication
 */
export interface PreservedFormData {
  formData: MinimalGymData;
  timestamp: number;
  returnUrl: string;
  sessionId: string;
}

/**
 * Form validation errors
 */
export interface FormValidationErrors {
  name?: string;
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  phone?: string;
  email?: string;
  coordinates?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const FORM_STORAGE_KEY = 'gym_registration_form_data';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

// ============================================================================
// FORM STATE MANAGER CLASS
// ============================================================================

export class FormStateManager {
  /**
   * Save form data to session storage
   */
  static saveFormData(data: MinimalGymData): void {
    try {
      const preservedData: PreservedFormData = {
        formData: data,
        timestamp: Date.now(),
        returnUrl: window.location.pathname,
        sessionId: this.generateSessionId(),
      };

      sessionStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(preservedData));
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to save form data:', error);
    }
  }

  /**
   * Get form data from session storage
   */
  static getFormData(): MinimalGymData | null {
    try {
      const stored = sessionStorage.getItem(FORM_STORAGE_KEY);
      if (!stored) return null;

      const preservedData: PreservedFormData = JSON.parse(stored);

      // Check if data has expired
      if (Date.now() - preservedData.timestamp > SESSION_TIMEOUT_MS) {
        this.clearFormData();
        return null;
      }

      return preservedData.formData;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get form data:', error);
      return null;
    }
  }

  /**
   * Clear form data from session storage
   */
  static clearFormData(): void {
    try {
      sessionStorage.removeItem(FORM_STORAGE_KEY);
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to clear form data:', error);
    }
  }

  /**
   * Preserve form data for authentication flow
   */
  static preserveForAuth(data: MinimalGymData): void {
    this.saveFormData(data);
  }

  /**
   * Restore form data after authentication
   */
  static restoreAfterAuth(): MinimalGymData | null {
    const data = this.getFormData();
    if (data) {
      // Clear the data after restoration to prevent reuse
      this.clearFormData();
    }
    return data;
  }

  /**
   * Check if there's preserved form data
   */
  static hasPreservedData(): boolean {
    return this.getFormData() !== null;
  }

  /**
   * Get the return URL from preserved data
   */
  static getReturnUrl(): string | null {
    try {
      const stored = sessionStorage.getItem(FORM_STORAGE_KEY);
      if (!stored) return null;

      const preservedData: PreservedFormData = JSON.parse(stored);

      // Check if data has expired
      if (Date.now() - preservedData.timestamp > SESSION_TIMEOUT_MS) {
        return null;
      }

      return preservedData.returnUrl;
    } catch (error) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to get return URL:', error);
      return null;
    }
  }

  /**
   * Generate a unique session ID
   */
  private static generateSessionId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }
}

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

/**
 * Validate minimal gym data
 */
export function validateMinimalGymData(data: Partial<MinimalGymData>): FormValidationErrors {
  const errors: FormValidationErrors = {};

  // Validate gym name
  if (!data.name?.trim()) {
    errors.name = 'Gym name is required';
  } else if (data.name.length > 100) {
    errors.name = 'Gym name must be less than 100 characters';
  }

  // Validate address fields
  if (!data.address?.street?.trim()) {
    errors.street = 'Street address is required';
  }

  if (!data.address?.city?.trim()) {
    errors.city = 'City is required';
  }

  if (!data.address?.state?.trim()) {
    errors.state = 'State/Province is required';
  }

  if (!data.address?.postalCode?.trim()) {
    errors.postalCode = 'Postal code is required';
  }

  if (!data.address?.country?.trim()) {
    errors.country = 'Country is required';
  }

  // Validate phone number
  if (!data.phone?.trim()) {
    errors.phone = 'Phone number is required';
  } else if (!/^[\+]?[1-9][\d]{0,15}$/.test(data.phone.replace(/[\s\-\(\)]/g, ''))) {
    errors.phone = 'Please enter a valid phone number';
  }

  // Validate email
  if (!data.email?.trim()) {
    errors.email = 'Email address is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Please enter a valid email address';
  }

  // Validate coordinates
  if (!data.coordinates?.latitude || !data.coordinates?.longitude) {
    errors.coordinates = 'Please select your location on the map';
  } else if (
    Math.abs(data.coordinates.latitude) > 90 ||
    Math.abs(data.coordinates.longitude) > 180
  ) {
    errors.coordinates = 'Invalid coordinates selected';
  }

  return errors;
}

/**
 * Check if form data is valid
 */
export function isValidMinimalGymData(data: Partial<MinimalGymData>): boolean {
  const errors = validateMinimalGymData(data);
  return Object.keys(errors).length === 0;
}

/**
 * Create empty minimal gym data structure
 */
export function createEmptyMinimalGymData(): MinimalGymData {
  return {
    name: '',
    address: {
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India', // Default country
    },
    phone: '',
    email: '',
    coordinates: {
      latitude: 0,
      longitude: 0,
    },
  };
}

/**
 * Convert minimal gym data to API format
 */
export function convertToApiFormat(data: MinimalGymData) {
  return {
    name: data.name,
    address: [
      data.address.street,
      data.address.city,
      data.address.state,
      data.address.postalCode,
      data.address.country,
    ]
      .filter(Boolean)
      .join(', '),
    phone: data.phone,
    email: data.email,
    latitude: data.coordinates?.latitude || 0,
    longitude: data.coordinates?.longitude || 0,
    // Auto-detect timezone from coordinates (placeholder for now)
    timezone: 'Asia/Kolkata', // Default timezone, can be enhanced with geocoding
  };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if session storage is available
 */
export function isSessionStorageAvailable(): boolean {
  try {
    const test = '__session_storage_test__';
    sessionStorage.setItem(test, test);
    sessionStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Sanitize form data to prevent XSS
 */
export function sanitizeFormData(data: MinimalGymData): MinimalGymData {
  const sanitizeString = (str: string): string => {
    return str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '').trim();
  };

  return {
    name: sanitizeString(data.name),
    address: {
      street: sanitizeString(data.address.street),
      city: sanitizeString(data.address.city),
      state: sanitizeString(data.address.state),
      postalCode: sanitizeString(data.address.postalCode),
      country: sanitizeString(data.address.country),
    },
    phone: sanitizeString(data.phone),
    email: sanitizeString(data.email),
    coordinates: data.coordinates ? {
      latitude: Number(data.coordinates.latitude),
      longitude: Number(data.coordinates.longitude),
    } : null,
  };
}