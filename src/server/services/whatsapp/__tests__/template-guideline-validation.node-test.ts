/**
 * Property Test: Template Guideline Validation
 * Feature: official-whatsapp-business-api, Property 8: Template Guideline Validation
 * Validates: Requirements 3.7
 * 
 * Property: For any template that violates Meta's guidelines (e.g., missing category, 
 * invalid variables), the validation function should reject it with a specific error.
 */

import { TemplateCategory } from '@/lib/prisma/generated/client';
import fc from 'fast-check';
import * as assert from 'node:assert';
import { describe, test } from 'node:test';
import {
    validateBodyText,
    validateCategory,
    validateTemplate,
    validateTemplateName,
    validateVariablePlaceholders,
    type TemplateInput,
} from '../templateValidation';

describe('Property 8: Template Guideline Validation', () => {
    test('templates with invalid categories should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string().filter(s => !['UTILITY', 'MARKETING', 'AUTHENTICATION'].includes(s)),
                async (invalidCategory) => {
                    const result = validateCategory(invalidCategory);

                    assert.strictEqual(result.isValid, false, 'Invalid category should be rejected');
                    assert.ok(result.errors.length > 0, 'Should have error messages');
                    assert.ok(
                        result.errors.some(e => e.includes('Invalid category')),
                        'Error should mention invalid category'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates with valid categories should be accepted', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('UTILITY', 'MARKETING', 'AUTHENTICATION'),
                async (validCategory) => {
                    const result = validateCategory(validCategory);

                    assert.strictEqual(result.isValid, true, 'Valid category should be accepted');
                    assert.strictEqual(result.errors.length, 0, 'Should have no errors');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates with non-sequential variable placeholders should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 10 }),
                fc.integer({ min: 2, max: 10 }),
                async (skip, max) => {
                    // Create body with non-sequential variables (e.g., {{1}}, {{3}}, {{5}})
                    const bodyText = Array.from({ length: max }, (_, i) => `{{${i * skip + 1}}}`).join(' ');

                    const result = validateVariablePlaceholders(bodyText);

                    if (skip > 1) {
                        assert.strictEqual(result.isValid, false, 'Non-sequential variables should be rejected');
                        assert.ok(
                            result.errors.some(e => e.includes('sequential')),
                            'Error should mention sequential requirement'
                        );
                    }
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates with sequential variable placeholders should be accepted', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 10 }),
                async (numVariables) => {
                    // Create body with sequential variables ({{1}}, {{2}}, {{3}}, ...)
                    const bodyText = Array.from({ length: numVariables }, (_, i) => `{{${i + 1}}}`).join(' ');
                    const variables = Array.from({ length: numVariables }, (_, i) => `var${i + 1}`);

                    const result = validateVariablePlaceholders(bodyText, variables);

                    assert.strictEqual(result.isValid, true, 'Sequential variables should be accepted');
                    assert.strictEqual(result.errors.length, 0, 'Should have no errors');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates with invalid names should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.oneof(
                    fc.constant(''), // Empty name
                    fc.constant('   '), // Whitespace only
                    fc.string().filter(s => /[A-Z]/.test(s) && s.length > 0), // Contains uppercase
                    fc.string().filter(s => /[^a-z0-9_]/.test(s) && s.length > 0), // Contains invalid chars
                ),
                async (invalidName) => {
                    const result = validateTemplateName(invalidName);

                    assert.strictEqual(result.isValid, false, 'Invalid template name should be rejected');
                    assert.ok(result.errors.length > 0, 'Should have error messages');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates with valid names should be accepted', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[a-z0-9_]{1,50}$/),
                async (validName) => {
                    const result = validateTemplateName(validName);

                    assert.strictEqual(result.isValid, true, 'Valid template name should be accepted');
                    assert.strictEqual(result.errors.length, 0, 'Should have no errors');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates with empty body text should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.oneof(
                    fc.constant(''),
                    fc.constant('   '),
                    fc.constant('\n\n'),
                ),
                async (emptyBody) => {
                    const result = validateBodyText(emptyBody);

                    assert.strictEqual(result.isValid, false, 'Empty body text should be rejected');
                    assert.ok(
                        result.errors.some(e => e.includes('required')),
                        'Error should mention body text is required'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates exceeding character limits should be rejected', async () => {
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

                    const result = validateTemplate(template);

                    assert.strictEqual(result.isValid, false, 'Template exceeding limits should be rejected');
                    assert.ok(
                        result.errors.some(e => e.includes('exceeds maximum length')),
                        'Error should mention character limit'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('valid templates should pass all guideline checks', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.stringMatching(/^[a-z0-9_]{1,50}$/),
                fc.constantFrom('UTILITY', 'MARKETING', 'AUTHENTICATION'),
                fc.string({ minLength: 10, maxLength: 500 }).filter(s => {
                    // Filter out strings with prohibited content
                    const prohibited = /\b(buy now|click here|free|win|casino|xxx|bitcoin)\b/gi;
                    return !prohibited.test(s);
                }),
                fc.integer({ min: 0, max: 5 }),
                async (name, category, bodyBase, numVars) => {
                    // Create body with sequential variables
                    const variables = Array.from({ length: numVars }, (_, i) => `{{${i + 1}}}`);
                    const bodyText = numVars > 0 ? `${bodyBase} ${variables.join(' ')}` : bodyBase;

                    const template: TemplateInput = {
                        name,
                        category: category as TemplateCategory,
                        bodyText,
                        variables: numVars > 0 ? Array.from({ length: numVars }, (_, i) => `var${i + 1}`) : undefined,
                    };

                    const result = validateTemplate(template);

                    assert.strictEqual(result.isValid, true, 'Valid template should pass all checks');
                    assert.strictEqual(result.errors.length, 0, 'Should have no errors');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('templates with mismatched variable declarations should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 5 }),
                fc.integer({ min: 1, max: 5 }),
                async (bodyVars, declaredVars) => {
                    fc.pre(bodyVars !== declaredVars); // Only test when they don't match

                    const bodyText = Array.from({ length: bodyVars }, (_, i) => `{{${i + 1}}}`).join(' ');
                    const variables = Array.from({ length: declaredVars }, (_, i) => `var${i + 1}`);

                    const result = validateVariablePlaceholders(bodyText, variables);

                    assert.strictEqual(result.isValid, false, 'Mismatched variables should be rejected');
                    assert.ok(
                        result.errors.some(e => e.includes('Mismatch')),
                        'Error should mention mismatch'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });
});
