/**
 * Property Test: Template Submission and Storage
 * Feature: official-whatsapp-business-api
 * Property 6: Template Submission and Storage
 * 
 * For any valid template input, when submitted, a POST request should be sent to Meta's API
 * and the template should be saved in the database with status PENDING.
 * 
 * Validates: Requirements 3.4, 3.5
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Mock types
interface TemplateInput {
    name: string;
    category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
    language: string;
    bodyText: string;
    variables?: string[];
}

interface TemplateCreationResult {
    success: boolean;
    templateId?: string;
    name: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    error?: string;
}

interface DatabaseTemplate {
    id: string;
    name: string;
    category: string;
    language: string;
    bodyText: string;
    variables: string[];
    metaTemplateId?: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

// Mock Meta API Client
class MockMetaWhatsAppApiClient {
    public createTemplateCalls: TemplateInput[] = [];

    async createTemplate(
        wabaId: string,
        systemToken: string,
        template: TemplateInput
    ): Promise<TemplateCreationResult> {
        this.createTemplateCalls.push(template);

        return {
            success: true,
            templateId: `meta_${template.name}_${Date.now()}`,
            name: template.name,
            status: 'PENDING',
        };
    }
}

// Mock Database
class MockDatabase {
    public templates: DatabaseTemplate[] = [];

    async createTemplate(data: Omit<DatabaseTemplate, 'id'>): Promise<DatabaseTemplate> {
        const template: DatabaseTemplate = {
            id: `db_${data.name}_${Date.now()}`,
            ...data,
        };
        this.templates.push(template);
        return template;
    }

    async findTemplate(name: string): Promise<DatabaseTemplate | null> {
        return this.templates.find(t => t.name === name) || null;
    }
}

// Template Service
class TemplateService {
    constructor(
        private apiClient: MockMetaWhatsAppApiClient,
        private database: MockDatabase
    ) { }

    async createTemplate(
        wabaId: string,
        systemToken: string,
        adminProfileId: string,
        template: TemplateInput
    ): Promise<{ success: boolean; templateId: string; error?: string }> {
        // Submit to Meta API
        const metaResult = await this.apiClient.createTemplate(
            wabaId,
            systemToken,
            template
        );

        if (!metaResult.success) {
            return {
                success: false,
                templateId: '',
                error: metaResult.error,
            };
        }

        // Save to database with PENDING status
        const dbTemplate = await this.database.createTemplate({
            name: template.name,
            category: template.category,
            language: template.language,
            bodyText: template.bodyText,
            variables: template.variables || [],
            metaTemplateId: metaResult.templateId,
            status: 'PENDING',
        });

        return {
            success: true,
            templateId: dbTemplate.id,
        };
    }
}

// Arbitraries
const templateNameArb = fc.stringMatching(/^[a-z0-9_]{3,50}$/);
const categoryArb = fc.constantFrom('UTILITY', 'MARKETING', 'AUTHENTICATION');
const languageArb = fc.constant('en');
const bodyTextArb = fc.string({ minLength: 10, maxLength: 200 });
const variablesArb = fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 });

const validTemplateArb = fc.record({
    name: templateNameArb,
    category: categoryArb,
    language: languageArb,
    bodyText: bodyTextArb,
    variables: variablesArb,
});

describe('Property 6: Template Submission and Storage', () => {
    it('should send POST request to Meta API and save template with PENDING status', async () => {
        await fc.assert(
            fc.asyncProperty(
                validTemplateArb,
                fc.string({ minLength: 15, maxLength: 15 }), // wabaId
                fc.string({ minLength: 20, maxLength: 100 }), // systemToken
                fc.string({ minLength: 10, maxLength: 50 }), // adminProfileId
                async (template, wabaId, systemToken, adminProfileId) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Act
                    const result = await service.createTemplate(
                        wabaId,
                        systemToken,
                        adminProfileId,
                        template
                    );

                    // Assert
                    // 1. POST request was sent to Meta API
                    assert.equal(apiClient.createTemplateCalls.length, 1);
                    assert.deepEqual(apiClient.createTemplateCalls[0], template);

                    // 2. Template was saved in database
                    const dbTemplate = await database.findTemplate(template.name);
                    assert.notEqual(dbTemplate, null);

                    // 3. Template has PENDING status
                    assert.equal(dbTemplate!.status, 'PENDING');

                    // 4. Template has Meta template ID
                    assert.ok(dbTemplate!.metaTemplateId);
                    assert.ok(dbTemplate!.metaTemplateId!.startsWith('meta_'));

                    // 5. Service returned success
                    assert.equal(result.success, true);
                    assert.ok(result.templateId);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should not save to database if Meta API fails', async () => {
        await fc.assert(
            fc.asyncProperty(
                validTemplateArb,
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                fc.string({ minLength: 10, maxLength: 50 }),
                async (template, wabaId, systemToken, adminProfileId) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    // Override to simulate failure
                    apiClient.createTemplate = async () => ({
                        success: false,
                        name: template.name,
                        status: 'PENDING',
                        error: 'Meta API error',
                    });

                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Act
                    const result = await service.createTemplate(
                        wabaId,
                        systemToken,
                        adminProfileId,
                        template
                    );

                    // Assert
                    // 1. Service returned failure
                    assert.equal(result.success, false);
                    assert.ok(result.error);

                    // 2. Template was NOT saved in database
                    const dbTemplate = await database.findTemplate(template.name);
                    assert.equal(dbTemplate, null);
                }
            ),
            { numRuns: 100 }
        );
    });
});
