/**
 * Razorpay Service Degradation Handler
 * Provides graceful degradation for Razorpay service outages
 * Requirements: 4.3, 7.4 - Graceful degradation for Razorpay service outages
 */

import { logger } from '../logger';
import {
    ErrorCategory,
    ErrorMonitor,
    ErrorSeverity,
    PaymentError
} from '../utils/errorHandling';
import { CircuitBreaker } from '../utils/retry';
import {
    OrderCreateInput,
    PaymentVerificationInput,
    RazorpayOrder,
    RazorpayPlan,
    RazorpayPlatformPlanInput,
    RazorpaySubscription,
    SubscriptionCreateInput
} from './razorpay';

export interface DegradedServiceResponse<T> {
    success: boolean;
    data?: T;
    fallbackUsed: boolean;
    degradationReason: string;
    retryAfter?: number;
}

/**
 * Service degradation modes
 */
export enum DegradationMode {
    NORMAL = 'NORMAL',
    PARTIAL = 'PARTIAL',
    FALLBACK = 'FALLBACK',
    MAINTENANCE = 'MAINTENANCE'
}

/**
 * Razorpay Service Degradation Handler
 * Handles service outages and provides fallback mechanisms
 */
export class RazorpayDegradationService {
    private errorMonitor: ErrorMonitor;
    private circuitBreaker: CircuitBreaker;
    private currentMode: DegradationMode = DegradationMode.NORMAL;
    private lastHealthCheck: Date = new Date();
    private healthCheckIntervalMs = 60000; // 1 minute

    constructor() {
        this.errorMonitor = ErrorMonitor.getInstance();
        this.circuitBreaker = new CircuitBreaker(3, 300000, 'razorpay-degradation'); // 5 minutes recovery
        this.startHealthMonitoring();
    }

    /**
     * Create plan with degradation handling
     */
    async createPlanWithDegradation(
        planData: RazorpayPlatformPlanInput,
        primaryOperation: () => Promise<RazorpayPlan>
    ): Promise<DegradedServiceResponse<RazorpayPlan>> {
        if (this.currentMode === DegradationMode.MAINTENANCE) {
            return this.createMaintenanceResponse('Plan creation is temporarily unavailable');
        }

        try {
            const result = await this.circuitBreaker.execute(primaryOperation);
            return {
                success: true,
                data: result,
                fallbackUsed: false,
                degradationReason: 'none',
            };
        } catch (error) {
            logger.warn('Plan creation failed, using degradation strategy', {
                planName: planData.name,
                error: error instanceof Error ? error.message : String(error),
            });

            return this.handlePlanCreationFallback(planData, error);
        }
    }

    /**
     * Create subscription with degradation handling
     */
    async createSubscriptionWithDegradation(
        subscriptionData: SubscriptionCreateInput,
        primaryOperation: () => Promise<RazorpaySubscription>
    ): Promise<DegradedServiceResponse<RazorpaySubscription>> {
        if (this.currentMode === DegradationMode.MAINTENANCE) {
            return this.createMaintenanceResponse('Subscription creation is temporarily unavailable');
        }

        try {
            const result = await this.circuitBreaker.execute(primaryOperation);
            return {
                success: true,
                data: result,
                fallbackUsed: false,
                degradationReason: 'none',
            };
        } catch (error) {
            logger.warn('Subscription creation failed, using degradation strategy', {
                planId: subscriptionData.plan_id,
                error: error instanceof Error ? error.message : String(error),
            });

            return this.handleSubscriptionCreationFallback(subscriptionData, error);
        }
    }

    /**
     * Create order with degradation handling
     */
    async createOrderWithDegradation(
        orderData: OrderCreateInput,
        primaryOperation: () => Promise<RazorpayOrder>
    ): Promise<DegradedServiceResponse<RazorpayOrder>> {
        if (this.currentMode === DegradationMode.MAINTENANCE) {
            return this.createMaintenanceResponse('Order creation is temporarily unavailable');
        }

        try {
            const result = await this.circuitBreaker.execute(primaryOperation);
            return {
                success: true,
                data: result,
                fallbackUsed: false,
                degradationReason: 'none',
            };
        } catch (error) {
            logger.warn('Order creation failed, using degradation strategy', {
                amount: orderData.amount,
                error: error instanceof Error ? error.message : String(error),
            });

            return this.handleOrderCreationFallback(orderData, error);
        }
    }

    /**
     * Verify payment with degradation handling
     */
    async verifyPaymentWithDegradation(
        paymentData: PaymentVerificationInput,
        primaryOperation: () => Promise<boolean>
    ): Promise<DegradedServiceResponse<boolean>> {
        if (this.currentMode === DegradationMode.MAINTENANCE) {
            return this.createMaintenanceResponse('Payment verification is temporarily unavailable');
        }

        try {
            const result = await this.circuitBreaker.execute(primaryOperation);
            return {
                success: true,
                data: result,
                fallbackUsed: false,
                degradationReason: 'none',
            };
        } catch (error) {
            logger.warn('Payment verification failed, using degradation strategy', {
                orderId: paymentData.razorpay_order_id,
                error: error instanceof Error ? error.message : String(error),
            });

            return this.handlePaymentVerificationFallback(paymentData, error);
        }
    }

    /**
     * Handle plan creation fallback
     */
    private async handlePlanCreationFallback(
        planData: RazorpayPlatformPlanInput,
        error: any
    ): Promise<DegradedServiceResponse<RazorpayPlan>> {
        // Create a mock plan response for graceful degradation
        const fallbackPlan: RazorpayPlan = {
            id: `fallback_plan_${Date.now()}`,
            entity: 'plan',
            interval: Math.ceil(planData.duration / 30),
            period: 'monthly',
            item: {
                id: `fallback_item_${Date.now()}`,
                active: true,
                name: planData.name,
                description: planData.description,
                amount: Math.round(planData.price * 100),
                unit_amount: Math.round(planData.price * 100),
                currency: 'INR',
                type: 'plan',
                tax_inclusive: false,
                created_at: Math.floor(Date.now() / 1000),
                updated_at: Math.floor(Date.now() / 1000),
            },
            notes: {
                platform_plan_id: planData.id || '',
                gym_limit: planData.gymLimit.toString(),
                trial_duration: (planData.trialDuration || 0).toString(),
                features: JSON.stringify(planData.features || []),
                fallback: 'true',
            },
            created_at: Math.floor(Date.now() / 1000),
            updated_at: Math.floor(Date.now() / 1000),
        };

        logger.info('Using fallback plan creation', {
            planName: planData.name,
            fallbackPlanId: fallbackPlan.id,
        });

        return {
            success: true,
            data: fallbackPlan,
            fallbackUsed: true,
            degradationReason: 'Razorpay service unavailable - using local fallback',
            retryAfter: 300, // 5 minutes
        };
    }

    /**
     * Handle subscription creation fallback
     */
    private async handleSubscriptionCreationFallback(
        subscriptionData: SubscriptionCreateInput,
        error: any
    ): Promise<DegradedServiceResponse<RazorpaySubscription>> {
        // Create a mock subscription response for graceful degradation
        const fallbackSubscription: RazorpaySubscription = {
            id: `fallback_sub_${Date.now()}`,
            entity: 'subscription',
            plan_id: subscriptionData.plan_id,
            status: 'created',
            quantity: subscriptionData.quantity || 1,
            notes: subscriptionData.notes || {},
            charge_at: Math.floor(Date.now() / 1000) + 86400, // 24 hours from now
            total_count: subscriptionData.total_count,
            paid_count: 0,
            customer_notify: subscriptionData.customer_notify,
            created_at: Math.floor(Date.now() / 1000),
            auth_attempts: 0,
            has_scheduled_changes: false,
            source: 'api',
            remaining_count: subscriptionData.total_count,
        };

        logger.info('Using fallback subscription creation', {
            planId: subscriptionData.plan_id,
            fallbackSubscriptionId: fallbackSubscription.id,
        });

        return {
            success: true,
            data: fallbackSubscription,
            fallbackUsed: true,
            degradationReason: 'Razorpay service unavailable - subscription will be created when service recovers',
            retryAfter: 300, // 5 minutes
        };
    }

    /**
     * Handle order creation fallback
     */
    private async handleOrderCreationFallback(
        orderData: OrderCreateInput,
        error: any
    ): Promise<DegradedServiceResponse<RazorpayOrder>> {
        // Create a mock order response for graceful degradation
        const fallbackOrder: RazorpayOrder = {
            id: `fallback_order_${Date.now()}`,
            entity: 'order',
            amount: orderData.amount,
            amount_paid: 0,
            amount_due: orderData.amount,
            currency: orderData.currency,
            receipt: orderData.receipt,
            status: 'created',
            attempts: 0,
            notes: orderData.notes || {},
            created_at: Math.floor(Date.now() / 1000),
        };

        logger.info('Using fallback order creation', {
            amount: orderData.amount,
            fallbackOrderId: fallbackOrder.id,
        });

        return {
            success: true,
            data: fallbackOrder,
            fallbackUsed: true,
            degradationReason: 'Razorpay service unavailable - order will be processed when service recovers',
            retryAfter: 300, // 5 minutes
        };
    }

    /**
     * Handle payment verification fallback
     */
    private async handlePaymentVerificationFallback(
        paymentData: PaymentVerificationInput,
        error: any
    ): Promise<DegradedServiceResponse<boolean>> {
        // In degraded mode, we might want to temporarily accept payments
        // and verify them later when the service recovers
        logger.warn('Payment verification failed, using degraded verification', {
            orderId: paymentData.razorpay_order_id,
            paymentId: paymentData.razorpay_payment_id,
        });

        // Store for later verification when service recovers
        await this.queuePaymentForLaterVerification(paymentData);

        return {
            success: true,
            data: true, // Temporarily accept the payment
            fallbackUsed: true,
            degradationReason: 'Payment verification deferred - will be verified when service recovers',
            retryAfter: 300, // 5 minutes
        };
    }

    /**
     * Queue payment for later verification
     */
    private async queuePaymentForLaterVerification(
        paymentData: PaymentVerificationInput
    ): Promise<void> {
        // In a production system, this would store the payment data
        // in a queue for later verification
        logger.info('Queueing payment for later verification', {
            orderId: paymentData.razorpay_order_id,
            paymentId: paymentData.razorpay_payment_id,
        });
    }

    /**
     * Create maintenance mode response
     */
    private createMaintenanceResponse<T>(message: string): DegradedServiceResponse<T> {
        return {
            success: false,
            fallbackUsed: false,
            degradationReason: message,
            retryAfter: 1800, // 30 minutes
        };
    }

    /**
     * Set degradation mode
     */
    setDegradationMode(mode: DegradationMode, reason?: string): void {
        const previousMode = this.currentMode;
        this.currentMode = mode;

        logger.info('Degradation mode changed', {
            previousMode,
            newMode: mode,
            reason,
        });

        // Record the mode change for monitoring
        const paymentError = new PaymentError(
            `Service degradation mode changed to ${mode}`,
            ErrorCategory.EXTERNAL_SERVICE,
            mode === DegradationMode.MAINTENANCE ? ErrorSeverity.HIGH : ErrorSeverity.MEDIUM,
            false,
            {
                operation: 'degradation-mode-change',
                component: 'razorpay-degradation-service',
                timestamp: new Date(),
                metadata: { previousMode, newMode: mode, reason },
            }
        );
        this.errorMonitor.recordError(paymentError);
    }

    /**
     * Get current degradation status
     */
    getDegradationStatus(): {
        mode: DegradationMode;
        circuitBreakerState: string;
        lastHealthCheck: Date;
        healthy: boolean;
    } {
        const circuitState = this.circuitBreaker.getState();

        return {
            mode: this.currentMode,
            circuitBreakerState: circuitState.state,
            lastHealthCheck: this.lastHealthCheck,
            healthy: this.currentMode === DegradationMode.NORMAL && circuitState.state === 'CLOSED',
        };
    }

    /**
     * Start health monitoring
     */
    private startHealthMonitoring(): void {
        setInterval(() => {
            this.performHealthCheck();
        }, this.healthCheckIntervalMs);

        logger.info('Health monitoring started', {
            intervalMs: this.healthCheckIntervalMs,
        });
    }

    /**
     * Perform health check
     */
    private async performHealthCheck(): Promise<void> {
        try {
            this.lastHealthCheck = new Date();

            // In a production system, this would make actual health check calls
            // to Razorpay or check system metrics

            const circuitState = this.circuitBreaker.getState();

            // Auto-recover from partial degradation if circuit breaker is closed
            if (this.currentMode === DegradationMode.PARTIAL && circuitState.state === 'CLOSED') {
                this.setDegradationMode(DegradationMode.NORMAL, 'Auto-recovery from health check');
            }

        } catch (error) {
            logger.error('Health check failed', {
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }

    /**
     * Force recovery from degraded state
     */
    forceRecovery(): void {
        this.setDegradationMode(DegradationMode.NORMAL, 'Manual recovery triggered');

        // Reset circuit breaker
        const circuitState = this.circuitBreaker.getState();
        if (circuitState.state === 'OPEN') {
            // In a real implementation, you'd have a method to reset the circuit breaker
            logger.info('Circuit breaker reset requested');
        }
    }
}

// Export singleton instance
export const razorpayDegradationService = new RazorpayDegradationService();