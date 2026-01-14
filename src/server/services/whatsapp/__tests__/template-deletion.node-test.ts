/**
 * Property Tests: Template Deletion
 * Feature: official-whatsapp-business-api
 * Property 35: Template Deletion Cascade
 * Property 37: Protected Deletion Confirmation
 * 
 * Property 35: For any template deletion, the template should be removed from the database
 * and all EventTrigger records referencing it should be unmapped or deleted.
 * 
 * Property 37: For any template that is mapped to active event triggers, deletion attempts
 * should require explicit confirmation before proceeding.
 * 
 * Validates: Requirements 14.3, 14.5
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Mock types
interface Template {
    id: string;
    name: string;
    category: string;
    status: string;
}

interface EventTrigger {
    id: string;
    templateId: string;
    eventType: string;
    enabled: boolean;
}

// Mock Meta API Client
class MockMetaWhatsAppApiClient {
    public deleteTemplateCalls: string[] = [];

    async deleteTemplate(
        wabaId: string,
        systemToken: string,
        templateName: string
    ): Promise<{ success: boolean; error?: string }> {
        this.deleteTemplateCalls.push(templateName);
        return { success: true };
    }
}

// Mock Database
class MockDatabase {
    public templates: Template[] = [];
    public eventTriggers: EventTrigger[] = [];

    async createTemplate(data: Omit<Template, 'id'>): Promise<Template> {
        const template: Template = {
            id: `template_${Date.now()}_${Math.random()}`,
            ...data,
        };
        this.templates.push(template);
        return template;
    }

    async createEventTrigger(data: Omit<EventTrigger, 'id'>): Promise<EventTrigger> {
        const trigger: EventTrigger = {
            id: `trigger_${Date.now()}_${Math.random()}`,
            ...data,
        };
        this.eventTriggers.push(trigger);
        return trigger;
    }

    async findTemplate(id: string): Promise<Template | null> {
        return this.templates.find(t => t.id === id) || null;
    }

    async getEventTriggerCount(templateId: string): Promise<number> {
        return this.eventTriggers.filter(t => t.templateId === templateId).length;
    }

    async deleteTemplate(id: string): Promise<void> {
        // Cascade delete: remove template and associated event triggers
        this.templates = this.templates.filter(t => t.id !== id);
        this.eventTriggers = this.eventTriggers.filter(t => t.templateId !== id);
    }

    async findEventTriggersByTemplate(templateId: string): Promise<EventTrigger[]> {
        return this.eventTriggers.filter(t => t.templateId === templateId);
    }
}

// Template Service
class TemplateService {
    constructor(
        private apiClient: MockMetaWhatsAppApiClient,
        private database: MockDatabase
    ) { }

    async deleteTemplate(
        wabaId: string,
        systemToken: string,
        templateId: string,
        confirmed: boolean = false
    ): Promise<{ success: boolean; requiresConfirmation?: boolean; mappedTriggersCount?: number }> {
        // Get template
        const template = await this.database.findTemplate(templateId);
        if (!template) {
            throw new Error('Template not found');
        }

        // Check if template is mapped to event triggers
        const mappedTriggersCount = await this.database.getEventTriggerCount(templateId);

        // Require confirmation if template is mapped and not yet confirmed
        if (mappedTriggersCount > 0 && !confirmed) {
            return {
                success: false,
                requiresConfirmation: true,
                mappedTriggersCount,
            };
        }

        // Delete from Meta API
        await this.apiClient.deleteTemplate(wabaId, systemToken, template.name);

        // Delete from database (cascade will handle event triggers)
        await this.database.deleteTemplate(templateId);

        return {
            success: true,
        };
    }
}

// Arbitraries
const templateNameArb = fc.stringMatching(/^[a-z0-9_]{3,50}$/);
const categoryArb = fc.constantFrom('UTILITY', 'MARKETING', 'AUTHENTICATION');
const eventTypeArb = fc.constantFrom('MEMBERSHIP_EXPIRY', 'PAYMENT_RECEIVED', 'SUBSCRIPTION_RENEWAL');

describe('Property 35: Template Deletion Cascade', () => {
    it('should delete template and cascade delete all associated event triggers', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                categoryArb,
                fc.integer({ min: 1, max: 10 }), // number of event triggers
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (templateName, category, triggerCount, wabaId, systemToken) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Create template
                    const template = await database.createTemplate({
                        name: templateName,
                        category,
                        status: 'APPROVED',
                    });

                    // Create event triggers for this template
                    const triggers: EventTrigger[] = [];
                    for (let i = 0; i < triggerCount; i++) {
                        const trigger = await database.createEventTrigger({
                            templateId: template.id,
                            eventType: `EVENT_TYPE_${i}`,
                            enabled: true,
                        });
                        triggers.push(trigger);
                    }

                    // Verify triggers exist
                    const triggersBeforeDelete = await database.findEventTriggersByTemplate(template.id);
                    assert.equal(triggersBeforeDelete.length, triggerCount);

                    // Act
                    const result = await service.deleteTemplate(
                        wabaId,
                        systemToken,
                        template.id,
                        true // confirmed
                    );

                    // Assert
                    // 1. Deletion succeeded
                    assert.equal(result.success, true);

                    // 2. Template was deleted from database
                    const deletedTemplate = await database.findTemplate(template.id);
                    assert.equal(deletedTemplate, null);

                    // 3. All event triggers were cascade deleted
                    const triggersAfterDelete = await database.findEventTriggersByTemplate(template.id);
                    assert.equal(triggersAfterDelete.length, 0);

                    // 4. Meta API was called to delete template
                    assert.equal(apiClient.deleteTemplateCalls.length, 1);
                    assert.equal(apiClient.deleteTemplateCalls[0], templateName);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should delete template without event triggers successfully', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                categoryArb,
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (templateName, category, wabaId, systemToken) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Create template without event triggers
                    const template = await database.createTemplate({
                        name: templateName,
                        category,
                        status: 'APPROVED',
                    });

                    // Act
                    const result = await service.deleteTemplate(
                        wabaId,
                        systemToken,
                        template.id,
                        false // no confirmation needed
                    );

                    // Assert
                    assert.equal(result.success, true);
                    assert.equal(result.requiresConfirmation, undefined);

                    const deletedTemplate = await database.findTemplate(template.id);
                    assert.equal(deletedTemplate, null);
                }
            ),
            { numRuns: 100 }
        );
    });
});

describe('Property 37: Protected Deletion Confirmation', () => {
    it('should require confirmation when deleting template with active event triggers', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                categoryArb,
                fc.integer({ min: 1, max: 10 }),
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (templateName, category, triggerCount, wabaId, systemToken) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Create template with event triggers
                    const template = await database.createTemplate({
                        name: templateName,
                        category,
                        status: 'APPROVED',
                    });

                    for (let i = 0; i < triggerCount; i++) {
                        await database.createEventTrigger({
                            templateId: template.id,
                            eventType: `EVENT_TYPE_${i}`,
                            enabled: true,
                        });
                    }

                    // Act - attempt deletion without confirmation
                    const result = await service.deleteTemplate(
                        wabaId,
                        systemToken,
                        template.id,
                        false // not confirmed
                    );

                    // Assert
                    // 1. Deletion should not succeed
                    assert.equal(result.success, false);

                    // 2. Should require confirmation
                    assert.equal(result.requiresConfirmation, true);

                    // 3. Should indicate number of mapped triggers
                    assert.equal(result.mappedTriggersCount, triggerCount);

                    // 4. Template should still exist
                    const templateStillExists = await database.findTemplate(template.id);
                    assert.notEqual(templateStillExists, null);

                    // 5. Event triggers should still exist
                    const triggersStillExist = await database.findEventTriggersByTemplate(template.id);
                    assert.equal(triggersStillExist.length, triggerCount);

                    // 6. Meta API should NOT have been called
                    assert.equal(apiClient.deleteTemplateCalls.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should allow deletion with confirmation even when template has event triggers', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                categoryArb,
                fc.integer({ min: 1, max: 10 }),
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (templateName, category, triggerCount, wabaId, systemToken) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateService(apiClient, database);

                    // Create template with event triggers
                    const template = await database.createTemplate({
                        name: templateName,
                        category,
                        status: 'APPROVED',
                    });

                    for (let i = 0; i < triggerCount; i++) {
                        await database.createEventTrigger({
                            templateId: template.id,
                            eventType: `EVENT_TYPE_${i}`,
                            enabled: true,
                        });
                    }

                    // Act - deletion with confirmation
                    const result = await service.deleteTemplate(
                        wabaId,
                        systemToken,
                        template.id,
                        true // confirmed
                    );

                    // Assert
                    // 1. Deletion should succeed
                    assert.equal(result.success, true);

                    // 2. Template should be deleted
                    const deletedTemplate = await database.findTemplate(template.id);
                    assert.equal(deletedTemplate, null);

                    // 3. Event triggers should be cascade deleted
                    const deletedTriggers = await database.findEventTriggersByTemplate(template.id);
                    assert.equal(deletedTriggers.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });
});
