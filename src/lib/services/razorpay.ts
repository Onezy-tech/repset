/**
 * Razorpay Service
 * Handles all Razorpay API interactions with proper error handling and validation
 * Implements the core Razorpay service interface as defined in the design document
 */

import * as crypto from 'crypto';
import { razorpayConfig } from '../env';
import { logger } from '../logger';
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
    features?: string[];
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

    constructor() {
        this.circuitBreaker = new CircuitBreaker(5, 60000, 'razorpay-service');
        this.rateLimiter = new RateLimiter(100, 60000, 'razorpay-api'); // 100 requests per minute
        this.errorMonitor = ErrorMonitor.getInstance();
        this.initializeRazorpay();
        this.registerHealthChecks();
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
            logger.info('Razorpay service initialized successfully');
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

        logger.info('Razorpay configuration validated successfully');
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
                        features: JSON.stringify(planData.features || []),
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

                const plan = await this.razorpay!.plans.create({
                    period: planData.period,
                    interval: planData.interval,
                    item: {
                        name: planData.name,
                        amount: planData.amount,
                        currency: planData.currency,
                        description: planData.description,
                    },
                    notes: planData.notes || {},
                });

                logger.info('Razorpay plan created successfully (legacy)', { planId: plan.id });
                return plan as unknown as RazorpayPlan;
            },
            'createPlanLegacy',
            {}
        );
    }

    /**
     * Update a subscription plan in Razorpay
     * Note: Razorpay doesn't support direct plan updates, so this creates a new plan
     */
    async updatePlan(planId: string, updates: Partial<RazorpayPlatformPlanInput>): Promise<RazorpayPlan> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Updating Razorpay plan', { planId });

                // Fetch existing plan first
                const existingPlan = await this.getPlan(planId);

                // Create updated plan data by merging existing with updates
                const updatedPlanData: RazorpayPlatformPlanInput = {
                    name: updates.name || existingPlan.item.name,
                    description: updates.description || existingPlan.item.description,
                    price: updates.price !== undefined ? updates.price : (existingPlan.item.amount / 100),
                    duration: updates.duration || parseInt(existingPlan.notes.duration || '30'),
                    trialDuration: updates.trialDuration !== undefined ? updates.trialDuration : parseInt(existingPlan.notes.trial_duration || '0'),
                    gymLimit: updates.gymLimit !== undefined ? updates.gymLimit : parseInt(existingPlan.notes.gym_limit || '1'),
                    features: updates.features || JSON.parse(existingPlan.notes.features || '[]'),
                };

                // Create new plan with updated data
                const newPlan = await this.createPlan(updatedPlanData);

                logger.info('Razorpay plan updated successfully (new plan created)', {
                    oldPlanId: planId,
                    newPlanId: newPlan.id
                });

                return newPlan;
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

                const subscription = await this.razorpay!.subscriptions.create(subscriptionData);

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

                // Check if razorpay instance is available
                if (!this.razorpay) {
                    throw new Error('Razorpay instance is not initialized');
                }

                const order = await this.razorpay.orders.create(orderData);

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
    async getSubscription(subscriptionId: string): Promise<RazorpaySubscription> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Fetching Razorpay subscription', { subscriptionId });

                const subscription = await this.razorpay!.subscriptions.fetch(subscriptionId);

                logger.info('Razorpay subscription fetched successfully', { subscriptionId });
                return subscription as unknown as RazorpaySubscription;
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

                const subscription = await this.razorpay!.subscriptions.update(subscriptionId, updates);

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

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Creating Razorpay customer', { email: customerData.email });

                const customer = await this.razorpay!.customers.create(customerData);

                logger.info('Razorpay customer created successfully', { customerId: customer.id });
                return customer;
            },
            'createCustomer',
            { metadata: { email: customerData.email } }
        );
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
     * Fetch payment details from Razorpay
     */
    async getPayment(paymentId: string): Promise<any> {
        this.ensureInitialized();

        return this.executeWithErrorHandling(
            async () => {
                logger.info('Fetching Razorpay payment', { paymentId });

                const payment = await this.razorpay!.payments.fetch(paymentId);

                logger.info('Razorpay payment fetched successfully', { paymentId });
                return payment;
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
}

// Export singleton instance
export const razorpayService = new RazorpayService();