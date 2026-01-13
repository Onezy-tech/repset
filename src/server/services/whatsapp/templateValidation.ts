/**
 * Template Validation Service
 * 
 * Validates WhatsApp message templates according to Meta's guidelines
 * Requirements: 3.7, 9.3, 9.4
 */

import { TemplateCategory } from '@/lib/prisma/generated/client';

export interface TemplateValidationResult {
    isValid: boolean;
    errors: string[];
}

export interface TemplateInput {
    name: string;
    category: TemplateCategory;
    bodyText: string;
    variables?: string[];
}

// Meta's character limits
const MAX_TEMPLATE_NAME_LENGTH = 512;
const MAX_TEMPLATE_BODY_LENGTH = 1024;
const MAX_VARIABLE_LENGTH = 1024;

// Prohibited content patterns
const PROHIBITED_PATTERNS = [
    /\b(buy now|click here|shop now|limited time|act now)\b/gi, // Aggressive marketing
    /\b(free|win|winner|prize|congratulations)\b/gi, // Spam-like content
    /\b(viagra|cialis|pharmacy|pills)\b/gi, // Pharmaceutical spam
    /\b(casino|gambling|lottery|bet)\b/gi, // Gambling content
    /\b(xxx|adult|porn)\b/gi, // Adult content
    /\b(bitcoin|crypto|investment|forex)\b/gi, // Financial spam
];

/**
 * Validates template category
 * Requirements: 3.7
 */
export function validateCategory(category: string): TemplateValidationResult {
    const errors: string[] = [];

    const validCategories: TemplateCategory[] = ['UTILITY', 'MARKETING', 'AUTHENTICATION'];

    if (!validCategories.includes(category as TemplateCategory)) {
        errors.push(`Invalid category: ${category}. Must be one of: ${validCategories.join(', ')}`);
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Validates variable placeholders in template body
 * Requirements: 3.7
 */
export function validateVariablePlaceholders(bodyText: string, variables?: string[]): TemplateValidationResult {
    const errors: string[] = [];

    // Extract all variable placeholders from body text
    const placeholderRegex = /\{\{(\d+)\}\}/g;
    const matches = [...bodyText.matchAll(placeholderRegex)];
    const foundVariables = matches.map(match => parseInt(match[1]!, 10));

    if (foundVariables.length === 0 && variables && variables.length > 0) {
        errors.push('Variables specified but no placeholders found in body text');
    }

    if (foundVariables.length > 0) {
        // Check for sequential numbering starting from 1
        const uniqueVariables = [...new Set(foundVariables)].sort((a, b) => a - b);

        for (let i = 0; i < uniqueVariables.length; i++) {
            if (uniqueVariables[i] !== i + 1) {
                errors.push(`Variable placeholders must be sequential starting from {{1}}. Found: {{${uniqueVariables[i]}}}`);
                break;
            }
        }

        // Check if variables array matches found placeholders
        if (variables) {
            if (variables.length !== uniqueVariables.length) {
                errors.push(`Mismatch between declared variables (${variables.length}) and placeholders in body (${uniqueVariables.length})`);
            }
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Validates character limits for template components
 * Requirements: 9.3
 */
export function validateCharacterLimits(template: TemplateInput): TemplateValidationResult {
    const errors: string[] = [];

    if (template.name.length > MAX_TEMPLATE_NAME_LENGTH) {
        errors.push(`Template name exceeds maximum length of ${MAX_TEMPLATE_NAME_LENGTH} characters`);
    }

    if (template.bodyText.length > MAX_TEMPLATE_BODY_LENGTH) {
        errors.push(`Template body exceeds maximum length of ${MAX_TEMPLATE_BODY_LENGTH} characters`);
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Validates variable value length
 * Requirements: 9.3
 */
export function validateVariableLength(variableValue: string): TemplateValidationResult {
    const errors: string[] = [];

    if (variableValue.length > MAX_VARIABLE_LENGTH) {
        errors.push(`Variable value exceeds maximum length of ${MAX_VARIABLE_LENGTH} characters`);
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Detects prohibited content in template body
 * Requirements: 9.4
 */
export function validateProhibitedContent(bodyText: string): TemplateValidationResult {
    const errors: string[] = [];

    for (const pattern of PROHIBITED_PATTERNS) {
        const matches = bodyText.match(pattern);
        if (matches) {
            errors.push(`Prohibited content detected: "${matches[0]}". Templates must not contain spam, aggressive marketing, or prohibited content.`);
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Validates template name format
 * Requirements: 3.7
 */
export function validateTemplateName(name: string): TemplateValidationResult {
    const errors: string[] = [];

    if (!name || name.trim().length === 0) {
        errors.push('Template name is required');
    }

    // Template names must be lowercase with underscores
    const nameRegex = /^[a-z0-9_]+$/;
    if (!nameRegex.test(name)) {
        errors.push('Template name must contain only lowercase letters, numbers, and underscores');
    }

    if (name.length > MAX_TEMPLATE_NAME_LENGTH) {
        errors.push(`Template name exceeds maximum length of ${MAX_TEMPLATE_NAME_LENGTH} characters`);
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Validates template body text
 * Requirements: 3.7
 */
export function validateBodyText(bodyText: string): TemplateValidationResult {
    const errors: string[] = [];

    if (!bodyText || bodyText.trim().length === 0) {
        errors.push('Template body text is required');
    }

    if (bodyText.length > MAX_TEMPLATE_BODY_LENGTH) {
        errors.push(`Template body exceeds maximum length of ${MAX_TEMPLATE_BODY_LENGTH} characters`);
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Comprehensive template validation
 * Validates all aspects of a template according to Meta's guidelines
 * Requirements: 3.7, 9.3, 9.4
 */
export function validateTemplate(template: TemplateInput): TemplateValidationResult {
    const allErrors: string[] = [];

    // Validate template name
    const nameValidation = validateTemplateName(template.name);
    allErrors.push(...nameValidation.errors);

    // Validate category
    const categoryValidation = validateCategory(template.category);
    allErrors.push(...categoryValidation.errors);

    // Validate body text
    const bodyValidation = validateBodyText(template.bodyText);
    allErrors.push(...bodyValidation.errors);

    // Validate variable placeholders
    const variableValidation = validateVariablePlaceholders(template.bodyText, template.variables);
    allErrors.push(...variableValidation.errors);

    // Validate character limits
    const limitsValidation = validateCharacterLimits(template);
    allErrors.push(...limitsValidation.errors);

    // Validate prohibited content
    const contentValidation = validateProhibitedContent(template.bodyText);
    allErrors.push(...contentValidation.errors);

    return {
        isValid: allErrors.length === 0,
        errors: allErrors,
    };
}

/**
 * Validates variable values before sending a message
 * Requirements: 9.1, 9.2, 9.3, 9.4
 */
export function validateVariableValues(
    variables: Record<string, string>,
    requiredVariables: string[]
): TemplateValidationResult {
    const errors: string[] = [];

    // Check for missing variables
    for (const required of requiredVariables) {
        if (!variables[required] || variables[required].trim().length === 0) {
            errors.push(`Missing required variable: ${required}`);
        }
    }

    // Validate length and content of each variable
    for (const [key, value] of Object.entries(variables)) {
        // Check length
        const lengthValidation = validateVariableLength(value);
        if (!lengthValidation.isValid) {
            errors.push(`Variable ${key}: ${lengthValidation.errors.join(', ')}`);
        }

        // Check prohibited content
        const contentValidation = validateProhibitedContent(value);
        if (!contentValidation.isValid) {
            errors.push(`Variable ${key}: ${contentValidation.errors.join(', ')}`);
        }
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}
