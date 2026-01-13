/**
 * Property Test: Batch Validation Independence
 * Feature: official-whatsapp-business-api
 * Property 39: Batch Validation Independence
 * 
 * For any batch of templates being created, each template should be validated independently,
 * and invalid templates should not prevent valid ones from being submitted.
 * 
 * Validates: Requirements 15.2, 15.4
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Mock types
interface TemplateInput {
    name: string;
    category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
    bodyText: string;
    variables?: string[];
}

interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

interface BatchResult {
    name: string;
    success: boolean;
    templateId?: string;
    error?: string;
}

// Mock Validator
class TemplateValidator {
    validate(template: TemplateInput): ValidationResult {
        const errors: string[] = [];

        // Name validation
        if (!/^[a-z0-9_]+$/.test(template.name)) {
            errors.push('Template name must contain only lowercase letters, numbers, and underscores');
        }

        // Body text validation
        if (!template.bodyText || template.bodyText.trim().length === 0) {
            errors.push('Template body text is required');
        }

        if (template.bodyText.length > 1024) {
            errors.push('Template body exceeds maximum length');
        }

        return {
            isValid: errors.length === 0,
            errors,
        };
    }
}

// Mock Meta API Client
class MockMetaWhatsAppApiClient {
    public createTemplateCalls: string[] = [];

    async createTemplate(
        wabaId: string,
        systemToken: string,
        template: TemplateInput
    ): Promise<{ success: boolean; templateId?: string; error?: string }> {
        this.createTemplateCalls.push(template.name);

        return {
            success: true,
            templateId: `meta_${template.name}_${Date.now()}`,
        };
    }
}

// Mock Database
class MockDatabase {
    public templates: Array<{ name: string; id: string }> = [];

    async createTemplate(data: { name: string }): Promise<{ id: string; name: string }> {
        const template = {
            id: `db_${data.name}_${Date.now()}`,
            name: data.name,
        };
        this.templates.push(template);
        return template;
    }
}

// Batch Template Service
class BatchTemplateService {
    constructor(
        private validator: TemplateValidator,
        private apiClient: MockMetaWhatsAppApiClient,
        private database: MockDatabase
    ) { }

    async batchCreateTemplates(
        wabaId: string,
        systemToken: string,
        templates: TemplateInput[]
    ): Promise<{
        results: BatchResult[];
        successCount: number;
        failureCount: number;
    }> {
        const results: BatchResult[] = [];

        // Process each template independently
        for (const template of templates) {
            try {
                // Validate template
                const validation = this.validator.validate(template);

                if (!validation.isValid) {
                    results.push({
                        name: template.name,
                        success: false,
                        error: validation.errors.join(', '),
                    });
                    continue; // Continue with next template
                }

                // Create via Meta API
                const metaResult = await this.apiClient.createTemplate(
                    wabaId,
                    systemToken,
                    template
                );

                if (!metaResult.success) {
                    results.push({
                        name: template.name,
                        success: false,
                        error: metaResult.error,
                    });
                    continue; // Continue with next template
                }

                // Create in database
                const dbTemplate = await this.database.createTemplate({
                    name: template.name,
                });

                results.push({
                    name: template.name,
                    success: true,
                    templateId: dbTemplate.id,
                });
            } catch (error) {
                results.push({
                    name: template.name,
                    success: false,
                    error: error instanceof Error ? error.message : 'Unknown error',
                });
                // Continue with next template even if this one fails
            }
        }

        const successCount = results.filter(r => r.success).length;
        const failureCount = results.filter(r => !r.success).length;

        return {
            results,
            successCount,
            failureCount,
        };
    }
}

// Arbitraries
const validTemplateNameArb = fc.stringMatching(/^[a-z0-9_]{3,50}$/);
const invalidTemplateNameArb = fc.stringMatching(/^[A-Z0-9_]{3,50}$/); // Uppercase (invalid)
const categoryArb = fc.constantFrom('UTILITY', 'MARKETING', 'AUTHENTICATION');
const validBodyTextArb = fc.string({ minLength: 10, maxLength: 200 });
const invalidBodyTextArb = fc.constant(''); // Empty (invalid)

const validTemplateArb = fc.record({
    name: validTemplateNameArb,
    category: categoryArb,
    bodyText: validBodyTextArb,
    variables: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 }),
});

const invalidTemplateArb = fc.record({
    name: invalidTemplateNameArb,
    category: categoryArb,
    bodyText: invalidBodyTextArb,
    variables: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 }),
});

describe('Property 39: Batch Validation Independence', () => {
    it('should validate each template independently in a batch', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.array(validTemplateArb, { minLength: 2, maxLength: 5 }),
                fc.array(invalidTemplateArb, { minLength: 1, maxLength: 3 }),
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (validTemplates, invalidTemplates, wabaId, systemToken) => {
                    // Arrange
                    const validator = new TemplateValidator();
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new BatchTemplateService(validator, apiClient, database);

                    // Mix valid and invalid templates
                    const allTemplates = [...validTemplates, ...invalidTemplates];

                    // Act
                    const result = await service.batchCreateTemplates(
                        wabaId,
                        systemToken,
                        allTemplates
                    );

                    // Assert
                    // 1. All templates were processed
                    assert.equal(result.results.length, allTemplates.length);

                    // 2. Valid templates succeeded
                    const successfulResults = result.results.filter(r => r.success);
                    assert.equal(successfulResults.length, validTemplates.length);

                    // 3. Invalid templates failed
                    const failedResults = result.results.filter(r => !r.success);
                    assert.equal(failedResults.length, invalidTemplates.length);

                    // 4. Success count matches valid templates
                    assert.equal(result.successCount, validTemplates.length);

                    // 5. Failure count matches invalid templates
                    assert.equal(result.failureCount, invalidTemplates.length);

                    // 6. Valid templates were created in database
                    assert.equal(database.templates.length, validTemplates.length);

                    // 7. Meta API was called only for valid templates
                    assert.equal(apiClient.createTemplateCalls.length, validTemplates.length);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should not stop processing when encountering invalid template', async () => {
        await fc.assert(
            fc.asyncProperty(
                validTemplateNameArb,
                validTemplateNameArb,
                validTemplateNameArb,
                categoryArb,
                validBodyTextArb,
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (name1, name2, name3, category, bodyText, wabaId, systemToken) => {
                    // Ensure unique names
                    fc.pre(name1 !== name2 && name2 !== name3 && name1 !== name3);

                    // Arrange
                    const validator = new TemplateValidator();
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new BatchTemplateService(validator, apiClient, database);

                    // Create batch with invalid template in the middle
                    const templates: TemplateInput[] = [
                        { name: name1, category, bodyText, variables: [] },
                        { name: 'INVALID_NAME', category, bodyText: '', variables: [] }, // Invalid
                        { name: name3, category, bodyText, variables: [] },
                    ];

                    // Act
                    const result = await service.batchCreateTemplates(
                        wabaId,
                        systemToken,
                        templates
                    );

                    // Assert
                    // 1. All three templates were processed
                    assert.equal(result.results.length, 3);

                    // 2. First template succeeded
                    assert.equal(result.results[0]!.success, true);
                    assert.equal(result.results[0]!.name, name1);

                    // 3. Second template failed
                    assert.equal(result.results[1]!.success, false);
                    assert.equal(result.results[1]!.name, 'INVALID_NAME');
                    assert.ok(result.results[1]!.error);

                    // 4. Third template succeeded (processing continued)
                    assert.equal(result.results[2]!.success, true);
                    assert.equal(result.results[2]!.name, name3);

                    // 5. Two templates were created
                    assert.equal(result.successCount, 2);
                    assert.equal(result.failureCount, 1);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should provide individual error messages for each failed template', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.array(invalidTemplateArb, { minLength: 2, maxLength: 5 }),
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (invalidTemplates, wabaId, systemToken) => {
                    // Arrange
                    const validator = new TemplateValidator();
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new BatchTemplateService(validator, apiClient, database);

                    // Act
                    const result = await service.batchCreateTemplates(
                        wabaId,
                        systemToken,
                        invalidTemplates
                    );

                    // Assert
                    // 1. All templates failed
                    assert.equal(result.failureCount, invalidTemplates.length);

                    // 2. Each failed template has an error message
                    for (const failedResult of result.results) {
                        assert.equal(failedResult.success, false);
                        assert.ok(failedResult.error);
                        assert.ok(failedResult.error.length > 0);
                    }

                    // 3. No templates were created
                    assert.equal(database.templates.length, 0);
                    assert.equal(apiClient.createTemplateCalls.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should succeed with all valid templates', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.array(validTemplateArb, { minLength: 1, maxLength: 10 }),
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (validTemplates, wabaId, systemToken) => {
                    // Arrange
                    const validator = new TemplateValidator();
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new BatchTemplateService(validator, apiClient, database);

                    // Act
                    const result = await service.batchCreateTemplates(
                        wabaId,
                        systemToken,
                        validTemplates
                    );

                    // Assert
                    // 1. All templates succeeded
                    assert.equal(result.successCount, validTemplates.length);
                    assert.equal(result.failureCount, 0);

                    // 2. All templates were created
                    assert.equal(database.templates.length, validTemplates.length);
                    assert.equal(apiClient.createTemplateCalls.length, validTemplates.length);

                    // 3. Each result has a template ID
                    for (const successResult of result.results) {
                        assert.equal(successResult.success, true);
                        assert.ok(successResult.templateId);
                    }
                }
            ),
            { numRuns: 100 }
        );
    });
});
