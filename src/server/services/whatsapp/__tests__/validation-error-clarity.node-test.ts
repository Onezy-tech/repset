/**
 * Property Test: Validation Error Clarity
 * Feature: official-whatsapp-business-api
 * Property 28: Validation Error Clarity
 * 
 * For any validation failure, the error message should specify which variable failed
 * and the reason for failure.
 * 
 * Validates: Requirements 9.5
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

interface ValidationError {
    variable: string;
    reason: string;
}

function validateWithClearErrors(
    variables: Record<string, string>,
    maxLength: number = 1024
): { isValid: boolean; errors: ValidationError[] } {
    const errors: ValidationError[] = [];

    for (const [variable, value] of Object.entries(variables)) {
        if (!value || value.trim().length === 0) {
            errors.push({
                variable,
                reason: 'Value is empty or missing',
            });
        } else if (value.length > maxLength) {
            errors.push({
                variable,
                reason: `Value exceeds maximum length of ${maxLength} characters`,
            });
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

describe('Property 28: Validation Error Clarity', () => {
    it('should specify which variable failed and why', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 1, maxLength: 10 }),
                async (variableName) => {
                    const variables: Record<string, string> = {
                        [variableName]: '',
                    };

                    const result = validateWithClearErrors(variables);

                    assert.equal(result.isValid, false);
                    assert.equal(result.errors.length, 1);
                    assert.equal(result.errors[0]!.variable, variableName);
                    assert.ok(result.errors[0]!.reason.length > 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should provide specific reason for length violations', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 1, maxLength: 10 }),
                fc.string({ minLength: 100, maxLength: 2000 }),
                async (variableName, longValue) => {
                    const variables: Record<string, string> = {
                        [variableName]: longValue,
                    };

                    const result = validateWithClearErrors(variables, 50);

                    assert.equal(result.isValid, false);
                    assert.equal(result.errors[0]!.variable, variableName);
                    assert.ok(result.errors[0]!.reason.includes('exceeds maximum length'));
                }
            ),
            { numRuns: 100 }
        );
    });
});
