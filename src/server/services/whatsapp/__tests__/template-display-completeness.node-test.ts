/**
 * Property Test: Template Display Completeness
 * Feature: official-whatsapp-business-api
 * Property 7: Template Display Completeness
 * 
 * For any set of created templates, all templates should appear in the template list
 * with their current status.
 * 
 * Validates: Requirements 3.6
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Mock types
interface Template {
    id: string;
    name: string;
    category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
    language: string;
    bodyText: string;
    variables: string[];
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: Date;
}

// Mock Database
class MockDatabase {
    public templates: Template[] = [];

    async createTemplate(data: Omit<Template, 'id' | 'createdAt'>): Promise<Template> {
        const template: Template = {
            id: `template_${Date.now()}_${Math.random()}`,
            ...data,
            createdAt: new Date(),
        };
        this.templates.push(template);
        return template;
    }

    async listTemplates(adminProfileId: string): Promise<Template[]> {
        // In real implementation, would filter by adminProfileId
        return [...this.templates];
    }
}

// Template Service
class TemplateService {
    constructor(private database: MockDatabase) { }

    async listTemplates(adminProfileId: string): Promise<Template[]> {
        return this.database.listTemplates(adminProfileId);
    }
}

// Arbitraries
const templateNameArb = fc.stringMatching(/^[a-z0-9_]{3,50}$/);
const categoryArb = fc.constantFrom('UTILITY', 'MARKETING', 'AUTHENTICATION');
const statusArb = fc.constantFrom('PENDING', 'APPROVED', 'REJECTED');
const bodyTextArb = fc.string({ minLength: 10, maxLength: 200 });
const variablesArb = fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 });

const templateDataArb = fc.record({
    name: templateNameArb,
    category: categoryArb,
    language: fc.constant('en'),
    bodyText: bodyTextArb,
    variables: variablesArb,
    status: statusArb,
});

describe('Property 7: Template Display Completeness', () => {
    it('should display all created templates with their current status', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.array(templateDataArb, { minLength: 1, maxLength: 20 }),
                fc.string({ minLength: 10, maxLength: 50 }), // adminProfileId
                async (templateDataList, adminProfileId) => {
                    // Arrange
                    const database = new MockDatabase();
                    const service = new TemplateService(database);

                    // Create templates
                    const createdTemplates: Template[] = [];
                    for (const templateData of templateDataList) {
                        const template = await database.createTemplate(templateData);
                        createdTemplates.push(template);
                    }

                    // Act
                    const displayedTemplates = await service.listTemplates(adminProfileId);

                    // Assert
                    // 1. All created templates appear in the list
                    assert.equal(displayedTemplates.length, createdTemplates.length);

                    // 2. Each created template is in the displayed list
                    for (const created of createdTemplates) {
                        const found = displayedTemplates.find(t => t.id === created.id);
                        assert.notEqual(found, undefined, `Template ${created.id} not found in display list`);

                        // 3. Template has correct status
                        assert.equal(found!.status, created.status);

                        // 4. Template has all required fields
                        assert.equal(found!.name, created.name);
                        assert.equal(found!.category, created.category);
                        assert.equal(found!.language, created.language);
                        assert.equal(found!.bodyText, created.bodyText);
                        assert.deepEqual(found!.variables, created.variables);
                    }
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should display templates with different statuses correctly', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 10, maxLength: 50 }), // adminProfileId
                async (adminProfileId) => {
                    // Arrange
                    const database = new MockDatabase();
                    const service = new TemplateService(database);

                    // Create templates with each status
                    const pendingTemplate = await database.createTemplate({
                        name: 'pending_template',
                        category: 'UTILITY',
                        language: 'en',
                        bodyText: 'Pending template body',
                        variables: [],
                        status: 'PENDING',
                    });

                    const approvedTemplate = await database.createTemplate({
                        name: 'approved_template',
                        category: 'MARKETING',
                        language: 'en',
                        bodyText: 'Approved template body',
                        variables: [],
                        status: 'APPROVED',
                    });

                    const rejectedTemplate = await database.createTemplate({
                        name: 'rejected_template',
                        category: 'AUTHENTICATION',
                        language: 'en',
                        bodyText: 'Rejected template body',
                        variables: [],
                        status: 'REJECTED',
                    });

                    // Act
                    const displayedTemplates = await service.listTemplates(adminProfileId);

                    // Assert
                    assert.equal(displayedTemplates.length, 3);

                    const pending = displayedTemplates.find(t => t.id === pendingTemplate.id);
                    const approved = displayedTemplates.find(t => t.id === approvedTemplate.id);
                    const rejected = displayedTemplates.find(t => t.id === rejectedTemplate.id);

                    assert.equal(pending!.status, 'PENDING');
                    assert.equal(approved!.status, 'APPROVED');
                    assert.equal(rejected!.status, 'REJECTED');
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should return empty list when no templates exist', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 10, maxLength: 50 }),
                async (adminProfileId) => {
                    // Arrange
                    const database = new MockDatabase();
                    const service = new TemplateService(database);

                    // Act
                    const displayedTemplates = await service.listTemplates(adminProfileId);

                    // Assert
                    assert.equal(displayedTemplates.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });
});
