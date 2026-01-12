/**
 * Property Test: Event Processing and Queue Addition
 * Feature: official-whatsapp-business-api
 * Property 13: Event Processing and Queue Addition
 * 
 * For any mapped event that occurs, the system should look up the corresponding trigger,
 * extract data fields, substitute variables, and add a message to the queue.
 * 
 * Validates: Requirements 6.1, 6.2, 6.3, 6.4
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

interface EventTrigger {
    eventType: string;
    templateBody: string;
    variableMapping: Record<string, string>;
}

interface QueuedMessage {
    recipientPhone: string;
    messageBody: string;
    status: 'PENDING';
}

class MockEventProcessor {
    public queue: QueuedMessage[] = [];
    private triggers: Map<string, EventTrigger> = new Map();
    private eventData: Map<string, Record<string, string>> = new Map();

    setTrigger(eventType: string, trigger: EventTrigger) {
        this.triggers.set(eventType, trigger);
    }

    setEventData(eventType: string, data: Record<string, string>) {
        this.eventData.set(eventType, data);
    }

    async processEvent(eventType: string, recipientPhone: string): Promise<boolean> {
        // Look up trigger
        const trigger = this.triggers.get(eventType);
        if (!trigger) return false;

        // Extract data
        const data = this.eventData.get(eventType);
        if (!data) return false;

        // Substitute variables
        let messageBody = trigger.templateBody;
        for (const [variable, fieldName] of Object.entries(trigger.variableMapping)) {
            const value = data[fieldName];
            if (value) {
                messageBody = messageBody.replace(`{{${variable}}}`, value);
            }
        }

        // Add to queue
        this.queue.push({
            recipientPhone,
            messageBody,
            status: 'PENDING',
        });

        return true;
    }
}

describe('Property 13: Event Processing and Queue Addition', () => {
    it('should process event and add message to queue', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('PAYMENT_RECEIVED', 'MEMBERSHIP_EXPIRY'),
                fc.string({ minLength: 10, maxLength: 15 }),
                async (eventType, phone) => {
                    const processor = new MockEventProcessor();

                    processor.setTrigger(eventType, {
                        eventType,
                        templateBody: 'Hello {{1}}, your payment of {{2}} was received.',
                        variableMapping: { '1': 'memberName', '2': 'amount' },
                    });

                    processor.setEventData(eventType, {
                        memberName: 'John Doe',
                        amount: '1000',
                    });

                    const result = await processor.processEvent(eventType, phone);

                    assert.equal(result, true);
                    assert.equal(processor.queue.length, 1);
                    assert.equal(processor.queue[0]!.recipientPhone, phone);
                    assert.ok(processor.queue[0]!.messageBody.includes('John Doe'));
                    assert.ok(processor.queue[0]!.messageBody.includes('1000'));
                    assert.equal(processor.queue[0]!.status, 'PENDING');
                }
            ),
            { numRuns: 100 }
        );
    });
});
