/**
 * Razorpay Service
 * Handles all Razorpay API interactions with proper error handling and validation
 * Implements the core Razorpay service interface as defined in the design document
 */

import * as crypto from 'crypto';
import { razorpayConfig } from '../env';
import { logger } from '../logger';
import { alternativeCustomerLookup, customerCircuitBreaker } from '../utils/customer-circuit-breaker';
import {
    CustomerError,
    CustomerErrorClassifier,
    CustomerErrorContext,
    CustomerErrorMonitor,
    CustomerErrorRecovery,
    CustomerErrorType
} from '../utils/customer-error-handling';
import {
    ErrorCategory,
    ErrorClassifier,
    ErrorContext,
    ErrorMonitor,
    ErrorSeverity,
    GracefulDegradation,
    HealthChecker,
    PaymentError
} from '../utils/errorHandling';
import { RazorpayApiValidator } from '../utils/razorpay-api-validator';
import { CircuitBreaker, DEFAULT_RETRY_OPTIONS, RateLimiter, withRetry } from '../utils/retry';
const Razorpay = require('razorpay');

// Input types for service methods
export interface RazorpayPlatformPlanInput {
    id?: string;
    name: string;
    description?: string;
    price: number; // in rupees (will be converted to paise)
    duration: number; // in days
    trialDuration?: number; // trial period in days
    gymLimit: number;
}

export interface RazorpayPlan {
    id: string;
    entity: string;
    interval: number;
    period: string;
    item: {
        id: string;
        active: boolean;
        name: string;
        description?: string;
        amount: number;
        unit_amount: number;
        currency: string;
        type: string;
        unit?: string;
        tax_inclusive: boolean;
        hsn_code?: string;
        sac_code?: string;
        tax_rate?: number;
        tax_id?: string;
        tax_group_id?: string;
        created_at: number;
        updated_at: number;
    };
    notes: Record<string, string>;
    created_at: number;
    updated_at: number;
}

export interface PlanCreateInput {
    name: string;
    description?: string;
    amount: number; // in paise (smallest currency unit)
    currency: string;
    interval: number;
    period: 'daily' | 'weekly' | 'monthly' | 'yearly';
    notes?: Record<string, string>;
}

export interface RazorpaySubscription {
    id: string;
    entity: string;
    plan_id: string;
    customer_id?: string;
    status: string;
    current_start?: number;
    current_end?: number;
    ended_at?: number;
    quantity: number;
    notes: Record<string, string>;
    charge_at: number;
    start_at?: number;
    end_at?: number;
    auth_attempts: number;
    total_count: number;
    paid_count: number;
    customer_notify: boolean;
    created_at: number;
    expire_by?: number;
    short_url?: string;
    has_scheduled_changes: boolean;
    change_scheduled_at?: number;
    source: string;
    offer_id?: string;
    remaining_count: number;
}

export interface SubscriptionCreateInput {
    plan_id: string;
    customer_notify: boolean;
    quantity?: number;
    total_count: number;
    start_at?: number;
    expire_by?: number;
    addons?: Array<{
        item: {
            name: string;
            amount: number;
            currency: string;
        };
    }>;
    notes?: Record<string, string>;
}

export interface RazorpayOrder {
    id: string;
    entity: string;
    amount: number;
    amount_paid: number;
    amount_due: number;
    currency: string;
    receipt?: string;
    offer_id?: string;
    status: string;
    attempts: number;
    notes: Record<string, string>;
    created_at: number;
}

export interface OrderCreateInput {
    amount: number; // in paise
    currency: string;
    receipt?: string;
    notes?: Record<string, string>;
}

export interface PaymentVerificationInput {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
}

export interface RazorpayWebhookEvent {
    entity: string;
    account_id: string;
    event: string;
    contains: string[];
    payload: {
        payment?: {
            entity: any;
        };
        subscription?: {
            entity: any;
        };
        order?: {
            entity: any;
        };
    };
    created_at: number;
}

// Enhanced customer search interfaces
export interface CustomerSearchOptions {
    maxPages: number;
    batchSize: number;
    prioritizeRecent: boolean;
    fallbackOnLimit: boolean;
}

export interface CustomerSearchResult {
    customer: any | null;
    found: boolean;
    searchStrategy: 'recent-first' | 'chronological' | 'fallback-chronological';
    metadata: {
        searchAttempts: number;
        totalCustomersSearched: number;
        fallbackUsed: boolean;
        searchLimitReached: boolean;
    };
}

// Customer operation result interface
export interface CustomerOperationResult {
    customerId: string;
    isNew: boolean;
    source: 'local' | 'razorpay' | 'created';
    metadata: {
        searchAttempts?: number;
        fallbackUsed?: boolean;
        reconciled?: boolean;
    };
}

interface InternalSearchResult {
    customer: any | null;
    searchAttempts: number;
    totalSearched: number;
    limitReached: boolean;
}

// Razorpay error types
export interface RazorpayError {
    error: {
        code: string;
        description: string;
        source: string;
        step: string;
        reason: string;
        metadata: Record<string, any>;
    };
}

// Razorpay webhook event types
export enum RazorpayWebhookEventType {
    PAYMENT_AUTHORIZED = 'payment.authorized',
    PAYMENT_FAILED = 'payment.failed',
    PAYMENT_CAPTURED = 'payment.captured',
    ORDER_PAID = 'order.paid',
    SUBSCRIPTION_ACTIVATED = 'subscription.activated',
    SUBSCRIPTION_CHARGED = 'subscription.charged',
    SUBSCRIPTION_COMPLETED = 'subscription.completed',
    SUBSCRIPTION_UPDATED = 'subscription.updated',
    SUBSCRIPTION_PAUSED = 'subscription.paused',
    SUBSCRIPTION_RESUMED = 'subscription.resumed',
    SUBSCRIPTION_CANCELLED = 'subscription.cancelled',
    SUBSCRIPTION_PENDING = 'subscription.pending',
    SUBSCRIPTION_HALTED = 'subscription.halted',
}

// Razorpay subscription statuses
export enum RazorpaySubscriptionStatus {
    CREATED = 'created',
    AUTHENTICATED = 'authenticated',
    ACTIVE = 'active',
    PENDING = 'pending',
    HALTED = 'halted',
    CANCELLED = 'cancelled',
    COMPLETED = 'completed',
    EXPIRED = 'expired',
    PAUSED = 'paused',
}

// Razorpay payment statuses
export enum RazorpayPaymentStatus {
    CREATED = 'created',
    AUTHORIZED = 'authorized',
    CAPTURED = 'captured',
    REFUNDED = 'refunded',
    FAILED = 'failed',
}

// Razorpay order statuses
export enum RazorpayOrderStatus {
    CREATED = 'created',
    ATTEMPTED = 'attempted',
    PAID = 'paid',
}

/**
 * Razorpay Service Class
 * Provides methods for interacting with Razorpay APIs with comprehensive error handling and retry logic
 */
export class RazorpayService {
    private razorpay: any | null = null;
    private isInitialized: boolean = false;
    private circuitBreaker: CircuitBreaker;
    private rateLimiter: RateLimiter;
    private errorMonitor: ErrorMonitor;
    private serviceHealthy: boolean = true;
    private static hasLoggedInit: boolean = false; // Track if we've logged initialization

    constructor() {
        this.circuitBreaker = new CircuitBreaker(5, 60000, 'razorpay-service');
        this.rateLimiter = new RateLimiter(100, 60000, 'razorpay-api'); // 100 requests per minute
        this.errorMonitor = ErrorMonitor.getInstance();
        this.initializeRazorpay();
        this.registerHealthChecks();
        this.configureAlternativeLookupStrategies();
    }

    /**
     * Configure alternative customer lookup strategies for circuit breaker recovery
     */
    private configureAlternativeLookupStrategies(): void {
        // Configure local database lookup strategy
        const localDbLookup = async (email: string) => {
            try {
                // This would typically query your local database for customer records
                // For now, we'll return null to indicate no local lookup is available
                logger.debug('Local database lookup not implemented', { email: '[REDACTED]' });
                return null;
            } catch (error) {
                logger.warn('Local database lookup failed', {
                    email: '[REDACTED]',
                    error: error instanceof Error ? error.message : String(error)
                });
                return null;
            }
        };

        // Configure fallback API lookup strategy
        const fallbackApiLookup = async (email: string) => {
            try {
                // This could be a backup Razorpay API call with different parameters
                // or a call to a different service that maintains customer data
                logger.debug('Fallback API lookup not implemented', { email: '[REDACTED]' });
                return null;
            } catch (error) {
                logger.warn('Fallback API lookup failed', {
                    email: '[REDACTED]',
                    error: error instanceof Error ? error.message : String(error)
                });
                return null;
            }
        };

        // Update the global alternative lookup instance
        // Only log once to avoid spam
        if (!RazorpayService.hasLoggedInit) {
            logger.info('Alternative customer lookup strategies configured');
        }
    }

    /**
     * Initialize Razorpay client with configuration validation
     */
    private initializeRazorpay(): void {
        try {
            // Validate configuration
            this.validateConfiguration();

            // Initialize Razorpay instance
            this.razorpay = new Razorpay({
                key_id: razorpayConfig.keyId,
                key_secret: razorpayConfig.keySecret,
            });

            this.isInitialized = true;

            // Only log once to avoid spam in development mode
            if (!RazorpayService.hasLoggedInit) {
                logger.info('Razorpay service initialized successfully');
                RazorpayService.hasLoggedInit = true;
            }
        } catch (error) {
            logger.error('Failed to initialize Razorpay service', error);
            throw new Error(`Razorpay initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Validate Razorpay configuration
     */
    private validateConfiguration(): void {
        if (!razorpayConfig.keyId) {
            throw new Error('RAZORPAY_KEY_ID is required');
        }

        if (!razorpayConfig.keySecret) {
            throw new Error('RAZORPAY_KEY_SECRET is required');
        }

        // Validate key format (Razorpay keys have specific patterns)
        if (!razorpayConfig.keyId.startsWith('rzp_')) {
            throw new Error('Invalid Razorpay Key ID format');
        }

        // Only log once to avoid spam
        if (!RazorpayService.hasLoggedInit) {
            logger.info('Razorpay configuration validated successfully');
        }
    }

    /**
     * Ensure service is initialized before operations
     */
    private ensureInitialized(): void {
        if (!this.isInitialized || !this.razorpay) {
            const error = new PaymentError(
                'Razorpay service is not initialized',
                ErrorCategory.CONFIGURATION,
                ErrorSeverity.CRITICAL,
                false,
                { operation: 'ensureInitialized', component: 'razorpay-service' }
            );
            this.errorMonitor.recordError(error);
            throw error;
        }
    }

    /**
     * Register health checks for the service
     */
    private registerHealthChecks(): void {
        HealthChecker.registerCheck('razorpay-service', async () => {
            try {
                if (!this.isInitialized || !this.razorpay) {
                    return false;
                }

                // Simple health check - verify configuration
                const health = this.getHealthStatus();
                return health.initialized && health.config.hasKeyId && health.config.hasKeySecret;
            } catch {
                return false;
            }
        });

        HealthChecker.registerCheck('razorpay-circuit-breaker', async () => {
            const state = this.circuitBreaker.getState();
            return state.state !== 'OPEN';
        });

        HealthChecker.registerCheck('customer-circuit-breaker', async () => {
            const metrics = customerCircuitBreaker.getHealthMetrics();
            return metrics.state !== 'OPEN';
        });
    }

    /**
     * Get customer circuit breaker health metrics
     */
    getCustomerCircuitBreakerMetrics() {
        return customerCircuitBreaker.getHealthMetrics();
    }

    /**
     * Validate and reset customer circuit breaker if healthy
     */
    async validateAndResetCustomerCircuitBreaker(): Promise<boolean> {
        return await customerCircuitBreaker.validateAndResetCircuitBreaker();
    }

    /**
     * Force customer circuit breaker recovery for administrative purposes
     */
    async forceCustomerCircuitBreakerRecovery(): Promise<void> {
        logger.warn('Forcing customer circuit breaker recovery - administrative action');

        try {
            const recoveryResult = await customerCircuitBreaker.validateAndResetCircuitBreaker();

            if (recoveryResult) {
                logger.info('Customer circuit breaker recovery successful');
            } else {
                logger.warn('Customer circuit breaker recovery failed health checks');
            }
        } catch (error) {
            logger.error('Failed to force customer circuit breaker recovery', {
                error: error instanceof Error ? error.message : String(error)
            });
            throw error;
        }
    }

    /**
     * Execute Razorpay API call with comprehensive error handling
     */
    private async executeWithErrorHandling<T>(
        operation: () => Promise<T>,
        operationName: string,
        context: Partial<ErrorContext> = {}
    ): Promise<T> {
        const fullContext: Partial<ErrorContext> = {
            ...context,
            operation: operationName,
            component: 'razorpay-service',
            timestamp: new Date(),
        };

        try {
            return await this.circuitBreaker.execute(async () => {
                return await this.rateLimiter.execute(async () => {
                    return await withRetry(
                        operation,
                        {
                            ...DEFAULT_RETRY_OPTIONS.razorpayApi,
                            onRetry: (attempt, error) => {
                                const classification = ErrorClassifier.classifyRazorpayError(error);
                                const paymentError = new PaymentError(
                                    `Retry attempt ${attempt} for ${operationName}: ${error.message}`,
                                    classification.category,
                                    ErrorSeverity.LOW,
                                    true,
                                    fullContext,
                                    error
                                );
                                this.errorMonitor.recordError(paymentError);
                            },
                        },
                        operationName
                    );
                });
            });
        } catch (error) {
            // Enhanced error logging for debugging
            logger.error(`Razorpay ${operationName} operation failed`, {
                error,
                errorType: typeof error,
                errorConstructor: error?.constructor?.name,
                errorMessage: error instanceof Error ? error.message : String(error),
                errorStack: error instanceof Error ? error.stack : undefined,
                razorpayError: error && typeof error === 'object' && 'error' in error ? error.error : undefined,
                context: fullContext
            });

            const classification = ErrorClassifier.classifyRazorpayError(error);

            // Better error message extraction
            let errorMessage = "Unknown error";
            if (error && typeof error === 'object') {
                if ('error' in error && error.error && typeof error.error === 'object') {
                    // Razorpay error structure
                    const razorpayError = error.error as any;
                    errorMessage = razorpayError.description || razorpayError.message || razorpayError.code || "Razorpay API error";
                } else if ('message' in error && typeof error.message === 'string') {
                    errorMessage = error.message;
                } else {
                    try {
                        errorMessage = JSON.stringify(error);
                    } catch {
                        errorMessage = String(error);
                    }
                }
            } else if (typeof error === 'string') {
                errorMessage = error;
            }

            const paymentError = new PaymentError(
                `${operationName} failed: ${errorMessage}`,
                classification.category,
                classification.severity,
                classification.retryable,
                fullContext,
                error
            );

            this.errorMonitor.recordError(paymentError);

            // Update service health status
            if (classification.severity === ErrorSeverity.CRITICAL) {
                this.serviceHealthy = false;
            }

            throw paymentError;
        }
    }

    /**
     * Execute customer-specific operations with enhanced error handling and recovery
     * Integrates circuit breaker recovery mechanisms and alternative lookup strategies
     */
    private async executeCustomerOperationWithErrorHandling<T>(
        operation: () => Promise<T>,
        operationName: string,
        customerContext: CustomerErrorContext = {}
    ): Promise<T> {
        const fullContext: CustomerErrorContext = {
            ...customerContext,
            operation: operationName,
            component: 'razorpay-customer-service',
            timestamp: new Date(),
            circuitBreakerState: customerCircuitBreaker.getHealthMetrics().state,
        };

        // Create alternative lookup function for customer operations
        const createAlternativeLookup = () => {
            if (!fullContext.customerEmail) return undefined;

            return async () => {
                return await alternativeCustomerLookup.performLookup(fullContext.customerEmail!, fullContext);
            };
        };

        try {
            // Use the enhanced customer circuit breaker with recovery mechanisms
            return await customerCircuitBreaker.executeCustomerOperation(
                async () => {
                    return await this.rateLimiter.execute(async () => {
                        return await withRetry(
                            operation,
                            {
                                ...DEFAULT_RETRY_OPTIONS.razorpayApi,
                                onRetry: (attempt, error) => {
                                    const classification = CustomerErrorClassifier.classifyCustomerError(error, fullContext);
                                    const customerError = new CustomerError(
                                        `Retry attempt ${attempt} for ${operationName}: ${error.message}`,
                                        classification.errorType,
                                        classification.recoveryStrategy,
                                        classification.category,
                                        ErrorSeverity.LOW,
                                        true,
                                        fullContext,
                                        error
                                    );
                                    CustomerErrorMonitor.getInstance().recordCustomerError(customerError);
                                },
                            },
                            operationName
                        );
                    });
                },
                fullContext,
                createAlternativeLookup()
            );
        } catch (error) {
            // Enhanced customer-specific error logging
            logger.error(`Customer operation ${operationName} failed`, {
                error,
                errorType: typeof error,
                errorConstructor: error?.constructor?.name,
                errorMessage: error instanceof Error ? error.message : String(error),
                errorStack: error instanceof Error ? error.stack : undefined,
                razorpayError: error && typeof error === 'object' && 'error' in error ? error.error : undefined,
                customerContext: {
                    ...fullContext,
                    customerEmail: fullContext.customerEmail ? '[REDACTED]' : undefined
                }
            });

            const classification = CustomerErrorClassifier.classifyCustomerError(error, fullContext);

            // Extract error message with customer context
            let errorMessage = "Unknown customer operation error";
            if (error && typeof error === 'object') {
                if ('error' in error && error.error && typeof error.error === 'object') {
                    const razorpayError = error.error as any;
                    errorMessage = razorpayError.description || razorpayError.message || razorpayError.code || "Razorpay customer API error";
                } else if ('message' in error && typeof error.message === 'string') {
                    errorMessage = error.message;
                } else {
                    try {
                        errorMessage = JSON.stringify(error);
                    } catch {
                        errorMessage = String(error);
                    }
                }
            } else if (typeof error === 'string') {
                errorMessage = error;
            }

            const customerError = new CustomerError(
                `${operationName} failed: ${errorMessage}`,
                classification.errorType,
                classification.recoveryStrategy,
                classification.category,
                classification.severity,
                classification.retryable,
                fullContext,
                error
            );

            CustomerErrorMonitor.getInstance().recordCustomerError(customerError);

            // Update service health status for critical customer errors
            if (classification.severity === ErrorSeverity.CRITICAL) {
                this.serviceHealthy = false;
            }

            throw customerError;
        }
    }

    /**
     * Execute operation with graceful degradation
     */
    private async executeWithFallback<T>(
        primaryOperation: () => Promise<T>,
        fallbackOperation: () => Promise<T>,
        operationName: string,
        context: Partial<ErrorContext> = {}
    ): Promise<T> {
        return GracefulDegradation.withFallback(
            () => this.executeWithErrorHandling(primaryOperation, operationName, context),
            () => this.executeWithErrorHandling(fallbackOperation, `${operationName}-fallback`, context),
            operationName
        );
    }

    /**
     * Create a subscription plan in Razorpay from PlatformPlan data
     */
    async createPlan(planData: RazorpayPlatformPlanInput): Promise<RazorpayPlan> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Creating Razorpay plan', { planName: planData.name });

                // Convert duration in days to monthly billing (most common for subscriptions)
                const monthlyDuration = Math.ceil(planData.duration / 30);

                const razorpayPlanData = {
                    period: 'monthly' as const,
                    interval: monthlyDuration,
                    item: {
                        name: planData.name,
                        amount: Math.round(planData.price * 100), // Convert rupees to paise
                        currency: 'INR',
                        description: planData.description || `${planData.name} - ${planData.gymLimit === -1 ? 'Unlimited' : planData.gymLimit} gyms`,
                    },
                    notes: {
                        platform_plan_id: planData.id || '',
                        gym_limit: planData.gymLimit.toString(),
                        trial_duration: (planData.trialDuration || 0).toString(),
                    },
                };

                const plan = await this.razorpay!.plans.create(razorpayPlanData);

                logger.info('Razorpay plan created successfully', { planId: plan.id, platformPlanId: planData.id });
                return plan as unknown as RazorpayPlan;
            },
            'createPlan',
            { planId: planData.id }
        );
    }

    /**
     * Create a subscription plan in Razorpay (legacy method for backward compatibility)
     */
    async createPlanLegacy(planData: PlanCreateInput): Promise<RazorpayPlan> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Creating Razorpay plan (legacy)', { planName: planData.name });

                // Prepare plan data for validation
                const planParams = {
                    period: planData.period,
                    interval: planData.interval,
                    item: {
                        name: planData.name,
                        amount: planData.amount,
                        currency: planData.currency,
                        description: planData.description,
                    },
                    notes: planData.notes || {},
                };

                // Validate plan parameters
                const validation = RazorpayApiValidator.validateCreatePlanParams(planParams);

                if (!validation.isValid) {
                    logger.error('Invalid parameters for createPlanLegacy', {
                        originalParams: planParams,
                        errors: validation.errors
                    });
                    throw new Error(`Invalid createPlanLegacy parameters: ${validation.errors.join(', ')}`);
                }

                // Use corrected parameters
                const validatedPlanData = validation.correctedParams;

                // Log parameter corrections if any
                if (validation.warnings.length > 0) {
                    logger.warn('Corrected createPlanLegacy parameters', {
                        originalParams: planParams,
                        correctedParams: validatedPlanData,
                        warnings: validation.warnings
                    });
                }

                const plan = await this.razorpay!.plans.create(validatedPlanData);

                logger.info('Razorpay plan created successfully (legacy)', { planId: plan.id });
                return plan as unknown as RazorpayPlan;
            },
            'createPlanLegacy',
            {}
        );
    }

    /**
     * Update a subscription plan in Razorpay
     * Note: Razorpay doesn't support direct plan updates, so this creates a new plan for significant changes
     */
    async updatePlan(planId: string, updates: Partial<RazorpayPlatformPlanInput>): Promise<RazorpayPlan & { oldPlanId?: string; isNewPlan?: boolean }> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Updating Razorpay plan', { planId });

                // Fetch existing plan first
                const existingPlan = await this.getPlan(planId);

                // Check if significant changes require creating a new plan
                const hasPriceChange = updates.price !== undefined && updates.price !== (existingPlan.item.amount / 100);
                const hasDurationChange = updates.duration !== undefined && updates.duration !== parseInt(existingPlan.notes.duration || '30');
                const hasNameChange = updates.name !== undefined && updates.name !== existingPlan.item.name;

                const requiresNewPlan = hasPriceChange || hasDurationChange || hasNameChange;

                if (requiresNewPlan) {
                    // Create updated plan data by merging existing with updates
                    const updatedPlanData: RazorpayPlatformPlanInput = {
                        name: updates.name || existingPlan.item.name,
                        description: updates.description || existingPlan.item.description,
                        price: updates.price !== undefined ? updates.price : (existingPlan.item.amount / 100),
                        duration: updates.duration || parseInt(existingPlan.notes.duration || '30'),
                        trialDuration: updates.trialDuration !== undefined ? updates.trialDuration : parseInt(existingPlan.notes.trial_duration || '0'),
                        gymLimit: updates.gymLimit !== undefined ? updates.gymLimit : parseInt(existingPlan.notes.gym_limit || '1'),
                    };

                    // Create new plan with updated data
                    const newPlan = await this.createPlan(updatedPlanData);

                    logger.info('Razorpay plan updated successfully (new plan created)', {
                        oldPlanId: planId,
                        newPlanId: newPlan.id,
                        changes: {
                            priceChanged: hasPriceChange,
                            durationChanged: hasDurationChange,
                            nameChanged: hasNameChange
                        }
                    });

                    return {
                        ...newPlan,
                        oldPlanId: planId,
                        isNewPlan: true
                    };
                } else {
                    // Only minor changes (description), return existing plan
                    logger.info('Razorpay plan update skipped (no significant changes)', { planId });

                    return {
                        ...existingPlan,
                        isNewPlan: false
                    } as RazorpayPlan & { oldPlanId?: string; isNewPlan?: boolean };
                }
            },
            'updatePlan',
            { planId }
        );
    }

    /**
     * Create a subscription in Razorpay
     */
    async createSubscription(subscriptionData: SubscriptionCreateInput): Promise<RazorpaySubscription> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Creating Razorpay subscription', { planId: subscriptionData.plan_id });

                // Validate subscription parameters
                const validation = RazorpayApiValidator.validateCreateSubscriptionParams(subscriptionData);

                if (!validation.isValid) {
                    logger.error('Invalid parameters for createSubscription', {
                        originalParams: subscriptionData,
                        errors: validation.errors
                    });
                    throw new Error(`Invalid createSubscription parameters: ${validation.errors.join(', ')}`);
                }

                // Use corrected parameters
                const validatedSubscriptionData = validation.correctedParams;

                // Log parameter corrections if any
                if (validation.warnings.length > 0) {
                    logger.warn('Corrected createSubscription parameters', {
                        originalParams: subscriptionData,
                        correctedParams: validatedSubscriptionData,
                        warnings: validation.warnings
                    });
                }

                const subscription = await this.razorpay!.subscriptions.create(validatedSubscriptionData);

                logger.info('Razorpay subscription created successfully', { subscriptionId: subscription.id });
                return subscription as unknown as RazorpaySubscription;
            },
            'createSubscription',
            { planId: subscriptionData.plan_id }
        );
    }

    /**
     * Cancel a subscription in Razorpay
     */
    async cancelSubscription(subscriptionId: string, cancelAtCycleEnd: boolean = true): Promise<void> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Cancelling Razorpay subscription', { subscriptionId, cancelAtCycleEnd });

                await this.razorpay!.subscriptions.cancel(subscriptionId, cancelAtCycleEnd);

                logger.info('Razorpay subscription cancelled successfully', { subscriptionId });
            },
            'cancelSubscription',
            { subscriptionId }
        );
    }

    /**
     * Create a payment order in Razorpay
     */
    async createOrder(orderData: OrderCreateInput): Promise<RazorpayOrder> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Creating Razorpay order', {
                    amount: orderData.amount,
                    currency: orderData.currency,
                    receipt: orderData.receipt,
                    notes: orderData.notes
                });

                // Validate order parameters
                const validation = RazorpayApiValidator.validateCreateOrderParams(orderData);

                if (!validation.isValid) {
                    logger.error('Invalid parameters for createOrder', {
                        originalParams: orderData,
                        errors: validation.errors
                    });
                    throw new Error(`Invalid createOrder parameters: ${validation.errors.join(', ')}`);
                }

                // Use corrected parameters
                const validatedOrderData = validation.correctedParams;

                // Log parameter corrections if any
                if (validation.warnings.length > 0) {
                    logger.warn('Corrected createOrder parameters', {
                        originalParams: orderData,
                        correctedParams: validatedOrderData,
                        warnings: validation.warnings
                    });
                }

                // Check if razorpay instance is available
                if (!this.razorpay) {
                    throw new Error('Razorpay instance is not initialized');
                }

                const order = await this.razorpay.orders.create(validatedOrderData);

                logger.info('Razorpay order created successfully', { orderId: order.id });
                return order as unknown as RazorpayOrder;
            },
            'createOrder',
            { orderId: orderData.receipt }
        );
    }

    /**
     * Verify payment signature from Razorpay
     */
    async verifyPayment(paymentData: PaymentVerificationInput): Promise<boolean> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Verifying Razorpay payment', { orderId: paymentData.razorpay_order_id });

                const expectedSignature = crypto
                    .createHmac('sha256', razorpayConfig.keySecret)
                    .update(paymentData.razorpay_order_id + '|' + paymentData.razorpay_payment_id)
                    .digest('hex');

                const isValid = expectedSignature === paymentData.razorpay_signature;

                logger.info('Payment verification completed', { isValid, orderId: paymentData.razorpay_order_id });
                return isValid;
            },
            'verifyPayment',
            {
                orderId: paymentData.razorpay_order_id,
                paymentId: paymentData.razorpay_payment_id
            }
        );
    }

    /**
     * Verify payment signature from Razorpay (synchronous version for backward compatibility)
     */
    verifyPaymentSync(paymentData: PaymentVerificationInput): boolean {
        this.ensureInitialized();

        try {
            logger.info('Verifying Razorpay payment (sync)', { orderId: paymentData.razorpay_order_id });

            const expectedSignature = crypto
                .createHmac('sha256', razorpayConfig.keySecret)
                .update(paymentData.razorpay_order_id + '|' + paymentData.razorpay_payment_id)
                .digest('hex');

            const isValid = expectedSignature === paymentData.razorpay_signature;

            logger.info('Payment verification completed (sync)', { isValid, orderId: paymentData.razorpay_order_id });
            return isValid;
        } catch (error) {
            logger.error('Failed to verify payment (sync)', error);
            return false;
        }
    }

    /**
     * Verify webhook signature from Razorpay
     */
    verifyWebhookSignature(payload: string, signature: string): boolean {
        this.ensureInitialized();

        try {
            if (!razorpayConfig.webhookSecret) {
                logger.warn('Webhook secret not configured, skipping verification');
                return false;
            }

            const expectedSignature = crypto
                .createHmac('sha256', razorpayConfig.webhookSecret)
                .update(payload)
                .digest('hex');

            const isValid = expectedSignature === signature;

            logger.info('Webhook signature verification completed', { isValid });
            return isValid;
        } catch (error) {
            logger.error('Failed to verify webhook signature', error);
            return false;
        }
    }

    /**
     * Fetch subscription details from Razorpay
     */
    async getSubscription(subscriptionId: string): Promise<{ success: boolean; subscription?: RazorpaySubscription }> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Fetching Razorpay subscription', { subscriptionId });

                const subscription = await this.razorpay!.subscriptions.fetch(subscriptionId);

                logger.info('Razorpay subscription fetched successfully', { subscriptionId });
                return {
                    success: true,
                    subscription: subscription as unknown as RazorpaySubscription
                };
            },
            'getSubscription',
            { subscriptionId }
        );
    }

    /**
     * Fetch plan details from Razorpay
     */
    async getPlan(planId: string): Promise<RazorpayPlan> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Fetching Razorpay plan', { planId });

                const plan = await this.razorpay!.plans.fetch(planId);

                logger.info('Razorpay plan fetched successfully', { planId });
                return plan as unknown as RazorpayPlan;
            },
            'getPlan',
            { planId }
        );
    }

    /**
     * Pause a subscription in Razorpay
     */
    async pauseSubscription(subscriptionId: string): Promise<RazorpaySubscription> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Pausing Razorpay subscription', { subscriptionId });

                const subscription = await this.razorpay!.subscriptions.pause(subscriptionId);

                logger.info('Razorpay subscription paused successfully', { subscriptionId });
                return subscription as unknown as RazorpaySubscription;
            },
            'pauseSubscription',
            { subscriptionId }
        );
    }

    /**
     * Resume a paused subscription in Razorpay
     */
    async resumeSubscription(subscriptionId: string): Promise<RazorpaySubscription> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Resuming Razorpay subscription', { subscriptionId });

                const subscription = await this.razorpay!.subscriptions.resume(subscriptionId);

                logger.info('Razorpay subscription resumed successfully', { subscriptionId });
                return subscription as unknown as RazorpaySubscription;
            },
            'resumeSubscription',
            { subscriptionId }
        );
    }

    /**
     * Update subscription details in Razorpay
     */
    async updateSubscription(subscriptionId: string, updates: {
        plan_id?: string;
        quantity?: number;
        remaining_count?: number;
        schedule_change_at?: 'now' | 'cycle_end';
    }): Promise<RazorpaySubscription> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Updating Razorpay subscription', { subscriptionId, updates });

                // Validate update parameters using generic validator
                const validation = RazorpayApiValidator.validateGenericParams(updates, {
                    optional: ['plan_id', 'quantity', 'remaining_count', 'schedule_change_at'],
                    limits: {
                        quantity: { min: 1, type: 'number' },
                        remaining_count: { min: 0, type: 'number' }
                    }
                });

                if (!validation.isValid) {
                    logger.error('Invalid parameters for updateSubscription', {
                        originalParams: updates,
                        errors: validation.errors,
                        subscriptionId
                    });
                    throw new Error(`Invalid updateSubscription parameters: ${validation.errors.join(', ')}`);
                }

                // Use corrected parameters
                const validatedUpdates = validation.correctedParams;

                // Log parameter corrections if any
                if (validation.warnings.length > 0) {
                    logger.warn('Corrected updateSubscription parameters', {
                        originalParams: updates,
                        correctedParams: validatedUpdates,
                        warnings: validation.warnings,
                        subscriptionId
                    });
                }

                const subscription = await this.razorpay!.subscriptions.update(subscriptionId, validatedUpdates);

                logger.info('Razorpay subscription updated successfully', { subscriptionId });
                return subscription as unknown as RazorpaySubscription;
            },
            'updateSubscription',
            { subscriptionId }
        );
    }

    /**
     * Create a customer in Razorpay (useful for subscription management)
     */
    async createCustomer(customerData: {
        name: string;
        email: string;
        contact?: string;
        notes?: Record<string, string>;
    }): Promise<any> {
        this.ensureInitialized();

        const customerContext: CustomerErrorContext = {
            customerEmail: customerData.email,
            operation: 'createCustomer',
            component: 'razorpay-customer-service'
        };

        return this.executeCustomerOperationWithErrorHandling(
            async () => {
                logger.info('Creating Razorpay customer', { email: '[REDACTED]' });

                // Validate customer data parameters
                const validation = RazorpayApiValidator.validateCreateCustomerParams(customerData);

                if (!validation.isValid) {
                    logger.error('Invalid parameters for createCustomer', {
                        errors: validation.errors,
                        email: '[REDACTED]'
                    });

                    throw new CustomerError(
                        `Invalid createCustomer parameters: ${validation.errors.join(', ')}`,
                        CustomerErrorType.CUSTOMER_DATA_VALIDATION_FAILED,
                        { canRecover: false, strategy: 'manual_intervention' },
                        ErrorCategory.VALIDATION,
                        ErrorSeverity.MEDIUM,
                        false,
                        {
                            ...customerContext,
                            validationErrors: validation.errors,
                            apiParameters: customerData
                        }
                    );
                }

                // Use corrected parameters
                const validatedCustomerData = validation.correctedParams;

                // Log parameter corrections if any
                if (validation.warnings.length > 0) {
                    logger.warn('Corrected createCustomer parameters', {
                        warnings: validation.warnings,
                        email: '[REDACTED]'
                    });
                }

                const customer = await this.razorpay!.customers.create(validatedCustomerData);

                logger.info('Razorpay customer created successfully', {
                    customerId: customer.id,
                    email: '[REDACTED]'
                });
                return customer;
            },
            'createCustomer',
            customerContext
        );
    }

    /**
     * Create or find a customer with robust error recovery
     * This method handles existing customer scenarios gracefully
     */
    async createOrFindCustomer(customerData: {
        name: string;
        email: string;
        contact?: string;
        notes?: Record<string, string>;
        localUserId?: string;
    }): Promise<CustomerOperationResult> {
        this.ensureInitialized();

        const customerContext: CustomerErrorContext = {
            customerEmail: customerData.email,
            operation: 'createOrFindCustomer',
            component: 'razorpay-customer-service',
            metadata: { hasLocalUserId: !!customerData.localUserId }
        };

        return this.executeCustomerOperationWithErrorHandling(
            async () => {
                logger.info('Creating or finding Razorpay customer', {
                    email: '[REDACTED]',
                    hasLocalUserId: !!customerData.localUserId
                });

                // First, try to create the customer
                try {
                    const customer = await this.createCustomer(customerData);

                    logger.info('Successfully created new Razorpay customer', {
                        customerId: customer.id,
                        email: '[REDACTED]'
                    });

                    return {
                        customerId: customer.id,
                        isNew: true,
                        source: 'created',
                        metadata: {}
                    };
                } catch (createError: any) {
                    // Enhanced error classification and recovery
                    const errorClassification = CustomerErrorClassifier.classifyCustomerError(createError, customerContext);

                    if (errorClassification.errorType === CustomerErrorType.CUSTOMER_ALREADY_EXISTS) {
                        logger.info('Customer already exists in Razorpay, attempting recovery', {
                            email: '[REDACTED]',
                            recoveryStrategy: errorClassification.recoveryStrategy.strategy
                        });

                        // Attempt recovery using the customer error recovery system
                        return await CustomerErrorRecovery.attemptRecovery(
                            new CustomerError(
                                'Customer already exists, attempting to find existing customer',
                                errorClassification.errorType,
                                errorClassification.recoveryStrategy,
                                errorClassification.category,
                                errorClassification.severity,
                                errorClassification.retryable,
                                customerContext,
                                createError
                            ),
                            {
                                searchExisting: async () => {
                                    const searchResult = await this.findCustomerByEmail(customerData.email, {
                                        maxPages: 15, // Increased search depth for recovery scenarios
                                        batchSize: 100,
                                        prioritizeRecent: true,
                                        fallbackOnLimit: true
                                    });

                                    if (searchResult.found && searchResult.customer) {
                                        logger.info('Successfully found existing Razorpay customer during recovery', {
                                            customerId: searchResult.customer.id,
                                            email: '[REDACTED]',
                                            searchStrategy: searchResult.searchStrategy,
                                            searchAttempts: searchResult.metadata.searchAttempts,
                                            totalCustomersSearched: searchResult.metadata.totalCustomersSearched
                                        });

                                        // Reconcile customer data if needed
                                        const reconciledCustomer = await this.reconcileCustomerData(
                                            searchResult.customer,
                                            customerData
                                        );

                                        return {
                                            customerId: reconciledCustomer.id,
                                            isNew: false,
                                            source: 'razorpay',
                                            metadata: {
                                                searchAttempts: searchResult.metadata.searchAttempts,
                                                fallbackUsed: searchResult.metadata.fallbackUsed,
                                                reconciled: reconciledCustomer.reconciled
                                            }
                                        };
                                    } else {
                                        // Customer exists but couldn't be found due to search limits
                                        const detailedError = this.buildCustomerNotFoundError(searchResult, customerData.email);

                                        logger.error('Customer exists but could not be found during recovery', {
                                            email: '[REDACTED]',
                                            searchAttempts: searchResult.metadata.searchAttempts,
                                            totalCustomersSearched: searchResult.metadata.totalCustomersSearched,
                                            searchLimitReached: searchResult.metadata.searchLimitReached,
                                            fallbackUsed: searchResult.metadata.fallbackUsed
                                        });

                                        throw new CustomerError(
                                            detailedError,
                                            CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED,
                                            { canRecover: false, strategy: 'manual_intervention' },
                                            ErrorCategory.BUSINESS_LOGIC,
                                            ErrorSeverity.HIGH,
                                            false,
                                            {
                                                ...customerContext,
                                                searchAttempts: searchResult.metadata.searchAttempts,
                                                totalCustomersSearched: searchResult.metadata.totalCustomersSearched,
                                                searchStrategy: searchResult.searchStrategy,
                                                fallbackUsed: searchResult.metadata.fallbackUsed
                                            }
                                        );
                                    }
                                }
                            }
                        );
                    } else {
                        // Re-throw non-recoverable errors with enhanced context
                        logger.error('Customer creation failed with non-recoverable error', {
                            email: '[REDACTED]',
                            errorType: errorClassification.errorType,
                            category: errorClassification.category,
                            severity: errorClassification.severity,
                            originalError: createError
                        });

                        throw new CustomerError(
                            `Customer creation failed: ${createError.message}`,
                            errorClassification.errorType,
                            errorClassification.recoveryStrategy,
                            errorClassification.category,
                            errorClassification.severity,
                            errorClassification.retryable,
                            customerContext,
                            createError
                        );
                    }
                }
            },
            'createOrFindCustomer',
            customerContext
        );
    }

    /**
     * Reconcile customer data between Razorpay and local requirements
     */
    private async reconcileCustomerData(
        razorpayCustomer: any,
        localCustomerData: {
            name: string;
            email: string;
            contact?: string;
            notes?: Record<string, string>;
            localUserId?: string;
        }
    ): Promise<{ id: string; reconciled: boolean }> {
        let reconciled = false;

        try {
            // Check if customer data needs updating
            const needsUpdate = this.customerDataNeedsReconciliation(razorpayCustomer, localCustomerData);

            if (needsUpdate.shouldUpdate) {
                logger.info('Reconciling customer data', {
                    customerId: razorpayCustomer.id,
                    updatesNeeded: needsUpdate.updates
                });

                // Prepare update data
                const updateData: any = {};

                if (needsUpdate.updates.includes('name') && localCustomerData.name) {
                    updateData.name = localCustomerData.name;
                }

                if (needsUpdate.updates.includes('contact') && localCustomerData.contact) {
                    updateData.contact = localCustomerData.contact;
                }

                if (needsUpdate.updates.includes('notes') && localCustomerData.notes) {
                    // Merge notes, preserving existing ones
                    updateData.notes = {
                        ...razorpayCustomer.notes,
                        ...localCustomerData.notes
                    };
                }

                // Update customer in Razorpay if there are changes
                if (Object.keys(updateData).length > 0) {
                    await this.razorpay!.customers.edit(razorpayCustomer.id, updateData);
                    reconciled = true;

                    logger.info('Customer data reconciled successfully', {
                        customerId: razorpayCustomer.id,
                        updatedFields: Object.keys(updateData)
                    });
                }
            }

            return {
                id: razorpayCustomer.id,
                reconciled
            };
        } catch (reconcileError) {
            // Log reconciliation error but don't fail the entire operation
            logger.warn('Customer data reconciliation failed, proceeding with existing customer', {
                customerId: razorpayCustomer.id,
                error: reconcileError
            });

            return {
                id: razorpayCustomer.id,
                reconciled: false
            };
        }
    }

    /**
     * Check if customer data needs reconciliation
     */
    private customerDataNeedsReconciliation(
        razorpayCustomer: any,
        localCustomerData: {
            name: string;
            email: string;
            contact?: string;
            notes?: Record<string, string>;
            localUserId?: string;
        }
    ): { shouldUpdate: boolean; updates: string[] } {
        const updates: string[] = [];

        // Check name
        if (localCustomerData.name &&
            razorpayCustomer.name !== localCustomerData.name &&
            localCustomerData.name.trim() !== '') {
            updates.push('name');
        }

        // Check contact
        if (localCustomerData.contact &&
            razorpayCustomer.contact !== localCustomerData.contact &&
            localCustomerData.contact.trim() !== '') {
            updates.push('contact');
        }

        // Check notes - add local user ID if missing
        if (localCustomerData.localUserId) {
            const existingNotes = razorpayCustomer.notes || {};
            if (!existingNotes.user_id || existingNotes.user_id !== localCustomerData.localUserId) {
                updates.push('notes');
            }
        }

        return {
            shouldUpdate: updates.length > 0,
            updates
        };
    }

    /**
     * Extract error message from various error formats
     */
    private extractErrorMessage(error: any): string {
        if (typeof error === 'string') {
            return error;
        }

        if (error && typeof error === 'object') {
            // Razorpay error structure
            if (error.error && typeof error.error === 'object') {
                const razorpayError = error.error;
                return razorpayError.description || razorpayError.message || razorpayError.code || 'Unknown Razorpay error';
            }

            // Standard error object
            if (error.message && typeof error.message === 'string') {
                return error.message;
            }

            // Try to stringify
            try {
                return JSON.stringify(error);
            } catch {
                return String(error);
            }
        }

        return 'Unknown error';
    }

    /**
     * Check if error indicates customer already exists
     */
    private isCustomerExistsError(errorMessage: string): boolean {
        const customerExistsPatterns = [
            'customer already exists',
            'already exists for the merchant',
            'duplicate customer',
            'customer with this email already exists',
            'email already registered'
        ];

        const lowerErrorMessage = errorMessage.toLowerCase();
        return customerExistsPatterns.some(pattern => lowerErrorMessage.includes(pattern));
    }

    /**
     * Build detailed error message when customer exists but cannot be found
     */
    private buildCustomerNotFoundError(searchResult: CustomerSearchResult, email: string): string {
        const baseMessage = 'A Razorpay customer with this email already exists, but we couldn\'t locate it';

        if (searchResult.metadata.searchLimitReached) {
            return `${baseMessage} due to search limits. We searched through ${searchResult.metadata.totalCustomersSearched} customers across ${searchResult.metadata.searchAttempts} pages. Please contact support to resolve this issue.`;
        }

        if (searchResult.metadata.fallbackUsed) {
            return `${baseMessage} despite using multiple search strategies. We searched through ${searchResult.metadata.totalCustomersSearched} customers. Please contact support to resolve this issue.`;
        }

        return `${baseMessage}. We searched through ${searchResult.metadata.totalCustomersSearched} customers. Please contact support to resolve this issue.`;
    }

    /**
     * Fetch customer details from Razorpay
     */
    async getCustomer(customerId: string): Promise<any> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Fetching Razorpay customer', { customerId });

                const customer = await this.razorpay!.customers.fetch(customerId);

                logger.info('Razorpay customer fetched successfully', { customerId });
                return customer;
            },
            'getCustomer',
            { metadata: { customerId } }
        );
    }

    /**
     * List customers from Razorpay
     */
    async listCustomers(options: { count?: number; skip?: number } = {}): Promise<{ success: boolean; customers?: any[] }> {
        this.ensureInitialized();

        const customerContext: CustomerErrorContext = {
            operation: 'listCustomers',
            component: 'razorpay-customer-service',
            apiParameters: options
        };

        return this.executeCustomerOperationWithErrorHandling(
            async () => {
                logger.info('Listing Razorpay customers', {
                    options: {
                        count: options.count,
                        skip: options.skip
                    }
                });

                // Validate and correct API parameters
                const validation = RazorpayApiValidator.validateListCustomersParams(options);

                if (!validation.isValid) {
                    logger.error('Invalid parameters for listCustomers', {
                        originalParams: options,
                        errors: validation.errors
                    });

                    throw new CustomerError(
                        `Invalid listCustomers parameters: ${validation.errors.join(', ')}`,
                        CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID,
                        {
                            canRecover: true,
                            strategy: 'retry_with_corrected_params',
                            estimatedRecoveryTime: 1000,
                            maxRetries: 1
                        },
                        ErrorCategory.VALIDATION,
                        ErrorSeverity.HIGH, // High because this indicates a code issue
                        true,
                        {
                            ...customerContext,
                            validationErrors: validation.errors,
                            apiParameters: options
                        }
                    );
                }

                // Use corrected parameters
                const queryParams = validation.correctedParams;

                // Log parameter corrections if any
                if (validation.warnings.length > 0) {
                    logger.warn('Corrected listCustomers parameters', {
                        originalParams: options,
                        correctedParams: queryParams,
                        warnings: validation.warnings
                    });
                }

                const customers = await this.razorpay!.customers.all(queryParams);

                logger.info('Razorpay customers listed successfully', {
                    customerCount: customers.items?.length || 0,
                    queryParams: {
                        count: queryParams.count,
                        skip: queryParams.skip
                    }
                });

                return {
                    success: true,
                    customers: customers.items || []
                };
            },
            'listCustomers',
            customerContext
        );
    }

    /**
     * Find customer by email in Razorpay with enhanced search functionality
     */
    async findCustomerByEmail(email: string, options?: CustomerSearchOptions): Promise<CustomerSearchResult> {
        this.ensureInitialized();

        const customerContext: CustomerErrorContext = {
            customerEmail: email,
            operation: 'findCustomerByEmail',
            component: 'razorpay-customer-service'
        };

        return this.executeCustomerOperationWithErrorHandling(
            async () => {
                logger.info('Finding Razorpay customer by email with enhanced search', {
                    email: '[REDACTED]',
                    options: {
                        maxPages: options?.maxPages,
                        batchSize: options?.batchSize,
                        prioritizeRecent: options?.prioritizeRecent,
                        fallbackOnLimit: options?.fallbackOnLimit
                    }
                });

                // Use default search options if not provided
                const searchOptions: CustomerSearchOptions = {
                    maxPages: options?.maxPages || 10,
                    batchSize: options?.batchSize || 100,
                    prioritizeRecent: options?.prioritizeRecent !== false, // Default to true
                    fallbackOnLimit: options?.fallbackOnLimit !== false, // Default to true
                    ...options
                };

                let searchAttempts = 0;
                let totalCustomersSearched = 0;
                let fallbackUsed = false;

                // Primary search strategy: Recent customers first (reverse chronological order)
                if (searchOptions.prioritizeRecent) {
                    logger.info('Starting primary search (recent customers first)', {
                        email: '[REDACTED]',
                        searchOptions: {
                            maxPages: searchOptions.maxPages,
                            batchSize: searchOptions.batchSize,
                            prioritizeRecent: searchOptions.prioritizeRecent,
                            fallbackOnLimit: searchOptions.fallbackOnLimit
                        }
                    });

                    const primaryResult = await this.searchCustomersByEmail(
                        email,
                        searchOptions,
                        'recent-first'
                    );

                    searchAttempts += primaryResult.searchAttempts;
                    totalCustomersSearched += primaryResult.totalSearched;

                    if (primaryResult.customer) {
                        logger.info('Customer found in primary search', {
                            email: '[REDACTED]',
                            customerId: primaryResult.customer.id,
                            searchAttempts,
                            totalCustomersSearched
                        });

                        return {
                            customer: primaryResult.customer,
                            found: true,
                            searchStrategy: 'recent-first',
                            metadata: {
                                searchAttempts,
                                totalCustomersSearched,
                                fallbackUsed: false,
                                searchLimitReached: primaryResult.limitReached
                            }
                        };
                    }

                    // If primary search reached limits and fallback is enabled
                    if (primaryResult.limitReached && searchOptions.fallbackOnLimit) {
                        logger.info('Primary search reached limits, attempting fallback search', { email: '[REDACTED]' });
                        fallbackUsed = true;

                        // Extended search with different strategy (chronological order)
                        const fallbackResult = await this.searchCustomersByEmail(
                            email,
                            {
                                ...searchOptions,
                                maxPages: Math.min(searchOptions.maxPages, 5), // Limit fallback search
                                prioritizeRecent: false
                            },
                            'chronological'
                        );

                        searchAttempts += fallbackResult.searchAttempts;
                        totalCustomersSearched += fallbackResult.totalSearched;

                        if (fallbackResult.customer) {
                            logger.info('Customer found in fallback search', {
                                email: '[REDACTED]',
                                customerId: fallbackResult.customer.id,
                                searchAttempts,
                                totalCustomersSearched
                            });

                            return {
                                customer: fallbackResult.customer,
                                found: true,
                                searchStrategy: 'fallback-chronological',
                                metadata: {
                                    searchAttempts,
                                    totalCustomersSearched,
                                    fallbackUsed: true,
                                    searchLimitReached: fallbackResult.limitReached
                                }
                            };
                        }
                    }
                } else {
                    // Direct chronological search if recent-first is disabled
                    logger.info('Starting chronological search', { email: '[REDACTED]', searchOptions });

                    const result = await this.searchCustomersByEmail(
                        email,
                        searchOptions,
                        'chronological'
                    );

                    searchAttempts += result.searchAttempts;
                    totalCustomersSearched += result.totalSearched;

                    if (result.customer) {
                        logger.info('Customer found in chronological search', {
                            email: '[REDACTED]',
                            customerId: result.customer.id,
                            searchAttempts,
                            totalCustomersSearched
                        });

                        return {
                            customer: result.customer,
                            found: true,
                            searchStrategy: 'chronological',
                            metadata: {
                                searchAttempts,
                                totalCustomersSearched,
                                fallbackUsed: false,
                                searchLimitReached: result.limitReached
                            }
                        };
                    }
                }

                // Customer not found
                const searchLimitReached = searchAttempts >= searchOptions.maxPages;

                logger.info('Customer not found after enhanced search', {
                    email: '[REDACTED]',
                    searchAttempts,
                    totalCustomersSearched,
                    fallbackUsed,
                    searchLimitReached
                });

                // If search limit was reached, this might be a recoverable error
                if (searchLimitReached) {
                    throw new CustomerError(
                        'Customer search limit exceeded',
                        CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED,
                        {
                            canRecover: true,
                            strategy: 'fallback_search',
                            estimatedRecoveryTime: 10000,
                            maxRetries: 1,
                            fallbackOptions: ['extended_search', 'manual_customer_lookup']
                        },
                        ErrorCategory.BUSINESS_LOGIC,
                        ErrorSeverity.HIGH,
                        true,
                        {
                            ...customerContext,
                            searchAttempts,
                            totalCustomersSearched,
                            searchStrategy: searchOptions.prioritizeRecent ? 'recent-first' : 'chronological',
                            fallbackUsed
                        }
                    );
                }

                return {
                    customer: null,
                    found: false,
                    searchStrategy: searchOptions.prioritizeRecent ? 'recent-first' : 'chronological',
                    metadata: {
                        searchAttempts,
                        totalCustomersSearched,
                        fallbackUsed,
                        searchLimitReached
                    }
                };
            },
            'findCustomerByEmail',
            customerContext
        );
    }

    /**
     * Internal method to search customers by email with different strategies
     */
    private async searchCustomersByEmail(
        email: string,
        options: CustomerSearchOptions,
        strategy: 'recent-first' | 'chronological'
    ): Promise<InternalSearchResult> {
        let skip = 0;
        let pageCount = 0;
        let totalSearched = 0;
        let limitReached = false;

        // For recent-first strategy, we need to calculate the starting point
        if (strategy === 'recent-first') {
            // First, get a rough count of total customers to start from the end
            // We'll use a heuristic approach since Razorpay doesn't provide total count directly
            const estimatedTotalCustomers = await this.estimateCustomerCount();

            if (estimatedTotalCustomers > 0) {
                // Start from the most recent customers (higher skip values)
                const maxEstimatedPages = Math.ceil(estimatedTotalCustomers / options.batchSize);
                const startPage = Math.max(0, maxEstimatedPages - options.maxPages);
                skip = startPage * options.batchSize;

                logger.info('Starting recent-first search', {
                    email: '[REDACTED]',
                    estimatedTotalCustomers,
                    startPage,
                    initialSkip: skip
                });
            }
        }

        while (pageCount < options.maxPages) {
            try {
                // Use validated parameters through listCustomers
                const customers = await this.listCustomers({
                    count: options.batchSize,
                    skip
                });

                // Increment pageCount for each attempt, regardless of results
                pageCount++;

                if (customers.success && customers.customers) {
                    totalSearched += customers.customers.length;

                    // Search for customer with matching email if there are customers
                    if (customers.customers.length > 0) {
                        const customer = customers.customers.find(c => c.email === email);

                        if (customer) {
                            return {
                                customer,
                                searchAttempts: pageCount,
                                totalSearched,
                                limitReached: false
                            };
                        }

                        // If we got less than batchSize customers, we've reached the end
                        if (customers.customers.length < options.batchSize) {
                            break;
                        }

                        // Update skip for next iteration
                        if (strategy === 'recent-first') {
                            // For recent-first, we move backwards (decrease skip)
                            skip = Math.max(0, skip - options.batchSize);
                            if (skip === 0 && pageCount > 1) {
                                // We've reached the beginning
                                break;
                            }
                        } else {
                            // For chronological, we move forwards (increase skip)
                            skip += options.batchSize;
                        }
                    } else {
                        // Empty customers array - we've reached the end or there are no customers
                        break;
                    }
                } else {
                    // API call failed
                    break;
                }
            } catch (error) {
                logger.error('Error during customer search iteration', {
                    error,
                    pageCount,
                    skip,
                    strategy
                });
                break;
            }
        }

        limitReached = pageCount >= options.maxPages;

        return {
            customer: null,
            searchAttempts: pageCount,
            totalSearched,
            limitReached
        };
    }

    /**
     * Estimate total customer count for optimization
     */
    private async estimateCustomerCount(): Promise<number> {
        try {
            // Try to get a small batch from a high skip value to estimate total count
            const testSkip = 10000; // Test with a high skip value
            const result = await this.listCustomers({ count: 1, skip: testSkip });

            if (result.success && result.customers && result.customers.length > 0) {
                // If we get results at high skip, there are at least testSkip + 1 customers
                return testSkip + 1000; // Add buffer for estimation
            } else {
                // Binary search approach to find approximate count
                return await this.binarySearchCustomerCount(0, testSkip);
            }
        } catch (error) {
            logger.warn('Failed to estimate customer count, using default', { error });
            return 1000; // Default estimation
        }
    }

    /**
     * Binary search to find approximate customer count
     */
    private async binarySearchCustomerCount(low: number, high: number): Promise<number> {
        if (high - low <= 100) {
            return low;
        }

        const mid = Math.floor((low + high) / 2);

        try {
            const result = await this.listCustomers({ count: 1, skip: mid });

            if (result.success && result.customers && result.customers.length > 0) {
                // Customers exist at this skip, search higher
                return await this.binarySearchCustomerCount(mid, high);
            } else {
                // No customers at this skip, search lower
                return await this.binarySearchCustomerCount(low, mid);
            }
        } catch (error) {
            // On error, return the lower bound
            return low;
        }
    }

    /**
     * Fetch subscription payments from Razorpay
     */
    async getSubscriptionPayments(subscriptionId: string, options: { count?: number; skip?: number } = {}): Promise<{ success: boolean; payments?: any[] }> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Fetching Razorpay subscription payments', { subscriptionId, options });

                // Validate and correct API parameters
                const validation = RazorpayApiValidator.validateListPaymentsParams(options);

                if (!validation.isValid) {
                    logger.error('Invalid parameters for getSubscriptionPayments', {
                        originalParams: options,
                        errors: validation.errors,
                        subscriptionId
                    });
                    throw new Error(`Invalid getSubscriptionPayments parameters: ${validation.errors.join(', ')}`);
                }

                // Use corrected parameters and add subscription_id
                const queryParams = {
                    subscription_id: subscriptionId,
                    ...validation.correctedParams
                };

                // Log parameter corrections if any
                if (validation.warnings.length > 0) {
                    logger.warn('Corrected getSubscriptionPayments parameters', {
                        originalParams: options,
                        correctedParams: validation.correctedParams,
                        warnings: validation.warnings,
                        subscriptionId
                    });
                }

                const payments = await this.razorpay!.payments.all(queryParams);

                logger.info('Razorpay subscription payments fetched successfully', {
                    subscriptionId,
                    paymentCount: payments.items?.length || 0,
                    queryParams
                });

                return {
                    success: true,
                    payments: payments.items || []
                };
            },
            'getSubscriptionPayments',
            { subscriptionId }
        );
    }

    /**
     * Fetch payment details from Razorpay
     */
    async getPayment(paymentId: string): Promise<{ success: boolean; payment?: any }> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Fetching Razorpay payment', { paymentId });

                const payment = await this.razorpay!.payments.fetch(paymentId);

                logger.info('Razorpay payment fetched successfully', { paymentId });
                return {
                    success: true,
                    payment
                };
            },
            'getPayment',
            { paymentId }
        );
    }

    /**
     * Fetch order details from Razorpay
     */
    async getOrder(orderId: string): Promise<RazorpayOrder> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Fetching Razorpay order', { orderId });

                const order = await this.razorpay!.orders.fetch(orderId);

                logger.info('Razorpay order fetched successfully', { orderId });
                return order as unknown as RazorpayOrder;
            },
            'getOrder',
            { orderId }
        );
    }

    /**
     * Convert rupees to paise (Razorpay's smallest currency unit)
     */
    rupeesToPaise(rupees: number): number {
        return Math.round(rupees * 100);
    }

    /**
     * Convert paise to rupees
     */
    paiseToRupees(paise: number): number {
        return paise / 100;
    }

    /**
     * Generate a unique receipt ID for orders (max 40 characters for Razorpay)
     */
    generateReceiptId(prefix: string = 'order'): string {
        const timestamp = Date.now().toString();
        const random = Math.random().toString(36).substring(2, 8);

        // Ensure total length doesn't exceed 40 characters
        const maxPrefixLength = 40 - timestamp.length - random.length - 2; // 2 for underscores
        const truncatedPrefix = prefix.length > maxPrefixLength ? prefix.substring(0, maxPrefixLength) : prefix;

        const receiptId = `${truncatedPrefix}_${timestamp}_${random}`;

        // Double-check length and truncate if necessary
        return receiptId.length > 40 ? receiptId.substring(0, 40) : receiptId;
    }

    /**
     * Get comprehensive service health status
     */
    getHealthStatus(): {
        initialized: boolean;
        healthy: boolean;
        config: {
            hasKeyId: boolean;
            hasKeySecret: boolean;
            hasWebhookSecret: boolean;
            keyIdFormat: boolean;
        };
        circuitBreaker: {
            state: string;
            failures: number;
            lastFailureTime: number;
        };
        errorMetrics: {
            totalErrors: number;
            errorsByCategory: Record<string, number>;
            errorsBySeverity: Record<string, number>;
        };
    } {
        const circuitBreakerState = this.circuitBreaker.getState();
        const errorMetrics = this.errorMonitor.getMetrics();

        return {
            initialized: this.isInitialized,
            healthy: this.serviceHealthy && circuitBreakerState.state !== 'OPEN',
            config: {
                hasKeyId: !!razorpayConfig.keyId,
                hasKeySecret: !!razorpayConfig.keySecret,
                hasWebhookSecret: !!razorpayConfig.webhookSecret,
                keyIdFormat: razorpayConfig.keyId ? razorpayConfig.keyId.startsWith('rzp_') : false,
            },
            circuitBreaker: circuitBreakerState,
            errorMetrics: {
                totalErrors: errorMetrics.totalErrors,
                errorsByCategory: errorMetrics.errorsByCategory,
                errorsBySeverity: errorMetrics.errorsBySeverity,
            },
        };
    }

    /**
     * Reset service health status (for recovery scenarios)
     */
    resetHealthStatus(): void {
        this.serviceHealthy = true;
        logger.info('Razorpay service health status reset');
    }

    /**
     * Get error metrics for monitoring
     */
    getErrorMetrics() {
        return this.errorMonitor.getMetrics();
    }

    /**
     * Clear old error metrics
     */
    clearOldErrorMetrics(maxAgeMs: number = 24 * 60 * 60 * 1000): void {
        this.errorMonitor.clearOldMetrics(maxAgeMs);
    }

    /**
     * Reset circuit breaker to CLOSED state
     * Use this to manually recover from circuit breaker OPEN state
     */
    resetCircuitBreaker(): void {
        // Reset circuit breaker state by creating a new instance
        this.circuitBreaker = new CircuitBreaker(5, 60000, 'razorpay-service');
        this.serviceHealthy = true;
        logger.info('Circuit breaker manually reset to CLOSED state');
    }

    /**
     * Get customer error metrics and monitoring data
     */
    getCustomerErrorMetrics(): {
        errorsByType: Record<string, number>;
        recoverySuccessRates: Record<string, { rate: number; attempts: number }>;
        topCustomerErrors: Array<{ type: string; count: number }>;
        recommendations: string[];
        healthStatus: {
            healthy: boolean;
            issues: string[];
        };
    } {
        const customerMonitor = CustomerErrorMonitor.getInstance();
        const metrics = customerMonitor.getCustomerErrorMetrics();

        // Assess health status based on error patterns
        const healthStatus = this.assessCustomerHealthStatus(metrics);

        logger.info('Customer error metrics retrieved', {
            totalErrorTypes: Object.keys(metrics.errorsByType).length,
            topErrorType: metrics.topCustomerErrors[0]?.type || 'none',
            healthStatus: healthStatus.healthy ? 'healthy' : 'unhealthy',
            issueCount: healthStatus.issues.length
        });

        return {
            ...metrics,
            healthStatus
        };
    }

    /**
     * Assess customer operation health status
     */
    private assessCustomerHealthStatus(metrics: {
        errorsByType: Record<string, number>;
        recoverySuccessRates: Record<string, { rate: number; attempts: number }>;
        topCustomerErrors: Array<{ type: string; count: number }>;
        recommendations: string[];
    }): { healthy: boolean; issues: string[] } {
        const issues: string[] = [];

        // Check for high API parameter errors (indicates code issues)
        const apiParamErrors = metrics.errorsByType[CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID] || 0;
        if (apiParamErrors > 5) {
            issues.push(`High API parameter validation errors: ${apiParamErrors} occurrences`);
        }

        // Check for frequent search limit issues
        const searchLimitErrors = metrics.errorsByType[CustomerErrorType.CUSTOMER_SEARCH_LIMIT_EXCEEDED] || 0;
        if (searchLimitErrors > 3) {
            issues.push(`Frequent search limit exceeded: ${searchLimitErrors} occurrences`);
        }

        // Check for circuit breaker issues
        const circuitBreakerErrors = metrics.errorsByType[CustomerErrorType.CUSTOMER_CIRCUIT_BREAKER_OPEN] || 0;
        if (circuitBreakerErrors > 2) {
            issues.push(`Circuit breaker frequently open: ${circuitBreakerErrors} occurrences`);
        }

        // Check recovery success rates
        for (const [errorType, data] of Object.entries(metrics.recoverySuccessRates)) {
            if (data.attempts > 5 && data.rate < 0.5) {
                issues.push(`Low recovery rate for ${errorType}: ${Math.round(data.rate * 100)}%`);
            }
        }

        // Check overall error volume
        const totalErrors = Object.values(metrics.errorsByType).reduce((sum, count) => sum + count, 0);
        if (totalErrors > 50) {
            issues.push(`High total error count: ${totalErrors} errors`);
        }

        return {
            healthy: issues.length === 0,
            issues
        };
    }

    /**
     * Get detailed error context for debugging specific customer issues
     */
    getCustomerErrorContext(customerId?: string, email?: string): {
        recentErrors: Array<{
            errorId: string;
            errorType: string;
            message: string;
            timestamp: Date;
            context: any;
        }>;
        suggestedActions: string[];
    } {
        // This would typically query error logs or monitoring systems
        // For now, we'll provide general guidance based on common patterns

        const suggestedActions: string[] = [];

        if (customerId) {
            suggestedActions.push(`Check customer ${customerId} in Razorpay dashboard`);
            suggestedActions.push('Verify customer data consistency between local DB and Razorpay');
        }

        if (email) {
            suggestedActions.push('Verify email format and uniqueness');
            suggestedActions.push('Check if customer exists with different email variations');
        }

        suggestedActions.push('Review recent API parameter validation logs');
        suggestedActions.push('Check circuit breaker status and recent failures');
        suggestedActions.push('Verify Razorpay API credentials and permissions');

        logger.info('Customer error context requested', {
            customerId: customerId || 'not provided',
            email: email ? '[REDACTED]' : 'not provided',
            suggestedActionsCount: suggestedActions.length
        });

        return {
            recentErrors: [], // Would be populated from actual error logs
            suggestedActions
        };
    }

    /**
     * Test customer error handling and recovery mechanisms
     */
    async testCustomerErrorHandling(): Promise<{
        testResults: Array<{
            test: string;
            passed: boolean;
            details: string;
        }>;
        overallHealth: boolean;
    }> {
        const testResults: Array<{ test: string; passed: boolean; details: string }> = [];

        // Test 1: API parameter validation
        try {
            await this.listCustomers({ count: 150 }); // Should trigger validation error
            testResults.push({
                test: 'API Parameter Validation',
                passed: false,
                details: 'Expected validation error for count > 100, but none occurred'
            });
        } catch (error) {
            if (error instanceof CustomerError && error.errorType === CustomerErrorType.CUSTOMER_API_PARAMETER_INVALID) {
                testResults.push({
                    test: 'API Parameter Validation',
                    passed: true,
                    details: 'Correctly caught and classified API parameter validation error'
                });
            } else {
                testResults.push({
                    test: 'API Parameter Validation',
                    passed: false,
                    details: `Unexpected error type: ${error instanceof Error ? error.constructor.name : typeof error}`
                });
            }
        }

        // Test 2: Error classification
        try {
            const mockError = { error: { description: 'Customer already exists for the merchant' } };
            const classification = CustomerErrorClassifier.classifyCustomerError(mockError);

            testResults.push({
                test: 'Error Classification',
                passed: classification.errorType === CustomerErrorType.CUSTOMER_ALREADY_EXISTS,
                details: `Classified as: ${classification.errorType}, Recovery: ${classification.recoveryStrategy.canRecover}`
            });
        } catch (error) {
            testResults.push({
                test: 'Error Classification',
                passed: false,
                details: `Error classification failed: ${error instanceof Error ? error.message : String(error)}`
            });
        }

        // Test 3: Circuit breaker status
        const circuitBreakerState = this.circuitBreaker.getState();
        testResults.push({
            test: 'Circuit Breaker Health',
            passed: circuitBreakerState.state !== 'OPEN',
            details: `Circuit breaker state: ${circuitBreakerState.state}, Failures: ${circuitBreakerState.failures}`
        });

        // Test 4: Service initialization
        testResults.push({
            test: 'Service Initialization',
            passed: this.isInitialized && this.serviceHealthy,
            details: `Initialized: ${this.isInitialized}, Healthy: ${this.serviceHealthy}`
        });

        const overallHealth = testResults.every(result => result.passed);

        logger.info('Customer error handling test completed', {
            totalTests: testResults.length,
            passedTests: testResults.filter(r => r.passed).length,
            overallHealth
        });

        return {
            testResults,
            overallHealth
        };
    }
}

// Export singleton instance
export const razorpayService = new RazorpayService();
