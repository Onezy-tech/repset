/**
 * Property Test: Template Edit Creates New
 * Feature: official-whatsapp-business-api
 * Property 34: Template Edit Creates New
 * 
 * For any template edit operation, a new template should be created and submitted to Meta
 * rather than modifying the existing template.
 * 
 * Validates: Requirements 14.2
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Mock types
interface Template {
    id: string;
    name: string;
    category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
    bodyText: string;
    variables: string[];
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

interface TemplateCreationResult {
    success: boolean;
    templateId?: string;
    name: string;
    status: 'PENDING';
}

// Mock Meta API Client
class MockMetaWhatsAppApiClient {
    public createTemplateCalls: Array<{ name: string; bodyText: string }> = [];

    async createTemplate(
        wabaId: string,
        systemToken: string,
        template: { name: string; category: string; bodyText: string; variables?: string[] }
    ): Promise<TemplateCreationResult> {
        this.createTemplateCalls.push({
            name: template.name,
            bodyText: template.bodyText,
        });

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
    public templates: Template[] = [];

    async createTemplate(data: Omit<Template, 'id'>): Promise<Template> {
        const template: Template = {
            id: `template_${Date.now()}_${Math.random()}`,
            ...data,
        };
        this.templates.push(template);
        return template;
    }

    async findTemplate(id: string): Promise<Template | null> {
        return this.templates.find(t => t.id === id) || null;
    }

    async findTemplateByName(name: string): Promise<Template | null> {
        return this.templates.find(t => t.name === name) || null;
    }

    async getAllTemplates(): Promise<Template[]> {
        return [...this.templates];
    }
}

// Template Service
class TemplateService {
    constructor(
        private apiClient: MockMetaWhatsAppApiClient,
        private database: MockDatabase
    ) { }

    async editTemplate(
        wabaId: string,
        systemToken: string,
        templateId: string,
        newName: string,
        newBodyText: string,
        newVariables: string[]
    ): Promise<{ success: boolean; newTemplateId: string; originalTemplateId: string }> {
        // Get original template
        const originalTemplate = await this.database.findTemplate(templateId);
        if (!originalTemplate) {
            throw new Error('Template not found');
        }

        // Create new template via Meta API
        const metaResult = await this.apiClient.createTemplate(
            wabaId,
            systemToken,
            {
                name: newName,
                category: originalTemplate.category,
                bodyText: newBodyText,
                variables: newVariables,
            }
        );

        if (!metaResult.success) {
            throw new Error('Failed to create new template in Meta');
        }

        // Create new template in database
        const newTemplate = await this.database.createTemplate({
            name: newName,
            category: originalTemplate.category,
            bodyText: newBodyText,
            variables: newVariables,
            status: 'PENDING',
        });

        return {
            success: true,
            newTemplateId: newTemplate.id,
            originalTemplateId: originalTemplate.id,
        };
    }
}

// Arbitraries
const templateNameArb = fc.stringMatching(/^[a-z0-9_]{3,50}$/);
const categoryArb = fc.constantFrom('UTILITY', 'MARKETING', 'AUTHENTICATION');
const bodyTextArb = fc.string({ minLength: 10, maxLength: 200 });
const variablesArb = fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 });
const statusArb = fc.constantFrom('PENDING', 'APPROVED', 'REJECTED');

describe('Property 34: Template Edit Creates New', () => {
    it('should create a new template instead of modifying the original', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                templateNameArb,
                categoryArb,
                bodyTextArb,
                bodyTextArb,
                variablesArb,
                variablesArb,
                statusArb,
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (
                    originalName,
                    newName,
                    category,
                    originalBodyText,
                    newBodyText,
                    originalVariables,
                    newVariables,
                    originalStatus,
                    wabaId,
                    systemToken
                ) => {
                    // Ensure names are different
                    fc.pre(originalName !== newName);

                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Create original template
                    const originalTemplate = await database.createTemplate({
                        name: originalName,
                        category,
                        bodyText: originalBodyText,
                        variables: originalVariables,
                        status: originalStatus,
                    });

                    const originalTemplateCount = (await database.getAllTemplates()).length;

                    // Act
                    const result = await service.editTemplate(
                        wabaId,
                        systemToken,
                        originalTemplate.id,
                        newName,
                        newBodyText,
                        newVariables
                    );

                    // Assert
                    // 1. A new template was created (not modified)
                    const allTemplates = await database.getAllTemplates();
                    assert.equal(allTemplates.length, originalTemplateCount + 1);

                    // 2. Original template still exists and is unchanged
                    const originalStillExists = await database.findTemplate(originalTemplate.id);
                    assert.notEqual(originalStillExists, null);
                    assert.equal(originalStillExists!.name, originalName);
                    assert.equal(originalStillExists!.bodyText, originalBodyText);
                    assert.deepEqual(originalStillExists!.variables, originalVariables);
                    assert.equal(originalStillExists!.status, originalStatus);

                    // 3. New template was created with new data
                    const newTemplate = await database.findTemplate(result.newTemplateId);
                    assert.notEqual(newTemplate, null);
                    assert.equal(newTemplate!.name, newName);
                    assert.equal(newTemplate!.bodyText, newBodyText);
                    assert.deepEqual(newTemplate!.variables, newVariables);

                    // 4. New template has PENDING status
                    assert.equal(newTemplate!.status, 'PENDING');

                    // 5. New template has different ID
                    assert.notEqual(newTemplate!.id, originalTemplate.id);

                    // 6. Meta API was called to create new template
                    assert.equal(apiClient.createTemplateCalls.length, 1);
                    assert.equal(apiClient.createTemplateCalls[0]!.name, newName);
                    assert.equal(apiClient.createTemplateCalls[0]!.bodyText, newBodyText);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should preserve original template category when editing', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                templateNameArb,
                categoryArb,
                bodyTextArb,
                bodyTextArb,
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (originalName, newName, category, originalBodyText, newBodyText, wabaId, systemToken) => {
                    fc.pre(originalName !== newName);

                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Create original template
                    const originalTemplate = await database.createTemplate({
                        name: originalName,
                        category,
                        bodyText: originalBodyText,
                        variables: [],
                        status: 'APPROVED',
                    });

                    // Act
                    const result = await service.editTemplate(
                        wabaId,
                        systemToken,
                        originalTemplate.id,
                        newName,
                        newBodyText,
                        []
                    );

                    // Assert
                    const newTemplate = await database.findTemplate(result.newTemplateId);
                    assert.equal(newTemplate!.category, category);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should allow editing approved templates without affecting original', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                templateNameArb,
                categoryArb,
                bodyTextArb,
                bodyTextArb,
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (originalName, newName, category, originalBodyText, newBodyText, wabaId, systemToken) => {
                    fc.pre(originalName !== newName);

                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Create APPROVED template
                    const originalTemplate = await database.createTemplate({
                        name: originalName,
                        category,
                        bodyText: originalBodyText,
                        variables: [],
                        status: 'APPROVED',
                    });

                    // Act
                    await service.editTemplate(
                        wabaId,
                        systemToken,
                        originalTemplate.id,
                        newName,
                        newBodyText,
                        []
                    );

                    // Assert
                    // Original APPROVED template still exists and is unchanged
                    const originalStillExists = await database.findTemplate(originalTemplate.id);
                    assert.equal(originalStillExists!.status, 'APPROVED');
                    assert.equal(originalStillExists!.bodyText, originalBodyText);
                }
            ),
            { numRuns: 100 }
        );
    });
});
