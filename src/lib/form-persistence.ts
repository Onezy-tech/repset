/**
 * Form data persistence utilities for authentication flow
 */

const FORM_DATA_KEY = 'gym_registration_form_data';
const FORM_EXPIRY_KEY = 'gym_registration_form_expiry';
const FORM_TTL = 30 * 60 * 1000; // 30 minutes

export interface GymRegistrationFormData {
    // Basic gym information
    name: string;
    description?: string;
    email: string;
    phone: string;
    website?: string;

    // Address information
    address: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
        country: string;
    };

    // Location coordinates (if available)
    coordinates?: {
        lat: number;
        lng: number;
    };

    // Operating hours
    operatingHours?: {
        [key: string]: {
            open: string;
            close: string;
            isClosed: boolean;
        };
    };

    // Amenities and services
    amenities?: string[];
    services?: string[];

    // Pricing information
    membershipPlans?: Array<{
        name: string;
        price: number;
        duration: string;
        features: string[];
    }>;

    // Additional metadata
    timestamp: number;
    step?: number; // Current step in multi-step form
}

/**
 * Save form data to localStorage with expiry
 */
export function saveFormData(data: Partial<GymRegistrationFormData>): void {
    try {
        const formData: GymRegistrationFormData = {
            ...data,
            timestamp: Date.now(),
        } as GymRegistrationFormData;

        const expiryTime = Date.now() + FORM_TTL;

        localStorage.setItem(FORM_DATA_KEY, JSON.stringify(formData));
        localStorage.setItem(FORM_EXPIRY_KEY, expiryTime.toString());

        console.log('✅ Form data saved for authentication flow');
    } catch (error) {
        console.error('❌ Failed to save form data:', error);
    }
}

/**
 * Retrieve form data from localStorage
 */
export function getFormData(): GymRegistrationFormData | null {
    try {
        const expiryTime = localStorage.getItem(FORM_EXPIRY_KEY);

        // Check if data has expired
        if (expiryTime && Date.now() > parseInt(expiryTime)) {
            clearFormData();
            return null;
        }

        const data = localStorage.getItem(FORM_DATA_KEY);
        if (!data) return null;

        const formData = JSON.parse(data) as GymRegistrationFormData;
        console.log('✅ Form data retrieved from storage');
        return formData;
    } catch (error) {
        console.error('❌ Failed to retrieve form data:', error);
        clearFormData();
        return null;
    }
}

/**
 * Clear form data from localStorage
 */
export function clearFormData(): void {
    try {
        localStorage.removeItem(FORM_DATA_KEY);
        localStorage.removeItem(FORM_EXPIRY_KEY);
        console.log('✅ Form data cleared');
    } catch (error) {
        console.error('❌ Failed to clear form data:', error);
    }
}

/**
 * Check if form data exists and is valid
 */
export function hasValidFormData(): boolean {
    try {
        const expiryTime = localStorage.getItem(FORM_EXPIRY_KEY);
        const data = localStorage.getItem(FORM_DATA_KEY);

        if (!data || !expiryTime) return false;

        // Check if expired
        if (Date.now() > parseInt(expiryTime)) {
            clearFormData();
            return false;
        }

        return true;
    } catch (error) {
        console.error('❌ Failed to check form data validity:', error);
        return false;
    }
}

/**
 * Update specific fields in stored form data
 */
export function updateFormData(updates: Partial<GymRegistrationFormData>): void {
    try {
        const existingData = getFormData();
        if (!existingData) {
            saveFormData(updates);
            return;
        }

        const updatedData = {
            ...existingData,
            ...updates,
            timestamp: Date.now(),
        };

        saveFormData(updatedData);
    } catch (error) {
        console.error('❌ Failed to update form data:', error);
    }
}

/**
 * Create a redirect URL with return path for authentication
 */
export function createAuthRedirectUrl(returnPath: string = '/gym/register'): string {
    const params = new URLSearchParams({
        redirect_url: returnPath,
        form_restore: 'true',
    });

    return `/sign-in?${params.toString()}`;
}

/**
 * Extract return path from URL parameters
 */
export function getReturnPath(): string {
    if (typeof window === 'undefined') return '/gym/register';

    try {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('redirect_url') || '/gym/register';
    } catch (error) {
        console.error('❌ Failed to get return path:', error);
        return '/gym/register';
    }
}

/**
 * Check if this is a form restoration flow
 */
export function isFormRestoration(): boolean {
    if (typeof window === 'undefined') return false;

    try {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('form_restore') === 'true';
    } catch (error) {
        console.error('❌ Failed to check form restoration:', error);
        return false;
    }
}