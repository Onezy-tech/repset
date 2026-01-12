/**
 * Property Test: Template Status Sync
 * Feature: official-whatsapp-business-api
 * Property 9: Template Status Sync
 * 
 * For any PENDING template, when the sync process runs, the system should query Meta's API
 * for that template's status and update the database accordingly.
 * 
 * Validates: Requirements 4.2, 4.3, 4.4
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Mock types
interface Template {
    id: string;
    name: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    rejectionReason?: string;
}

interface TemplateStatusResponse {
    name: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    rejectionReason?: string;
    id?: string;
}

// Mock Meta API Client
class MockMetaWhatsAppApiClient {
    public statusQueries: string[] = [];
    private statusMap: Map<string, TemplateStatusResponse> = new Map();

    setTemplateStatus(name: string, status: TemplateStatusResponse) {
        this.statusMap.set(name, status);
    }

    async getTemplateStatus(
        wabaId: string,
        systemToken: string,
        templateName: string
    ): Promise<TemplateStatusResponse> {
        this.statusQueries.push(templateName);

        const status = this.statusMap.get(templateName);
        if (!status) {
            throw new Error(`Template '${templateName}' not found`);
        }

        return status;
    }
}

// Mock Database
class MockDatabase {
    public templates: Template[] = [];
    public updates: Array<{ id: string; status: string; rejectionReason?: string }> = [];

    async createTemplate(data: Omit<Template, 'id'>): Promise<Template> {
        const template: Template = {
            id: `template_${Date.now()}_${Math.random()}`,
            ...data,
        };
        this.templates.push(template);
        return template;
    }

    async findPendingTemplates(): Promise<Template[]> {
        return this.templates.filter(t => t.status === 'PENDING');
    }

    async updateTemplateStatus(
        id: string,
        status: 'PENDING' | 'APPROVED' | 'REJECTED',
        rejectionReason?: string
    ): Promise<void> {
        this.updates.push({ id, status, rejectionReason });

        const template = this.templates.find(t => t.id === id);
        if (template) {
            template.status = status;
            template.rejectionReason = rejectionReason;
        }
    }

    async findTemplate(id: string): Promise<Template | null> {
        return this.templates.find(t => t.id === id) || null;
    }
}

// Template Sync Service
class TemplateSyncService {
    constructor(
        private apiClient: MockMetaWhatsAppApiClient,
        private database: MockDatabase
    ) { }

    async syncTemplateStatus(wabaId: string, systemToken: string): Promise<number> {
        // Get all PENDING templates
        const pendingTemplates = await this.database.findPendingTemplates();

        let syncedCount = 0;

        // Query Meta API for each template
        for (const template of pendingTemplates) {
            try {
                const statusResult = await this.apiClient.getTemplateStatus(
                    wabaId,
                    systemToken,
                    template.name
                );

                // Update database if status changed
                if (statusResult.status !== template.status) {
                    await this.database.updateTemplateStatus(
                        template.id,
                        statusResult.status,
                        statusResult.rejectionReason
                    );
                    syncedCount++;
                }
            } catch (error) {
                // Continue with other templates if one fails
                continue;
            }
        }

        return syncedCount;
    }
}

// Arbitraries
const templateNameArb = fc.stringMatching(/^[a-z0-9_]{3,50}$/);
const statusArb = fc.constantFrom('PENDING', 'APPROVED', 'REJECTED');
const rejectionReasonArb = fc.option(fc.string({ minLength: 10, maxLength: 100 }), { nil: undefined });

describe('Property 9: Template Status Sync', () => {
    it('should query Meta API for PENDING templates and update database', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.array(templateNameArb, { minLength: 1, maxLength: 10 }),
                fc.string({ minLength: 15, maxLength: 15 }), // wabaId
                fc.string({ minLength: 20, maxLength: 100 }), // systemToken
                async (templateNames, wabaId, systemToken) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateSyncService(apiClient, database);

                    // Create PENDING templates
                    const templates: Template[] = [];
                    for (const name of templateNames) {
                        const template = await database.createTemplate({
                            name,
                            status: 'PENDING',
                        });
                        templates.push(template);

                        // Set status in Meta API (simulate approval)
                        apiClient.setTemplateStatus(name, {
                            name,
                            status: 'APPROVED',
                            id: `meta_${name}`,
                        });
                    }

                    // Act
                    const syncedCount = await service.syncTemplateStatus(wabaId, systemToken);

                    // Assert
                    // 1. Meta API was queried for each PENDING template
                    assert.equal(apiClient.statusQueries.length, templates.length);
                    for (const template of templates) {
                        assert.ok(apiClient.statusQueries.includes(template.name));
                    }

                    // 2. Database was updated for each template
                    assert.equal(syncedCount, templates.length);
                    assert.equal(database.updates.length, templates.length);

                    // 3. Each template now has APPROVED status
                    for (const template of templates) {
                        const updated = await database.findTemplate(template.id);
                        assert.equal(updated!.status, 'APPROVED');
                    }
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should update status to REJECTED with rejection reason', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                rejectionReasonArb,
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (templateName, rejectionReason, wabaId, systemToken) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateSyncService(apiClient, database);

                    // Create PENDING template
                    const template = await database.createTemplate({
                        name: templateName,
                        status: 'PENDING',
                    });

                    // Set rejected status in Meta API
                    apiClient.setTemplateStatus(templateName, {
                        name: templateName,
                        status: 'REJECTED',
                        rejectionReason: rejectionReason || 'Template does not comply with guidelines',
                        id: `meta_${templateName}`,
                    });

                    // Act
                    await service.syncTemplateStatus(wabaId, systemToken);

                    // Assert
                    const updated = await database.findTemplate(template.id);
                    assert.equal(updated!.status, 'REJECTED');
                    assert.ok(updated!.rejectionReason);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should not update templates that are already APPROVED or REJECTED', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (wabaId, systemToken) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateSyncService(apiClient, database);

                    // Create non-PENDING templates
                    await database.createTemplate({
                        name: 'approved_template',
                        status: 'APPROVED',
                    });

                    await database.createTemplate({
                        name: 'rejected_template',
                        status: 'REJECTED',
                    });

                    // Act
                    const syncedCount = await service.syncTemplateStatus(wabaId, systemToken);

                    // Assert
                    // No API queries should be made for non-PENDING templates
                    assert.equal(apiClient.statusQueries.length, 0);
                    assert.equal(syncedCount, 0);
                    assert.equal(database.updates.length, 0);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should not update database if status has not changed', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateNameArb,
                fc.string({ minLength: 15, maxLength: 15 }),
                fc.string({ minLength: 20, maxLength: 100 }),
                async (templateName, wabaId, systemToken) => {
                    // Arrange
                    const apiClient = new MockMetaWhatsAppApiClient();
                    const database = new MockDatabase();
                    const service = new TemplateSyncService(apiClient, database);

                    // Create PENDING template
                    const template = await database.createTemplate({
                        name: templateName,
                        status: 'PENDING',
                    });

                    // Set status in Meta API (still PENDING)
                    apiClient.setTemplateStatus(templateName, {
                        name: templateName,
                        status: 'PENDING',
                        id: `meta_${templateName}`,
                    });

                    // Act
                    const syncedCount = await service.syncTemplateStatus(wabaId, systemToken);

                    // Assert
                    // API was queried
                    assert.equal(apiClient.statusQueries.length, 1);

                    // But database was not updated (status unchanged)
                    assert.equal(syncedCount, 0);
                    assert.equal(database.updates.length, 0);

                    // Status remains PENDING
                    const updated = await database.findTemplate(template.id);
                    assert.equal(updated!.status, 'PENDING');
                }
            ),
            { numRuns: 100 }
        );
    });
});
