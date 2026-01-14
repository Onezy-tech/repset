/**
 * Property Test: Variable Mapping Validation
 * Feature: official-whatsapp-business-api
 * Property 12: Variable Mapping Validation
 * 
 * For any event trigger configuration, if any required template variable lacks a data field
 * mapping, the validation should reject the configuration.
 * 
 * Validates: Requirements 5.6
 */

import fc from 'fast-check';
import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Mock types
interface Template {
    id: string;
    variables: string[];
}

interface EventTriggerInput {
    templateId: string;
    variableMapping: Record<string, string>;
}

interface ValidationResult {
    isValid: boolean;
    missingVariables: string[];
}

// Variable Mapping Validator
class VariableMappingValidator {
    validateMappings(
        templateVariables: string[],
        variableMapping: Record<string, string>
    ): ValidationResult {
        const missingVariables: string[] = [];

        for (const variable of templateVariables) {
            const mapping = variableMapping[variable];
            if (!mapping || mapping.trim().length === 0) {
                missingVariables.push(variable);
            }
        }

        return {
            isValid: missingVariables.length === 0,
            missingVariables,
        };
    }
}

// Event Trigger Service
class EventTriggerService {
    constructor(
        private validator: VariableMappingValidator,
        private templates: Map<string, Template>
    ) { }

    async setEventTrigger(input: EventTriggerInput): Promise<{ success: boolean; error?: string }> {
        const template = this.templates.get(input.templateId);
        if (!template) {
            return {
                success: false,
                error: 'Template not found',
            };
        }

        // Validate variable mappings
        const validation = this.validator.validateMappings(
            template.variables,
            input.variableMapping
        );

        if (!validation.isValid) {
            return {
                success: false,
                error: `Missing variable mappings: ${validation.missingVariables.join(', ')}`,
            };
        }

        return {
            success: true,
        };
    }
}

// Arbitraries
const variableArb = fc.stringMatching(/^[1-9]$/); // Variable numbers 1-9
const templateVariablesArb = fc.array(variableArb, { minLength: 1, maxLength: 5 }).map(arr => [...new Set(arr)]);
const fieldNameArb = fc.string({ minLength: 5, maxLength: 30 });

describe('Property 12: Variable Mapping Validation', () => {
    it('should reject configuration when required variables are missing', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateVariablesArb,
                fc.string({ minLength: 10, maxLength: 50 }), // templateId
                async (templateVariables, templateId) => {
                    fc.pre(templateVariables.length > 0);

                    // Arrange
                    const validator = new VariableMappingValidator();
                    const templates = new Map<string, Template>();
                    templates.set(templateId, {
                        id: templateId,
                        variables: templateVariables,
                    });
                    const service = new EventTriggerService(validator, templates);

                    // Create incomplete mapping (missing at least one variable)
                    const incompleteMapping: Record<string, string> = {};
                    for (let i = 0; i < templateVariables.length - 1; i++) {
                        incompleteMapping[templateVariables[i]!] = `field_${i}`;
                    }

                    // Act
                    const result = await service.setEventTrigger({
                        templateId,
                        variableMapping: incompleteMapping,
                    });

                    // Assert
                    // 1. Configuration should be rejected
                    assert.equal(result.success, false);

                    // 2. Error message should indicate missing variables
                    assert.ok(result.error);
                    assert.ok(result.error.includes('Missing variable mappings'));

                    // 3. Missing variable should be identified
                    const lastVariable = templateVariables[templateVariables.length - 1]!;
                    assert.ok(result.error.includes(lastVariable));
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should accept configuration when all required variables have mappings', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateVariablesArb,
                fc.string({ minLength: 10, maxLength: 50 }),
                async (templateVariables, templateId) => {
                    fc.pre(templateVariables.length > 0);

                    // Arrange
                    const validator = new VariableMappingValidator();
                    const templates = new Map<string, Template>();
                    templates.set(templateId, {
                        id: templateId,
                        variables: templateVariables,
                    });
                    const service = new EventTriggerService(validator, templates);

                    // Create complete mapping
                    const completeMapping: Record<string, string> = {};
                    for (let i = 0; i < templateVariables.length; i++) {
                        completeMapping[templateVariables[i]!] = `field_${i}`;
                    }

                    // Act
                    const result = await service.setEventTrigger({
                        templateId,
                        variableMapping: completeMapping,
                    });

                    // Assert
                    assert.equal(result.success, true);
                    assert.equal(result.error, undefined);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should reject configuration when variable mapping is empty string', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateVariablesArb,
                fc.string({ minLength: 10, maxLength: 50 }),
                async (templateVariables, templateId) => {
                    fc.pre(templateVariables.length > 0);

                    // Arrange
                    const validator = new VariableMappingValidator();
                    const templates = new Map<string, Template>();
                    templates.set(templateId, {
                        id: templateId,
                        variables: templateVariables,
                    });
                    const service = new EventTriggerService(validator, templates);

                    // Create mapping with empty string
                    const mappingWithEmpty: Record<string, string> = {};
                    for (let i = 0; i < templateVariables.length; i++) {
                        mappingWithEmpty[templateVariables[i]!] = i === 0 ? '' : `field_${i}`;
                    }

                    // Act
                    const result = await service.setEventTrigger({
                        templateId,
                        variableMapping: mappingWithEmpty,
                    });

                    // Assert
                    assert.equal(result.success, false);
                    assert.ok(result.error);
                    assert.ok(result.error.includes(templateVariables[0]!));
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should reject configuration when variable mapping is whitespace only', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateVariablesArb,
                fc.string({ minLength: 10, maxLength: 50 }),
                async (templateVariables, templateId) => {
                    fc.pre(templateVariables.length > 0);

                    // Arrange
                    const validator = new VariableMappingValidator();
                    const templates = new Map<string, Template>();
                    templates.set(templateId, {
                        id: templateId,
                        variables: templateVariables,
                    });
                    const service = new EventTriggerService(validator, templates);

                    // Create mapping with whitespace
                    const mappingWithWhitespace: Record<string, string> = {};
                    for (let i = 0; i < templateVariables.length; i++) {
                        mappingWithWhitespace[templateVariables[i]!] = i === 0 ? '   ' : `field_${i}`;
                    }

                    // Act
                    const result = await service.setEventTrigger({
                        templateId,
                        variableMapping: mappingWithWhitespace,
                    });

                    // Assert
                    assert.equal(result.success, false);
                    assert.ok(result.error);
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should identify all missing variables in error message', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.string({ minLength: 10, maxLength: 50 }),
                async (templateId) => {
                    // Arrange
                    const validator = new VariableMappingValidator();
                    const templates = new Map<string, Template>();
                    const templateVariables = ['1', '2', '3'];
                    templates.set(templateId, {
                        id: templateId,
                        variables: templateVariables,
                    });
                    const service = new EventTriggerService(validator, templates);

                    // Create empty mapping
                    const emptyMapping: Record<string, string> = {};

                    // Act
                    const result = await service.setEventTrigger({
                        templateId,
                        variableMapping: emptyMapping,
                    });

                    // Assert
                    assert.equal(result.success, false);
                    assert.ok(result.error);

                    // All missing variables should be in error message
                    for (const variable of templateVariables) {
                        assert.ok(result.error.includes(variable));
                    }
                }
            ),
            { numRuns: 100 }
        );
    });

    it('should allow extra mappings that are not in template variables', async () => {
        await fc.assert(
            fc.asyncProperty(
                templateVariablesArb,
                fc.string({ minLength: 10, maxLength: 50 }),
                async (templateVariables, templateId) => {
                    fc.pre(templateVariables.length > 0);

                    // Arrange
                    const validator = new VariableMappingValidator();
                    const templates = new Map<string, Template>();
                    templates.set(templateId, {
                        id: templateId,
                        variables: templateVariables,
                    });
                    const service = new EventTriggerService(validator, templates);

                    // Create mapping with extra fields
                    const mappingWithExtra: Record<string, string> = {};
                    for (let i = 0; i < templateVariables.length; i++) {
                        mappingWithExtra[templateVariables[i]!] = `field_${i}`;
                    }
                    mappingWithExtra['extra_variable'] = 'extra_field';

                    // Act
                    const result = await service.setEventTrigger({
                        templateId,
                        variableMapping: mappingWithExtra,
                    });

                    // Assert
                    // Should succeed - extra mappings are allowed
                    assert.equal(result.success, true);
                }
            ),
            { numRuns: 100 }
        );
    });
});
