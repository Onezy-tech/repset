/**
 * Razorpay API Parameter Validator
 * Ensures all API calls comply with Razorpay's parameter constraints
 */

import { logger } from '../logger';

export interface ApiParameterValidation {
    isValid: boolean;
    errors: string[];
    correctedParams: Record<string, any>;
    warnings: string[];
}

export interface RazorpayApiLimits {
    listCustomers: {
        maxCount: number;
        minSkip: number;
    };
    listPayments: {
        maxCount: number;
        minSkip: number;
    };
    listSubscriptions: {
        maxCount: number;
        minSkip: number;
    };
}

/**
 * Razorpay API parameter limits based on official documentation
 */
export const RAZORPAY_API_LIMITS: RazorpayApiLimits = {
    listCustomers: {
        maxCount: 100,
        minSkip: 0
    },
    listPayments: {
        maxCount: 100,
        minSkip: 0
    },
    listSubscriptions: {
        maxCount: 100,
        minSkip: 0
    }
};

/**
 * RazorpayApiValidator class for validating and correcting API parameters
 */
export class RazorpayApiValidator {
    /**
     * Validate and correct parameters for listCustomers API
     */
    static validateListCustomersParams(params: { count?: number; skip?: number } = {}): ApiParameterValidation {
        const errors: string[] = [];
        const warnings: string[] = [];
        const correctedParams: Record<string, any> = { ...params };

        // Validate count parameter
        if (params.count !== undefined) {
            if (typeof params.count !== 'number' || params.count < 1) {
                errors.push('count must be a positive number');
                correctedParams.count = 10; // Default value
            } else if (params.count > RAZORPAY_API_LIMITS.listCustomers.maxCount) {
                warnings.push(`count ${params.count} exceeds maximum limit of ${RAZORPAY_API_LIMITS.listCustomers.maxCount}, correcting to ${RAZORPAY_API_LIMITS.listCustomers.maxCount}`);
                correctedParams.count = RAZORPAY_API_LIMITS.listCustomers.maxCount;
            }
        } else {
            correctedParams.count = 10; // Default value
        }

        // Validate skip parameter
        if (params.skip !== undefined) {
            if (typeof params.skip !== 'number' || params.skip < RAZORPAY_API_LIMITS.listCustomers.minSkip) {
                errors.push(`skip must be a number >= ${RAZORPAY_API_LIMITS.listCustomers.minSkip}`);
                correctedParams.skip = RAZORPAY_API_LIMITS.listCustomers.minSkip;
            }
        } else {
            correctedParams.skip = 0; // Default value
        }

        const isValid = errors.length === 0;

        // Log validation results
        if (!isValid || warnings.length > 0) {
            logger.warn('Razorpay listCustomers parameter validation', {
                originalParams: params,
                correctedParams,
                errors,
                warnings,
                isValid
            });
        }

        return {
            isValid,
            errors,
            correctedParams,
            warnings
        };
    }

    /**
     * Validate and correct parameters for listPayments API
     */
    static validateListPaymentsParams(params: { count?: number; skip?: number;[key: string]: any } = {}): ApiParameterValidation {
        const errors: string[] = [];
        const warnings: string[] = [];
        const correctedParams: Record<string, any> = { ...params };

        // Validate count parameter
        if (params.count !== undefined) {
            if (typeof params.count !== 'number' || params.count < 1) {
                errors.push('count must be a positive number');
                correctedParams.count = 10;
            } else if (params.count > RAZORPAY_API_LIMITS.listPayments.maxCount) {
                warnings.push(`count ${params.count} exceeds maximum limit of ${RAZORPAY_API_LIMITS.listPayments.maxCount}, correcting to ${RAZORPAY_API_LIMITS.listPayments.maxCount}`);
                correctedParams.count = RAZORPAY_API_LIMITS.listPayments.maxCount;
            }
        } else {
            correctedParams.count = 10;
        }

        // Validate skip parameter
        if (params.skip !== undefined) {
            if (typeof params.skip !== 'number' || params.skip < RAZORPAY_API_LIMITS.listPayments.minSkip) {
                errors.push(`skip must be a number >= ${RAZORPAY_API_LIMITS.listPayments.minSkip}`);
                correctedParams.skip = RAZORPAY_API_LIMITS.listPayments.minSkip;
            }
        } else {
            correctedParams.skip = 0;
        }

        const isValid = errors.length === 0;

        if (!isValid || warnings.length > 0) {
            logger.warn('Razorpay listPayments parameter validation', {
                originalParams: params,
                correctedParams,
                errors,
                warnings,
                isValid
            });
        }

        return {
            isValid,
            errors,
            correctedParams,
            warnings
        };
    }

    /**
     * Validate and correct parameters for listSubscriptions API
     */
    static validateListSubscriptionsParams(params: { count?: number; skip?: number;[key: string]: any } = {}): ApiParameterValidation {
        const errors: string[] = [];
        const warnings: string[] = [];
        const correctedParams: Record<string, any> = { ...params };

        // Validate count parameter
        if (params.count !== undefined) {
            if (typeof params.count !== 'number' || params.count < 1) {
                errors.push('count must be a positive number');
                correctedParams.count = 10;
            } else if (params.count > RAZORPAY_API_LIMITS.listSubscriptions.maxCount) {
                warnings.push(`count ${params.count} exceeds maximum limit of ${RAZORPAY_API_LIMITS.listSubscriptions.maxCount}, correcting to ${RAZORPAY_API_LIMITS.listSubscriptions.maxCount}`);
                correctedParams.count = RAZORPAY_API_LIMITS.listSubscriptions.maxCount;
            }
        } else {
            correctedParams.count = 10;
        }

        // Validate skip parameter
        if (params.skip !== undefined) {
            if (typeof params.skip !== 'number' || params.skip < RAZORPAY_API_LIMITS.listSubscriptions.minSkip) {
                errors.push(`skip must be a number >= ${RAZORPAY_API_LIMITS.listSubscriptions.minSkip}`);
                correctedParams.skip = RAZORPAY_API_LIMITS.listSubscriptions.minSkip;
            }
        } else {
            correctedParams.skip = 0;
        }

        const isValid = errors.length === 0;

        if (!isValid || warnings.length > 0) {
            logger.warn('Razorpay listSubscriptions parameter validation', {
                originalParams: params,
                correctedParams,
                errors,
                warnings,
                isValid
            });
        }

        return {
            isValid,
            errors,
            correctedParams,
            warnings
        };
    }

    /**
     * Validate customer creation parameters
     */
    static validateCreateCustomerParams(params: {
        name: string;
        email: string;
        contact?: string;
        notes?: Record<string, string>;
    }): ApiParameterValidation {
        const errors: string[] = [];
        const warnings: string[] = [];
        const correctedParams: Record<string, any> = { ...params };

        // Validate required fields
        if (!params.name || typeof params.name !== 'string' || params.name.trim().length === 0) {
            errors.push('name is required and must be a non-empty string');
        }

        if (!params.email || typeof params.email !== 'string' || params.email.trim().length === 0) {
            errors.push('email is required and must be a non-empty string');
        } else {
            // Basic email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(params.email)) {
                errors.push('email must be a valid email address');
            }
        }

        // Validate optional contact field
        if (params.contact !== undefined) {
            if (typeof params.contact !== 'string') {
                warnings.push('contact should be a string, converting to string');
                correctedParams.contact = String(params.contact);
            }
        }

        // Validate notes field
        if (params.notes !== undefined) {
            if (typeof params.notes !== 'object' || params.notes === null || Array.isArray(params.notes)) {
                warnings.push('notes should be an object, removing invalid notes');
                delete correctedParams.notes;
            }
        }

        const isValid = errors.length === 0;

        if (!isValid || warnings.length > 0) {
            logger.warn('Razorpay createCustomer parameter validation', {
                originalParams: { ...params, email: '[REDACTED]' }, // Don't log email
                correctedParams: { ...correctedParams, email: '[REDACTED]' },
                errors,
                warnings,
                isValid
            });
        }

        return {
            isValid,
            errors,
            correctedParams,
            warnings
        };
    }

    /**
     * Validate and correct parameters for order creation
     */
    static validateCreateOrderParams(params: {
        amount: number;
        currency: string;
        receipt?: string;
        notes?: Record<string, string>;
    }): ApiParameterValidation {
        const errors: string[] = [];
        const warnings: string[] = [];
        const correctedParams: Record<string, any> = { ...params };

        // Validate required fields
        if (typeof params.amount !== 'number' || params.amount <= 0) {
            errors.push('amount must be a positive number');
        }

        if (!params.currency || typeof params.currency !== 'string') {
            errors.push('currency is required and must be a string');
        } else if (params.currency !== 'INR') {
            warnings.push('currency should typically be INR for Indian transactions');
        }

        // Validate optional fields
        if (params.receipt !== undefined && typeof params.receipt !== 'string') {
            warnings.push('receipt should be a string, converting to string');
            correctedParams.receipt = String(params.receipt);
        }

        if (params.notes !== undefined) {
            if (typeof params.notes !== 'object' || params.notes === null || Array.isArray(params.notes)) {
                warnings.push('notes should be an object, removing invalid notes');
                delete correctedParams.notes;
            }
        }

        const isValid = errors.length === 0;

        if (!isValid || warnings.length > 0) {
            logger.warn('Razorpay createOrder parameter validation', {
                originalParams: params,
                correctedParams,
                errors,
                warnings,
                isValid
            });
        }

        return {
            isValid,
            errors,
            correctedParams,
            warnings
        };
    }

    /**
     * Validate and correct parameters for plan creation
     */
    static validateCreatePlanParams(params: {
        period: string;
        interval: number;
        item: {
            name: string;
            amount: number;
            currency: string;
            description?: string;
        };
        notes?: Record<string, string>;
    }): ApiParameterValidation {
        const errors: string[] = [];
        const warnings: string[] = [];
        const correctedParams: Record<string, any> = { ...params };

        // Validate period
        const validPeriods = ['daily', 'weekly', 'monthly', 'yearly'];
        if (!params.period || !validPeriods.includes(params.period)) {
            errors.push(`period must be one of: ${validPeriods.join(', ')}`);
        }

        // Validate interval
        if (typeof params.interval !== 'number' || params.interval <= 0) {
            errors.push('interval must be a positive number');
        }

        // Validate item
        if (!params.item || typeof params.item !== 'object') {
            errors.push('item is required and must be an object');
        } else {
            if (!params.item.name || typeof params.item.name !== 'string') {
                errors.push('item.name is required and must be a string');
            }

            if (typeof params.item.amount !== 'number' || params.item.amount <= 0) {
                errors.push('item.amount must be a positive number');
            }

            if (!params.item.currency || typeof params.item.currency !== 'string') {
                errors.push('item.currency is required and must be a string');
            } else if (params.item.currency !== 'INR') {
                warnings.push('item.currency should typically be INR for Indian transactions');
            }
        }

        // Validate notes
        if (params.notes !== undefined) {
            if (typeof params.notes !== 'object' || params.notes === null || Array.isArray(params.notes)) {
                warnings.push('notes should be an object, removing invalid notes');
                delete correctedParams.notes;
            }
        }

        const isValid = errors.length === 0;

        if (!isValid || warnings.length > 0) {
            logger.warn('Razorpay createPlan parameter validation', {
                originalParams: params,
                correctedParams,
                errors,
                warnings,
                isValid
            });
        }

        return {
            isValid,
            errors,
            correctedParams,
            warnings
        };
    }

    /**
     * Validate and correct parameters for subscription creation
     */
    static validateCreateSubscriptionParams(params: {
        plan_id: string;
        customer_notify: boolean;
        quantity?: number;
        total_count: number;
        start_at?: number;
        expire_by?: number;
        addons?: Array<any>;
        notes?: Record<string, string>;
    }): ApiParameterValidation {
        const errors: string[] = [];
        const warnings: string[] = [];
        const correctedParams: Record<string, any> = { ...params };

        // Validate required fields
        if (!params.plan_id || typeof params.plan_id !== 'string') {
            errors.push('plan_id is required and must be a string');
        }

        if (typeof params.customer_notify !== 'boolean') {
            errors.push('customer_notify must be a boolean');
        }

        if (typeof params.total_count !== 'number' || params.total_count <= 0) {
            errors.push('total_count must be a positive number');
        }

        // Validate optional fields
        if (params.quantity !== undefined) {
            if (typeof params.quantity !== 'number' || params.quantity <= 0) {
                warnings.push('quantity must be a positive number, setting to 1');
                correctedParams.quantity = 1;
            }
        }

        if (params.start_at !== undefined && (typeof params.start_at !== 'number' || params.start_at <= 0)) {
            warnings.push('start_at must be a positive timestamp, removing invalid value');
            delete correctedParams.start_at;
        }

        if (params.expire_by !== undefined && (typeof params.expire_by !== 'number' || params.expire_by <= 0)) {
            warnings.push('expire_by must be a positive timestamp, removing invalid value');
            delete correctedParams.expire_by;
        }

        if (params.notes !== undefined) {
            if (typeof params.notes !== 'object' || params.notes === null || Array.isArray(params.notes)) {
                warnings.push('notes should be an object, removing invalid notes');
                delete correctedParams.notes;
            }
        }

        const isValid = errors.length === 0;

        if (!isValid || warnings.length > 0) {
            logger.warn('Razorpay createSubscription parameter validation', {
                originalParams: params,
                correctedParams,
                errors,
                warnings,
                isValid
            });
        }

        return {
            isValid,
            errors,
            correctedParams,
            warnings
        };
    }

    /**
     * Generic parameter validator for any Razorpay API method
     */
    static validateGenericParams(
        params: Record<string, any>,
        validationRules: {
            required?: string[];
            optional?: string[];
            limits?: Record<string, { min?: number; max?: number; type?: string }>;
        }
    ): ApiParameterValidation {
        const errors: string[] = [];
        const warnings: string[] = [];
        const correctedParams: Record<string, any> = { ...params };

        // Check required fields
        if (validationRules.required) {
            for (const field of validationRules.required) {
                if (params[field] === undefined || params[field] === null) {
                    errors.push(`${field} is required`);
                }
            }
        }

        // Apply limits
        if (validationRules.limits) {
            for (const [field, limits] of Object.entries(validationRules.limits)) {
                if (params[field] !== undefined) {
                    const value = params[field];

                    // Type validation
                    if (limits.type && typeof value !== limits.type) {
                        errors.push(`${field} must be of type ${limits.type}`);
                        continue;
                    }

                    // Numeric limits
                    if (typeof value === 'number') {
                        if (limits.min !== undefined && value < limits.min) {
                            warnings.push(`${field} ${value} is below minimum ${limits.min}, correcting to ${limits.min}`);
                            correctedParams[field] = limits.min;
                        }
                        if (limits.max !== undefined && value > limits.max) {
                            warnings.push(`${field} ${value} exceeds maximum ${limits.max}, correcting to ${limits.max}`);
                            correctedParams[field] = limits.max;
                        }
                    }
                }
            }
        }

        const isValid = errors.length === 0;

        if (!isValid || warnings.length > 0) {
            logger.warn('Razorpay generic parameter validation', {
                originalParams: params,
                correctedParams,
                errors,
                warnings,
                isValid
            });
        }

        return {
            isValid,
            errors,
            correctedParams,
            warnings
        };
    }
}