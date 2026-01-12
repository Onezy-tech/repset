/**
 * Property Test: Variable Presence Validation
 * Feature: official-whatsapp-business-api
 * Property 25: Variable Presence Validation
 * 
 * When preparing to send a template message, the system should verify all required variables
 * have values. If any required variable is missing, the message should be marked as FAILED.
 * 
 * Validates: Requirements 9.1, 9.2
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

function validateVariablePresence(
    templateVariables: string[],
    providedVariables: Record<string, string>
): ValidationResult {
    const errors: string[] = [];

    for (const variable of templateVariables) {
        const value = providedVariables[variable];
        if (value === undefined || value === null || value.trim().length === 0) {
            errors.push(`Missing required variable: ${variable}`);
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

const variableArb = fc.stringMatching(/^[1-9]$/);
const templateVariablesArb = fc.array(variableArb, { minLength: 1, maxLength: 5 }).map(arr => [...new Set(arr)]);
const valueArb = fc.string({ minLength: 1, maxLength: 50 });

describe('Property 25: Variable Presence Validation', () => {
    it('should reject when required variables are missing', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateVariablesArb,
                async (templateVariables) => {
                    fc.pre(templateVariables.length > 0);

                    // Provide incomplete variables (missing last one)
                    const providedVariables: Record<string, string> = {};
                    for (let i = 0; i < templateVariables.length - 1; i++) {
                        providedVariables[templateVariables[i]!] = `value_${i}`;
                    }

                    const result = validateVariablePresence(templateVariables, providedVariables);

                    assert.equal(result.isValid, false);
                    assert.ok(result.errors.length > 0);
                    assert.ok(result.errors[0]!.includes(templateVariables[templateVariables.length - 1]!));
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should accept when all required variables are provided', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateVariablesArb,
                async (templateVariables) => {
                    const providedVariables: Record<string, string> = {};
                    for (let i = 0; i < templateVariables.length; i++) {
                        providedVariables[templateVariables[i]!] = `value_${i}`;
                    }

                    const result = validateVariablePresence(templateVariables, providedVariables);

                    assert.equal(result.isValid, true);
                    assert.equal(result.errors.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should reject when variable value is empty string', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateVariablesArb,
                async (templateVariables) => {
                    fc.pre(templateVariables.length > 0);

                    const providedVariables: Record<string, string> = {};
                    for (let i = 0; i < templateVariables.length; i++) {
                        providedVariables[templateVariables[i]!] = i === 0 ? '' : `value_${i}`;
                    }

                    const result = validateVariablePresence(templateVariables, providedVariables);

                    assert.equal(result.isValid, false);
                    assert.ok(result.errors[0]!.includes(templateVariables[0]!));
                }
            ),
            { numRuns: 100 }
        );
    });
});
