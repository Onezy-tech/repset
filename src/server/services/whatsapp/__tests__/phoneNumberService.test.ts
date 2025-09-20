/**
 * Unit Tests for PhoneNumberService
 * 
 * Tests phone number formatting, validation, and conversion logic
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9
 */

import { describe, expect, it } from 'vitest';
import { PhoneNumberService } from '../phoneNumberService';

describe('PhoneNumberService', () => {
    describe('formatForWhatsApp', () => {
        it('should format +91 numbers correctly', () => {
            // Requirement 6.1: Handle +91 format
            const result = PhoneNumberService.formatForWhatsApp('+919876543210');

            expect(result.formatted).toBe('919876543210');
            expect(result.isValid).toBe(true);
            expect(result.originalFormat).toBe('+919876543210');
        });

        it('should format 91 numbers correctly', () => {
            // Requirement 6.2: Handle 91 format
            const result = PhoneNumberService.formatForWhatsApp('919876543210');

            expect(result.formatted).toBe('919876543210');
            expect(result.isValid).toBe(true);
            expect(result.originalFormat).toBe('919876543210');
        });

        it('should format 10-digit numbers correctly', () => {
            // Requirement 6.3: Handle 10-digit format
            const result = PhoneNumberService.formatForWhatsApp('9876543210');

            expect(result.formatted).toBe('919876543210');
            expect(result.isValid).toBe(true);
            expect(result.originalFormat).toBe('9876543210');
        });

        it('should handle numbers with spaces and dashes', () => {
            // Requirement 6.4: Handle formatted numbers
            const testCases = [
                '+91 98765 43210',
                '+91-9876-543210',
                '91 9876543210',
                '91-9876-543210',
                '9876 543 210',
                '9876-543-210',
            ];

            testCases.forEach(phone => {
                const result = PhoneNumberService.formatForWhatsApp(phone);
                expect(result.formatted).toBe('919876543210');
                expect(result.isValid).toBe(true);
            });
        });

        it('should validate Indian mobile number prefixes', () => {
            // Requirement 6.5: Validate Indian mobile prefixes (6, 7, 8, 9)
            const validPrefixes = ['6', '7', '8', '9'];
            const invalidPrefixes = ['0', '1', '2', '3', '4', '5'];

            validPrefixes.forEach(prefix => {
                const phone = `${prefix}876543210`;
                const result = PhoneNumberService.formatForWhatsApp(phone);
                expect(result.isValid).toBe(true);
                expect(result.formatted).toBe(`91${phone}`);
            });

            invalidPrefixes.forEach(prefix => {
                const phone = `${prefix}876543210`;
                const result = PhoneNumberService.formatForWhatsApp(phone);
                expect(result.isValid).toBe(false);
            });
        });

        it('should reject invalid phone numbers', () => {
            // Requirement 6.6: Handle invalid numbers
            const invalidNumbers = [
                '',
                '123',
                '12345',
                '123456789', // 9 digits
                '12345678901', // 11 digits
                '+9212345678901', // Wrong country code
                'abcdefghij',
                '+91abcdefghij',
                '91abcdefghij',
                null,
                undefined,
            ];

            invalidNumbers.forEach(phone => {
                const result = PhoneNumberService.formatForWhatsApp(phone as string);
                expect(result.isValid).toBe(false);
                expect(result.formatted).toBe('');
            });
        });

        it('should handle edge cases', () => {
            // Additional edge cases
            const edgeCases = [
                { input: '+91(9876)543210', expected: '919876543210' },
                { input: '+91 (9876) 543-210', expected: '919876543210' },
                { input: '  +919876543210  ', expected: '919876543210' },
                { input: '91  9876543210', expected: '919876543210' },
            ];

            edgeCases.forEach(({ input, expected }) => {
                const result = PhoneNumberService.formatForWhatsApp(input);
                expect(result.formatted).toBe(expected);
                expect(result.isValid).toBe(true);
            });
        });
    });

    describe('validatePhoneNumber', () => {
        it('should validate correct phone numbers', () => {
            // Requirement 6.7: Phone number validation
            const validNumbers = [
                '+919876543210',
                '919876543210',
                '9876543210',
                '+91 9876 543210',
                '91-9876-543210',
            ];

            validNumbers.forEach(phone => {
                expect(PhoneNumberService.validatePhoneNumber(phone)).toBe(true);
            });
        });

        it('should reject invalid phone numbers', () => {
            // Requirement 6.8: Invalid number handling
            const invalidNumbers = [
                '123456789', // Too short
                '12345678901', // Too long
                '0876543210', // Invalid prefix
                'abcdefghij', // Non-numeric
                '', // Empty
            ];

            invalidNumbers.forEach(phone => {
                expect(PhoneNumberService.validatePhoneNumber(phone)).toBe(false);
            });
        });
    });

    describe('normalizeForDisplay', () => {
        it('should normalize valid numbers to +91 format', () => {
            // Requirement 6.9: Display format normalization
            const testCases = [
                { input: '919876543210', expected: '+919876543210' },
                { input: '+919876543210', expected: '+919876543210' },
                { input: '9876543210', expected: '+919876543210' },
                { input: '+91 9876 543210', expected: '+919876543210' },
            ];

            testCases.forEach(({ input, expected }) => {
                const result = PhoneNumberService.normalizeForDisplay(input);
                expect(result).toBe(expected);
            });
        });

        it('should return original for invalid numbers', () => {
            const invalidNumbers = ['123', 'invalid', ''];

            invalidNumbers.forEach(phone => {
                const result = PhoneNumberService.normalizeForDisplay(phone);
                expect(result).toBe(phone);
            });
        });
    });

    describe('extractValidPhoneNumbers', () => {
        it('should extract valid phone numbers from member list', () => {
            // Requirement 6.8, 6.9: Extract valid numbers from members
            const members = [
                { id: '1', name: 'John Doe', phone: '+919876543210' },
                { id: '2', name: 'Jane Smith', phone: '919876543211' },
                { id: '3', name: 'Bob Johnson', phone: '9876543212' },
                { id: '4', name: 'Alice Brown', phone: '123456789' }, // Invalid
                { id: '5', name: 'Charlie Wilson', phone: null }, // No phone
                { id: '6', name: 'David Lee', phone: '' }, // Empty phone
            ];

            const result = PhoneNumberService.extractValidPhoneNumbers(members);

            expect(result).toHaveLength(3);
            expect(result[0]).toEqual({
                memberId: '1',
                phone: '919876543210',
                memberName: 'John Doe',
            });
            expect(result[1]).toEqual({
                memberId: '2',
                phone: '919876543211',
                memberName: 'Jane Smith',
            });
            expect(result[2]).toEqual({
                memberId: '3',
                phone: '919876543212',
                memberName: 'Bob Johnson',
            });
        });

        it('should handle empty member list', () => {
            const result = PhoneNumberService.extractValidPhoneNumbers([]);
            expect(result).toEqual([]);
        });

        it('should handle members without phone numbers', () => {
            const members = [
                { id: '1', name: 'John Doe' }, // No phone property
                { id: '2', name: 'Jane Smith', phone: null },
                { id: '3', name: 'Bob Johnson', phone: undefined },
            ];

            const result = PhoneNumberService.extractValidPhoneNumbers(members);
            expect(result).toEqual([]);
        });
    });

    describe('batchFormatForWhatsApp', () => {
        it('should format multiple phone numbers', () => {
            const phones = [
                '+919876543210',
                '919876543211',
                '9876543212',
                'invalid',
            ];

            const results = PhoneNumberService.batchFormatForWhatsApp(phones);

            expect(results).toHaveLength(4);
            expect(results[0].isValid).toBe(true);
            expect(results[0].formatted).toBe('919876543210');
            expect(results[1].isValid).toBe(true);
            expect(results[1].formatted).toBe('919876543211');
            expect(results[2].isValid).toBe(true);
            expect(results[2].formatted).toBe('919876543212');
            expect(results[3].isValid).toBe(false);
        });
    });

    describe('getFormattingStats', () => {
        it('should provide formatting statistics', () => {
            const phones = [
                '+919876543210', // +91 format
                '+919876543211', // +91 format
                '919876543212',  // 91 format
                '9876543213',    // 10-digit format
                'invalid1',      // Invalid
                'invalid2',      // Invalid
            ];

            const stats = PhoneNumberService.getFormattingStats(phones);

            expect(stats.total).toBe(6);
            expect(stats.valid).toBe(4);
            expect(stats.invalid).toBe(2);
            expect(stats.validPercentage).toBe(67); // 4/6 * 100 = 66.67, rounded to 67
            expect(stats.formatBreakdown['+91 format']).toBe(2);
            expect(stats.formatBreakdown['91 format']).toBe(1);
            expect(stats.formatBreakdown['10-digit format']).toBe(1);
            expect(stats.formatBreakdown['invalid format']).toBe(2);
        });

        it('should handle empty phone list', () => {
            const stats = PhoneNumberService.getFormattingStats([]);

            expect(stats.total).toBe(0);
            expect(stats.valid).toBe(0);
            expect(stats.invalid).toBe(0);
            expect(stats.validPercentage).toBe(0);
            expect(Object.keys(stats.formatBreakdown)).toHaveLength(0);
        });
    });

    describe('Indian mobile number validation', () => {
        it('should validate all Indian mobile prefixes', () => {
            // Test all valid Indian mobile prefixes
            const validPrefixes = ['6', '7', '8', '9'];

            validPrefixes.forEach(prefix => {
                for (let i = 0; i <= 9; i++) {
                    const phone = `${prefix}${i}76543210`;
                    const result = PhoneNumberService.formatForWhatsApp(phone);
                    expect(result.isValid).toBe(true);
                }
            });
        });

        it('should reject non-Indian mobile prefixes', () => {
            const invalidPrefixes = ['0', '1', '2', '3', '4', '5'];

            invalidPrefixes.forEach(prefix => {
                const phone = `${prefix}876543210`;
                const result = PhoneNumberService.formatForWhatsApp(phone);
                expect(result.isValid).toBe(false);
            });
        });

        it('should validate exact 10-digit length', () => {
            // Test various lengths
            const testCases = [
                { phone: '987654321', valid: false }, // 9 digits
                { phone: '9876543210', valid: true }, // 10 digits
                { phone: '98765432101', valid: false }, // 11 digits
            ];

            testCases.forEach(({ phone, valid }) => {
                const result = PhoneNumberService.formatForWhatsApp(phone);
                expect(result.isValid).toBe(valid);
            });
        });
    });
});