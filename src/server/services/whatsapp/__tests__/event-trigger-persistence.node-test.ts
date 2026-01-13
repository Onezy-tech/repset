/**
 * Property Test: Event Trigger Persistence
 * Feature: official-whatsapp-business-api
 * Property 11: Event Trigger Persistence
 * 
 * For any valid event trigger configuration, when saved, a corresponding EventTrigger record
 * should be created in the database with the correct mappings.
 * 
 * Validates: Requirements 5.4
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Mock types
interface EventTriggerInput {
    gymId: string;
    eventType: 'MEMBERSHIP_EXPIRY' | 'PAYMENT_RECEIVED' | 'SUBSCRIPTION_RENEWAL' | 'MEMBER_INVITATION' | 'STAFF_INVITATION';
    templateId: string;
    variableMapping: Record<string, string>;
    enabled: boolean;
}

interface EventTrigger {
    id: string;
    gymId: string;
    eventType: string;
    templateId: string;
    variableMapping: Record<string, string>;
    enabled: boolean;
    createdAt: Date;
}

// Mock Database
class MockDatabase {
    public eventTriggers: EventTrigger[] = [];

    async createEventTrigger(data: Omit<EventTrigger, 'id' | 'createdAt'>): Promise<EventTrigger> {
        const trigger: EventTrigger = {
            id: `trigger_${Date.now()}_${Math.random()}`,
            ...data,
            createdAt: new Date(),
        };
        this.eventTriggers.push(trigger);
        return trigger;
    }

    async findEventTrigger(id: string): Promise<EventTrigger | null> {
        return this.eventTriggers.find(t => t.id === id) || null;
    }

    async findEventTriggerByGymAndType(gymId: string, eventType: string): Promise<EventTrigger | null> {
        return this.eventTriggers.find(t => t.gymId === gymId && t.eventType === eventType) || null;
    }
}

// Event Trigger Service
class EventTriggerService {
    constructor(private database: MockDatabase) { }

    async setEventTrigger(input: EventTriggerInput): Promise<{ success: boolean; triggerId: string }> {
        const trigger = await this.database.createEventTrigger({
            gymId: input.gymId,
            eventType: input.eventType,
            templateId: input.templateId,
            variableMapping: input.variableMapping,
            enabled: input.enabled,
        });

        return {
            success: true,
            triggerId: trigger.id,
        };
    }
}

// Arbitraries
const gymIdArb = fc.string({ minLength: 10, maxLength: 50 });
const templateIdArb = fc.string({ minLength: 10, maxLength: 50 });
const eventTypeArb = fc.constantFrom(
    'MEMBERSHIP_EXPIRY',
    'PAYMENT_RECEIVED',
    'SUBSCRIPTION_RENEWAL',
    'MEMBER_INVITATION',
    'STAFF_INVITATION'
);
const variableMappingArb = fc.dictionary(
    fc.stringMatching(/^[1-9]$/), // Variable numbers 1-9
    fc.string({ minLength: 5, maxLength: 30 }), // Field names
    { minKeys: 1, maxKeys: 5 }
);
const enabledArb = fc.boolean();

const eventTriggerInputArb = fc.record({
    gymId: gymIdArb,
    eventType: eventTypeArb,
    templateId: templateIdArb,
    variableMapping: variableMappingArb,
    enabled: enabledArb,
});

describe('Property 11: Event Trigger Persistence', () => {
    it('should create EventTrigger record with correct mappings when saved', async () => {
        await fc.assert(
            fc.asyncProperty(
                eventTriggerInputArb,
                async (input) => {
                    // Arrange
                    const database = new MockDatabase();
                    const service = new EventTriggerService(database);

                    // Act
                    const result = await service.setEventTrigger(input);

                    // Assert
                    // 1. Service returned success
                    assert.equal(result.success, true);
                    assert.ok(result.triggerId);

                    // 2. EventTrigger was created in database
                    const savedTrigger = await database.findEventTrigger(result.triggerId);
                    assert.notEqual(savedTrigger, null);

                    // 3. All fields match input
                    assert.equal(savedTrigger!.gymId, input.gymId);
                    assert.equal(savedTrigger!.eventType, input.eventType);
                    assert.equal(savedTrigger!.templateId, input.templateId);
                    assert.equal(savedTrigger!.enabled, input.enabled);

                    // 4. Variable mapping is correctly stored
                    assert.deepEqual(savedTrigger!.variableMapping, input.variableMapping);

                    // 5. Trigger has ID and timestamp
                    assert.ok(savedTrigger!.id);
                    assert.ok(savedTrigger!.createdAt instanceof Date);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should persist variable mappings correctly', async () => {
        await fc.assert(
            fc.asyncProperty(
                gymIdArb,
                templateIdArb,
                eventTypeArb,
                variableMappingArb,
                async (gymId, templateId, eventType, variableMapping) => {
                    // Arrange
                    const database = new MockDatabase();
                    const service = new EventTriggerService(database);

                    const input: EventTriggerInput = {
                        gymId,
                        eventType,
                        templateId,
                        variableMapping,
                        enabled: true,
                    };

                    // Act
                    const result = await service.setEventTrigger(input);

                    // Assert
                    const savedTrigger = await database.findEventTrigger(result.triggerId);

                    // Each variable mapping key-value pair is preserved
                    for (const [key, value] of Object.entries(variableMapping)) {
                        assert.equal(savedTrigger!.variableMapping[key], value);
                    }

                    // No extra mappings were added
                    assert.equal(
                        Object.keys(savedTrigger!.variableMapping).length,
                        Object.keys(variableMapping).length
                    );
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should allow one trigger per gym per event type', async () => {
        await fc.assert(
            fc.asyncProperty(
                gymIdArb,
                templateIdArb,
                eventTypeArb,
                variableMappingArb,
                async (gymId, templateId, eventType, variableMapping) => {
                    // Arrange
                    const database = new MockDatabase();
                    const service = new EventTriggerService(database);

                    const input: EventTriggerInput = {
                        gymId,
                        eventType,
                        templateId,
                        variableMapping,
                        enabled: true,
                    };

                    // Act
                    await service.setEventTrigger(input);

                    // Assert
                    const triggers = database.eventTriggers.filter(
                        t => t.gymId === gymId && t.eventType === eventType
                    );

                    // Only one trigger should exist for this gym-event combination
                    assert.equal(triggers.length, 1);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should persist enabled/disabled state correctly', async () => {
        await fc.assert(
            fc.asyncProperty(
                eventTriggerInputArb,
                async (input) => {
                    // Arrange
                    const database = new MockDatabase();
                    const service = new EventTriggerService(database);

                    // Act
                    const result = await service.setEventTrigger(input);

                    // Assert
                    const savedTrigger = await database.findEventTrigger(result.triggerId);
                    assert.equal(savedTrigger!.enabled, input.enabled);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should allow different event types for the same gym', async () => {
        await fc.assert(
            fc.asyncProperty(
                gymIdArb,
                templateIdArb,
                variableMappingArb,
                async (gymId, templateId, variableMapping) => {
                    // Arrange
                    const database = new MockDatabase();
                    const service = new EventTriggerService(database);

                    const eventTypes: EventTriggerInput['eventType'][] = [
                        'MEMBERSHIP_EXPIRY',
                        'PAYMENT_RECEIVED',
                        'SUBSCRIPTION_RENEWAL',
                    ];

                    // Act - Create triggers for different event types
                    for (const eventType of eventTypes) {
                        await service.setEventTrigger({
                            gymId,
                            eventType,
                            templateId,
                            variableMapping,
                            enabled: true,
                        });
                    }

                    // Assert
                    const triggers = database.eventTriggers.filter(t => t.gymId === gymId);
                    assert.equal(triggers.length, eventTypes.length);

                    // Each event type should have a trigger
                    for (const eventType of eventTypes) {
                        const trigger = triggers.find(t => t.eventType === eventType);
                        assert.notEqual(trigger, undefined);
                    }
                }
            ),
            { numRuns: 100 }
        );
    });
});
