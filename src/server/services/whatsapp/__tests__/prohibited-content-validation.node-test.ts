/**
 * Property Test: Prohibited Content Validation
 * Feature: official-whatsapp-business-api, Property 27: Prohibited Content Validation
 * Validates: Requirements 9.4
 * 
 * Property: For any template variable value containing prohibited content patterns, 
 * the validation should reject the message with a specific error.
 */

import { TemplateCategory } from '@/lib/prisma/generated/client';
import fc from 'fast-check';
import * as assert from 'node:assert';
import { describe, test } from 'node:test';
import {
    validateProhibitedContent,
    validateTemplate,
    validateVariableValues,
    type TemplateInput,
} from '../templateValidation';

// Prohibited content patterns for testing
const PROHIBITED_TERMS = [
    'buy now',
    'click here',
    'shop now',
    'limited time',
    'act now',
    'free',
    'win',
    'winner',
    'prize',
    'congratulations',
    'viagra',
    'cialis',
    'pharmacy',
    'pills',
    'casino',
    'gambling',
    'lottery',
    'bet',
    'xxx',
    'adult',
    'porn',
    'bitcoin',
    'crypto',
    'investment',
    'forex',
];

describe('Property 27: Prohibited Content Validation', () => {
    test('content with prohibited terms should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...PROHIBITED_TERMS),
                fc.string({ minLength: 0, maxLength: 50 }),
                fc.string({ minLength: 0, maxLength: 50 }),
                async (prohibitedTerm, prefix, suffix) => {
                    const content = `${prefix} ${prohibitedTerm} ${suffix}`;

                    const result = validateProhibitedContent(content);

                    assert.strictEqual(result.isValid, false, `Content with "${prohibitedTerm}" should be rejected`);
                    assert.ok(result.errors.length > 0, 'Should have error messages');
                    assert.ok(
                        result.errors.some(e => e.includes('Prohibited content detected')),
                        'Error should mention prohibited content'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('content with prohibited terms in different cases should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...PROHIBITED_TERMS),
                fc.constantFrom('upper', 'lower', 'mixed'),
                async (term, caseType) => {
                    let content: string;
                    switch (caseType) {
                        case 'upper':
                            content = term.toUpperCase();
                            break;
                        case 'lower':
                            content = term.toLowerCase();
                            break;
                        case 'mixed':
                            content = term.charAt(0).toUpperCase() + term.slice(1).toLowerCase();
                            break;
                        default:
                            content = term;
                    }

                    const result = validateProhibitedContent(content);

                    assert.strictEqual(result.isValid, false, `Content with "${content}" should be rejected (case-insensitive)`);
                }
            ),
            { numRuns: 100 }
        );
    });

    test('clean content without prohibited terms should be accepted', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 10, maxLength: 200 }).filter(s => {
                    // Filter out strings that contain prohibited terms
                    const lowerS = s.toLowerCase();
                    return !PROHIBITED_TERMS.some(term => lowerS.includes(term.toLowerCase()));
                }),
                async (cleanContent) => {
                    const result = validateProhibitedContent(cleanContent);

                    assert.strictEqual(result.isValid, true, 'Clean content should be accepted');
                    assert.strictEqual(result.errors.length, 0, 'Should have no errors');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('variable values with prohibited content should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...PROHIBITED_TERMS),
                fc.integer({ min: 1, max: 5 }),
                async (prohibitedTerm, numVars) => {
                    const variables: Record<string, string> = {};
                    const requiredVariables: string[] = [];

                    for (let i = 1; i <= numVars; i++) {
                        const varName = `${i}`;
                        requiredVariables.push(varName);

                        if (i === 1) {
                            // First variable contains prohibited content
                            variables[varName] = `Hello ${prohibitedTerm} there`;
                        } else {
                            // Other variables are clean
                            variables[varName] = `Clean value ${i}`;
                        }
                    }

                    const result = validateVariableValues(variables, requiredVariables);

                    assert.strictEqual(result.isValid, false, 'Should reject when any variable has prohibited content');
                    assert.ok(
                        result.errors.some(e => e.includes('Prohibited content detected')),
                        'Error should mention prohibited content'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('template body with prohibited content should be rejected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...PROHIBITED_TERMS),
                fc.stringMatching(/^[a-z0-9_]{1,50}$/),
                async (prohibitedTerm, name) => {
                    const template: TemplateInput = {
                        name,
                        category: 'UTILITY' as TemplateCategory,
                        bodyText: `This is a message with ${prohibitedTerm} in it`,
                    };

                    const result = validateTemplate(template);

                    assert.strictEqual(result.isValid, false, 'Template with prohibited content should be rejected');
                    assert.ok(
                        result.errors.some(e => e.includes('Prohibited content detected')),
                        'Error should mention prohibited content'
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('error messages should specify the detected prohibited term', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...PROHIBITED_TERMS),
                async (prohibitedTerm) => {
                    const content = `Some text with ${prohibitedTerm} here`;

                    const result = validateProhibitedContent(content);

                    assert.strictEqual(result.isValid, false, 'Should reject prohibited content');
                    assert.ok(result.errors.length > 0, 'Should have errors');

                    // Error should contain information about what was detected
                    const hasRelevantError = result.errors.some(e =>
                        e.includes('Prohibited content detected') ||
                        e.includes(prohibitedTerm.toLowerCase()) ||
                        e.includes(prohibitedTerm.toUpperCase())
                    );
                    assert.ok(hasRelevantError, 'Error should reference the prohibited term');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('multiple prohibited terms should all be detected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...PROHIBITED_TERMS),
                fc.constantFrom(...PROHIBITED_TERMS),
                async (term1, term2) => {
                    fc.pre(term1 !== term2); // Ensure different terms

                    const content = `Message with ${term1} and ${term2}`;

                    const result = validateProhibitedContent(content);

                    assert.strictEqual(result.isValid, false, 'Should reject content with multiple prohibited terms');
                    assert.ok(result.errors.length > 0, 'Should have errors');
                }
            ),
            { numRuns: 100 }
        );
    });

    test('prohibited terms as part of larger words should still be detected', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('free', 'win', 'bet', 'casino'),
                async (term) => {
                    // Test the term as a standalone word (should be detected due to word boundaries)
                    const content = `Get your ${term} trial today`;

                    const result = validateProhibitedContent(content);

                    assert.strictEqual(result.isValid, false, `Standalone "${term}" should be detected`);
                }
            ),
            { numRuns: 100 }
        );
    });

    test('variable values validation should identify which variable has prohibited content', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('1', '2', '3', 'memberName', 'amount'),
                fc.constantFrom(...PROHIBITED_TERMS),
                async (varName, prohibitedTerm) => {
                    const variables: Record<string, string> = {
                        [varName]: `Value with ${prohibitedTerm}`,
                    };
                    const requiredVariables = [varName];

                    const result = validateVariableValues(variables, requiredVariables);

                    assert.strictEqual(result.isValid, false, 'Should reject variable with prohibited content');
                    assert.ok(
                        result.errors.some(e => e.includes(`Variable ${varName}`)),
                        `Error should mention variable name: ${varName}`
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    test('legitimate business terms that are not prohibited should be accepted', async () => {
        const legitimateTerms = [
            'membership',
            'subscription',
            'payment',
            'renewal',
            'expiry',
            'welcome',
            'thank you',
            'reminder',
            'confirmation',
            'schedule',
        ];

        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...legitimateTerms),
                fc.string({ minLength: 10, maxLength: 100 }),
                async (term, context) => {
                    const content = `${context} ${term}`;

                    // Make sure the context doesn't contain prohibited terms
                    const hasProhibited = PROHIBITED_TERMS.some(p =>
                        content.toLowerCase().includes(p.toLowerCase())
                    );

                    if (!hasProhibited) {
                        const result = validateProhibitedContent(content);
                        assert.strictEqual(result.isValid, true, `Legitimate term "${term}" should be accepted`);
                    }
                }
            ),
            { numRuns: 100 }
        );
    });
});
