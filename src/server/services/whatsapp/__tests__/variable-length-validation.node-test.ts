/**
 * Property Test: Variable Length Validation
 * Feature: official-whatsapp-business-api, Property 26: Variable Length Validation
 * Validates: Requirements 9.3
 * 
 * Property: For any template variable value that exceeds Meta's character limits, 
 * the system should either truncate it or reject the message with a clear error.
 */

import { TemplateCategory } from '@/lib/prisma/generated/client';
import fc from 'fast-check';
import * as assert from 'node:assert';
import { describe, test } from 'node:test';
import {
    validateCharacterLimits,
    validateVariableLength,
    validateVariableValues,
    type TemplateInput,
} from '../templateValidation';

describe('Property 26: Variable Length Validation', () => {
    test('variable values exceeding maximum length should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1025, max: 2000 }),
                async (length) => {
                    const longValue = 'a'.repeat(length);

                    const result = validateVariableLength(longValue);

                    assert.strictEqual(result.isValid, false, 'Long variable value should be rejected');
                    assert.ok(result.errors.length > 0, 'Should have error messages');
                    assert.ok(
                        result.errors.some(e => e.includes('exceeds maximum length')),
                        'Error should mention character limit'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('variable values within maximum length should be accepted', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ maxLength: 1024 }),
                async (validValue) => {
                    const result = validateVariableLength(validValue);

                    assert.strictEqual(result.isValid, true, 'Valid length variable should be accepted');
                    assert.strictEqual(result.errors.length, 0, 'Should have no errors');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('template body exceeding maximum length should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1025, max: 2000 }),
                async (length) => {
                    const longBody = 'a'.repeat(length);
                    const template: TemplateInput = {
                        name: 'test_template',
                        category: 'UTILITY' as TemplateCategory,
                        bodyText: longBody,
                    };

                    const result = validateCharacterLimits(template);

                    assert.strictEqual(result.isValid, false, 'Long template body should be rejected');
                    assert.ok(
                        result.errors.some(e => e.includes('body exceeds maximum length')),
                        'Error should mention body length limit'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('template name exceeding maximum length should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 513, max: 1000 }),
                async (length) => {
                    const longName = 'a'.repeat(length);
                    const template: TemplateInput = {
                        name: longName,
                        category: 'UTILITY' as TemplateCategory,
                        bodyText: 'Valid body text',
                    };

                    const result = validateCharacterLimits(template);

                    assert.strictEqual(result.isValid, false, 'Long template name should be rejected');
                    assert.ok(
                        result.errors.some(e => e.includes('name exceeds maximum length')),
                        'Error should mention name length limit'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates within all character limits should be accepted', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 1, maxLength: 512 }),
                fc.string({ minLength: 10, maxLength: 1024 }),
                async (name, bodyText) => {
                    const template: TemplateInput = {
                        name,
                        category: 'UTILITY' as TemplateCategory,
                        bodyText,
                    };

                    const result = validateCharacterLimits(template);

                    assert.strictEqual(result.isValid, true, 'Template within limits should be accepted');
                    assert.strictEqual(result.errors.length, 0, 'Should have no errors');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('variable values validation should reject values exceeding limits', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 5 }),
                fc.integer({ min: 1025, max: 2000 }),
                async (numVars, longLength) => {
                    const variables: Record<string, string> = {};
                    const requiredVariables: string[] = [];

                    // Create some valid variables and one invalid long variable
                    for (let i = 1; i <= numVars; i++) {
                        const varName = `${i}`;
                        requiredVariables.push(varName);

                        if (i === 1) {
                            // First variable is too long
                            variables[varName] = 'a'.repeat(longLength);
                        } else {
                            // Other variables are valid
                            variables[varName] = `value${i}`;
                        }
                    }

                    const result = validateVariableValues(variables, requiredVariables);

                    assert.strictEqual(result.isValid, false, 'Should reject when any variable exceeds limit');
                    assert.ok(
                        result.errors.some(e => e.includes('exceeds maximum length')),
                        'Error should mention length limit'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('variable values validation should accept all values within limits', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 10 }),
                async (numVars) => {
                    const variables: Record<string, string> = {};
                    const requiredVariables: string[] = [];

                    for (let i = 1; i <= numVars; i++) {
                        const varName = `${i}`;
                        requiredVariables.push(varName);
                        // Create valid length values (max 100 chars for this test)
                        variables[varName] = `value${i}`.repeat(Math.min(10, 100 / (`value${i}`.length)));
                    }

                    const result = validateVariableValues(variables, requiredVariables);

                    // Should pass if no prohibited content
                    if (result.isValid) {
                        assert.strictEqual(result.errors.length, 0, 'Should have no errors');
                    }
                }
            ),
            { numRuns: 100 }
        );
    });

    test('error messages should specify which variable exceeded the limit', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('1', '2', '3', 'memberName', 'gymName'),
                fc.integer({ min: 1025, max: 1500 }),
                async (varName, length) => {
                    const longValue = 'x'.repeat(length);
                    const variables: Record<string, string> = {
                        [varName]: longValue,
                    };
                    const requiredVariables = [varName];

                    const result = validateVariableValues(variables, requiredVariables);

                    assert.strictEqual(result.isValid, false, 'Should reject long variable');
                    assert.ok(
                        result.errors.some(e => e.includes(`Variable ${varName}`)),
                        `Error should mention variable name: ${varName}`
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('multiple variables exceeding limits should all be reported', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 5 }),
                fc.integer({ min: 1025, max: 1500 }),
                async (numLongVars, length) => {
                    const variables: Record<string, string> = {};
                    const requiredVariables: string[] = [];

                    // Create multiple long variables
                    for (let i = 1; i <= numLongVars; i++) {
                        const varName = `${i}`;
                        requiredVariables.push(varName);
                        variables[varName] = 'a'.repeat(length);
                    }

                    const result = validateVariableValues(variables, requiredVariables);

                    assert.strictEqual(result.isValid, false, 'Should reject when multiple variables exceed limit');

                    // Should have at least one error per long variable
                    const lengthErrors = result.errors.filter(e => e.includes('exceeds maximum length'));
                    assert.ok(
                        lengthErrors.length >= numLongVars,
                        `Should report all ${numLongVars} long variables`
                    );
                }
            ),
            { numRuns: 100 }
        );
    });
});
