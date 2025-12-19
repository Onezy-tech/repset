/**
 * Phone Number Service for WhatsApp Integration
 * 
 * Handles phone number formatting, validation, and conversion between different formats
 * for WhatsApp API compatibility. Supports Indian phone numbers in various formats:
 * - +91XXXXXXXXXX (database format)
 * - 91XXXXXXXXXX (API format)
 * - XXXXXXXXXX (10-digit format)
 */

export interface PhoneNumberFormatResult {
    formatted: string;
    isValid: boolean;
    originalFormat: string;
}

export interface ValidPhoneNumber {
    memberId: string;
    phone: string;
    memberName?: string;
}

export class PhoneNumberService {
    /**
     * Format phone number for WhatsApp API (remove + prefix, ensure 91 prefix)
     * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6
     */
    static formatForWhatsApp(phone: string): PhoneNumberFormatResult {
        const originalFormat = phone;

        if (!phone || typeof phone !== 'string') {
            return {
                formatted: '',
                isValid: false,
                originalFormat,
            };
        }

        // Clean the phone number (remove spaces, dashes, etc.)
        const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');

        // Handle different formats
        let formatted = '';
        let isValid = false;

        // Case 1: +91XXXXXXXXXX format (remove + prefix)
        if (cleanPhone.startsWith('+91') && cleanPhone.length === 13) {
            const numberPart = cleanPhone.substring(3);
            if (this.isValidIndianMobileNumber(numberPart)) {
                formatted = '91' + numberPart;
                isValid = true;
            }
        }
        // Case 2: 91XXXXXXXXXX format (use as-is)
        else if (cleanPhone.startsWith('91') && cleanPhone.length === 12) {
            const numberPart = cleanPhone.substring(2);
            if (this.isValidIndianMobileNumber(numberPart)) {
                formatted = cleanPhone;
                isValid = true;
            }
        }
        // Case 3: XXXXXXXXXX format (10-digit, add 91 prefix)
        else if (cleanPhone.length === 10) {
            if (this.isValidIndianMobileNumber(cleanPhone)) {
                formatted = '91' + cleanPhone;
                isValid = true;
            }
        }

        return {
            formatted,
            isValid,
            originalFormat,
        };
    }

    /**
     * Validate if a phone number is a valid Indian mobile number
     * Requirements: 6.7, 6.8
     */
    static validatePhoneNumber(phone: string): boolean {
        const formatResult = this.formatForWhatsApp(phone);
        return formatResult.isValid;
    }

    /**
     * Normalize phone number for display (+91 format)
     * Requirements: 6.9
     */
    static normalizeForDisplay(phone: string): string {
        const formatResult = this.formatForWhatsApp(phone);

        if (!formatResult.isValid) {
            return phone; // Return original if invalid
        }

        // Convert 91XXXXXXXXXX to +91XXXXXXXXXX for display
        if (formatResult.formatted.startsWith('91')) {
            return '+' + formatResult.formatted;
        }

        return formatResult.formatted;
    }

    /**
     * Extract valid phone numbers from member list
     * Requirements: 6.8, 6.9
     */
    static extractValidPhoneNumbers(members: Array<{ id: string; phone?: string | null; name?: string }>): ValidPhoneNumber[] {
        const validNumbers: ValidPhoneNumber[] = [];

        for (const member of members) {
            if (!member.phone) {
                continue; // Skip members without phone numbers
            }

            const formatResult = this.formatForWhatsApp(member.phone);

            if (formatResult.isValid) {
                validNumbers.push({
                    memberId: member.id,
                    phone: formatResult.formatted,
                    memberName: member.name,
                });
            }
        }

        return validNumbers;
    }

    /**
     * Check if a 10-digit number is a valid Indian mobile number
     * Indian mobile numbers start with 6, 7, 8, or 9
     */
    private static isValidIndianMobileNumber(number: string): boolean {
        if (number.length !== 10) {
            return false;
        }

        // Check if all characters are digits
        if (!/^\d{10}$/.test(number)) {
            return false;
        }

        // Indian mobile numbers start with 6, 7, 8, or 9
        const firstDigit = number.charAt(0);
        return ['6', '7', '8', '9'].includes(firstDigit);
    }

    /**
     * Batch format phone numbers for bulk operations
     * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6
     */
    static batchFormatForWhatsApp(phones: string[]): PhoneNumberFormatResult[] {
        return phones.map(phone => this.formatForWhatsApp(phone));
    }

    /**
     * Mask phone number for logging (security)
     * Requirements: 8.7
     */
    static maskPhoneNumber(number: string): string {
        if (!number || number.length < 4) {
            return '****';
        }

        const start = number.substring(0, 2);
        const end = number.substring(number.length - 2);
        const middle = '*'.repeat(number.length - 4);

        return `${start}${middle}${end}`;
    }

    /**
     * Get formatting statistics for a list of phone numbers
     * Useful for debugging and validation
     */
    static getFormattingStats(phones: string[]): {
        total: number;
        valid: number;
        invalid: number;
        validPercentage: number;
        formatBreakdown: Record<string, number>;
    } {
        const results = this.batchFormatForWhatsApp(phones);
        const total = results.length;
        const valid = results.filter(r => r.isValid).length;
        const invalid = total - valid;

        // Count original format types
        const formatBreakdown: Record<string, number> = {};

        for (const result of results) {
            const original = result.originalFormat;
            let formatType = 'unknown';

            if (original.startsWith('+91')) {
                formatType = '+91 format';
            } else if (original.startsWith('91')) {
                formatType = '91 format';
            } else if (original.length === 10) {
                formatType = '10-digit format';
            } else {
                formatType = 'invalid format';
            }

            formatBreakdown[formatType] = (formatBreakdown[formatType] || 0) + 1;
        }

        return {
            total,
            valid,
            invalid,
            validPercentage: total > 0 ? Math.round((valid / total) * 100) : 0,
            formatBreakdown,
        };
    }
}
