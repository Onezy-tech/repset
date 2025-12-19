/**
 * Customer Data Synchronization Utilities
 * Helper functions for integrating customer data consistency checks with existing services
 */

import {  PrismaClient  } from "@/lib/prisma/generated/client.js";
import { logger } from '../logger';
import { CustomerDataConsistencyService } from '../services/customer-data-consistency';
import { RazorpayService } from '../services/razorpay';

/**
 * Customer sync configuration
 */
export interface CustomerSyncConfig {
    autoResolveInconsistencies: boolean;
    validateOnPaymentMethodCreation: boolean;
    validateOnCustomerCreation: boolean;
    syncIntervalHours: number;
    maxRetries: number;
}

/**
 * Default customer sync configuration
 */
export const DEFAULT_CUSTOMER_SYNC_CONFIG: CustomerSyncConfig = {
    autoResolveInconsistencies: true,
    validateOnPaymentMethodCreation: true,
    validateOnCustomerCreation: true,
    syncIntervalHours: 24,
    maxRetries: 3
};

/**
 * Customer sync result
 */
export interface CustomerSyncResult {
    success: boolean;
    userId: string;
    validationPassed: boolean;
    reconciliationPassed: boolean;
    changesApplied: number;
    errors: string[];
    warnings: string[];
}

/**
 * Customer Data Sync Manager
 * Provides high-level functions for customer data synchronization
 */
export class CustomerDataSyncManager {
    private consistencyService: CustomerDataConsistencyService;

    constructor(
        private prisma: PrismaClient,
        private razorpayService: RazorpayService,
        private config: CustomerSyncConfig = DEFAULT_CUSTOMER_SYNC_CONFIG
    ) {
        this.consistencyService = new CustomerDataConsistencyService(prisma, razorpayService);
    }

    /**
     * Validate and sync customer data for a user
     * This is the main entry point for customer data consistency checks
     */
    async validateAndSyncCustomer(userId: string): Promise<CustomerSyncResult> {
        try {
            logger.info('Starting customer validation and sync', { userId });

            const result: CustomerSyncResult = {
                success: false,
                userId,
                validationPassed: false,
                reconciliationPassed: false,
                changesApplied: 0,
                errors: [],
                warnings: []
            };

            // Step 1: Validate customer data integrity
            const validation = await this.consistencyService.validateCustomerDataIntegrity(userId);
            result.validationPassed = validation.isValid;
            result.errors.push(...validation.errors);
            result.warnings.push(...validation.warnings);

            if (!validation.isValid && validation.errors.length > 0) {
                logger.error('Customer validation failed', {
                    userId,
                    errors: validation.errors
                });
                return result;
            }

            // Step 2: Reconcile inconsistencies if found
            if (validation.inconsistencies.length > 0) {
                logger.info('Found customer data inconsistencies, attempting reconciliation', {
                    userId,
                    inconsistenciesCount: validation.inconsistencies.length
                });

                const reconciliation = await this.consistencyService.reconcileCustomerData(
                    userId,
                    this.config.autoResolveInconsistencies
                );

                result.reconciliationPassed = reconciliation.success;
                result.changesApplied = reconciliation.changes.length;
                result.errors.push(...reconciliation.errors);
                result.warnings.push(...reconciliation.warnings);

                if (!reconciliation.success) {
                    logger.error('Customer reconciliation failed', {
                        userId,
                        errors: reconciliation.errors
                    });
                    return result;
                }
            } else {
                result.reconciliationPassed = true;
            }

            result.success = result.validationPassed && result.reconciliationPassed;

            logger.info('Customer validation and sync completed', {
                userId,
                success: result.success,
                changesApplied: result.changesApplied
            });

            return result;

        } catch (error: any) {
            logger.error('Failed to validate and sync customer', {
                userId,
                error: error.message
            });

            return {
                success: false,
                userId,
                validationPassed: false,
                reconciliationPassed: false,
                changesApplied: 0,
                errors: [`Sync failed: ${error.message}`],
                warnings: []
            };
        }
    }

    /**
     * Validate customer data before payment method creation
     * This should be called before creating new payment methods
     */
    async validateBeforePaymentMethodCreation(userId: string): Promise<{
        canProceed: boolean;
        issues: string[];
        recommendations: string[];
    }> {
        try {
            if (!this.config.validateOnPaymentMethodCreation) {
                return {
                    canProceed: true,
                    issues: [],
                    recommendations: []
                };
            }

            logger.info('Validating customer before payment method creation', { userId });

            const validation = await this.consistencyService.validateCustomerDataIntegrity(userId);
            const issues: string[] = [];
            const recommendations: string[] = [];

            // Check for critical issues that would prevent payment method creation
            const criticalInconsistencies = validation.inconsistencies.filter(
                inc => inc.severity === 'high' && !inc.canAutoResolve
            );

            if (criticalInconsistencies.length > 0) {
                issues.push('Critical customer data inconsistencies detected');
                recommendations.push('Contact support to resolve customer data conflicts');
            }

            // Check for multiple customer IDs
            const multipleCustomerIssue = validation.inconsistencies.find(
                inc => inc.field === 'razorpayCustomerId'
            );
            if (multipleCustomerIssue) {
                issues.push('Multiple Razorpay customer accounts detected');
                recommendations.push('Resolve duplicate customer accounts before proceeding');
            }

            // Check for orphaned customer references
            const orphanedCustomerIssue = validation.inconsistencies.find(
                inc => inc.field === 'customer_existence'
            );
            if (orphanedCustomerIssue) {
                issues.push('Invalid customer reference detected');
                recommendations.push('Customer data will be cleaned up automatically');
            }

            const canProceed = issues.length === 0 ||
                validation.inconsistencies.every(inc => inc.canAutoResolve);

            logger.info('Payment method creation validation completed', {
                userId,
                canProceed,
                issuesCount: issues.length
            });

            return {
                canProceed,
                issues,
                recommendations
            };

        } catch (error: any) {
            logger.error('Failed to validate before payment method creation', {
                userId,
                error: error.message
            });

            return {
                canProceed: false,
                issues: [`Validation failed: ${error.message}`],
                recommendations: ['Try again or contact support']
            };
        }
    }

    /**
     * Validate customer data after customer creation
     * This should be called after creating new Razorpay customers
     */
    async validateAfterCustomerCreation(userId: string, customerId: string): Promise<{
        isValid: boolean;
        needsSync: boolean;
        issues: string[];
    }> {
        try {
            if (!this.config.validateOnCustomerCreation) {
                return {
                    isValid: true,
                    needsSync: false,
                    issues: []
                };
            }

            logger.info('Validating customer after creation', { userId, customerId });

            const validation = await this.consistencyService.validateCustomerDataIntegrity(userId);
            const issues: string[] = [];

            // Check if the new customer is properly linked
            const hasValidCustomerLink = await this.verifyCustomerLink(userId, customerId);
            if (!hasValidCustomerLink) {
                issues.push('New customer is not properly linked to local account');
            }

            // Check for any remaining inconsistencies
            const autoResolvableInconsistencies = validation.inconsistencies.filter(
                inc => inc.canAutoResolve
            );

            if (autoResolvableInconsistencies.length > 0) {
                issues.push(`${autoResolvableInconsistencies.length} minor inconsistencies detected`);
            }

            const isValid = validation.isValid && hasValidCustomerLink;
            const needsSync = autoResolvableInconsistencies.length > 0;

            logger.info('Post-creation validation completed', {
                userId,
                customerId,
                isValid,
                needsSync,
                issuesCount: issues.length
            });

            return {
                isValid,
                needsSync,
                issues
            };

        } catch (error: any) {
            logger.error('Failed to validate after customer creation', {
                userId,
                customerId,
                error: error.message
            });

            return {
                isValid: false,
                needsSync: true,
                issues: [`Validation failed: ${error.message}`]
            };
        }
    }

    /**
     * Verify that a customer is properly linked to a local account
     */
    private async verifyCustomerLink(userId: string, customerId: string): Promise<boolean> {
        try {
            // Check if there's a payment method with this customer ID
            const paymentMethod = await this.prisma.paymentMethod.findFirst({
                where: {
                    userId,
                    razorpayCustomerId: customerId,
                    isActive: true
                }
            });

            if (!paymentMethod) {
                return false;
            }

            // Verify the customer exists in Razorpay and has correct user reference
            const razorpayCustomer = await this.razorpayService.getCustomer(customerId);
            const notes = razorpayCustomer.notes || {};

            return notes.user_id === userId;

        } catch (error: any) {
            logger.warn('Failed to verify customer link', {
                userId,
                customerId,
                error: error.message
            });
            return false;
        }
    }

    /**
     * Generate a customer sync health report
     */
    async generateHealthReport(): Promise<{
        overallHealth: 'healthy' | 'warning' | 'critical';
        summary: {
            totalCustomers: number;
            healthyCustomers: number;
            customersWithWarnings: number;
            customersWithErrors: number;
        };
        recommendations: string[];
    }> {
        try {
            logger.info('Generating customer sync health report');

            const consistencyReport = await this.consistencyService.generateConsistencyReport();

            const summary = {
                totalCustomers: consistencyReport.totalCustomers,
                healthyCustomers: consistencyReport.syncedCustomers,
                customersWithWarnings: consistencyReport.pendingCustomers,
                customersWithErrors: consistencyReport.conflictedCustomers + consistencyReport.orphanedLocalCustomers
            };

            const recommendations: string[] = [];

            // Determine overall health
            let overallHealth: 'healthy' | 'warning' | 'critical' = 'healthy';

            if (summary.customersWithErrors > 0) {
                overallHealth = 'critical';
                recommendations.push('Resolve customer data conflicts immediately');
                recommendations.push('Check for orphaned customer references');
            } else if (summary.customersWithWarnings > 0) {
                overallHealth = 'warning';
                recommendations.push('Schedule customer data synchronization');
                recommendations.push('Review customer data inconsistencies');
            }

            // Add specific recommendations based on inconsistencies
            const highSeverityInconsistencies = consistencyReport.inconsistencies.filter(
                inc => inc.severity === 'high'
            );

            if (highSeverityInconsistencies.length > 0) {
                recommendations.push(`Address ${highSeverityInconsistencies.length} high-priority data inconsistencies`);
            }

            const autoResolvableInconsistencies = consistencyReport.inconsistencies.filter(
                inc => inc.canAutoResolve
            );

            if (autoResolvableInconsistencies.length > 0) {
                recommendations.push(`${autoResolvableInconsistencies.length} inconsistencies can be auto-resolved`);
            }

            logger.info('Customer sync health report generated', {
                overallHealth,
                totalCustomers: summary.totalCustomers,
                healthyCustomers: summary.healthyCustomers
            });

            return {
                overallHealth,
                summary,
                recommendations
            };

        } catch (error: any) {
            logger.error('Failed to generate customer sync health report', {
                error: error.message
            });

            return {
                overallHealth: 'critical',
                summary: {
                    totalCustomers: 0,
                    healthyCustomers: 0,
                    customersWithWarnings: 0,
                    customersWithErrors: 0
                },
                recommendations: ['Unable to generate health report - check system status']
            };
        }
    }
}

/**
 * Create a customer data sync manager instance
 */
export function createCustomerDataSyncManager(
    prisma: PrismaClient,
    razorpayService: RazorpayService,
    config?: Partial<CustomerSyncConfig>
): CustomerDataSyncManager {
    const finalConfig = { ...DEFAULT_CUSTOMER_SYNC_CONFIG, ...config };
    return new CustomerDataSyncManager(prisma, razorpayService, finalConfig);
}

/**
 * Utility function to validate customer before payment operations
 */
export async function validateCustomerForPayment(
    userId: string,
    prisma: PrismaClient,
    razorpayService: RazorpayService
): Promise<{ canProceed: boolean; message?: string }> {
    try {
        const syncManager = createCustomerDataSyncManager(prisma, razorpayService);
        const validation = await syncManager.validateBeforePaymentMethodCreation(userId);

        if (!validation.canProceed) {
            return {
                canProceed: false,
                message: validation.issues.join('; ')
            };
        }

        return { canProceed: true };

    } catch (error: any) {
        logger.error('Failed to validate customer for payment', {
            userId,
            error: error.message
        });

        return {
            canProceed: false,
            message: 'Unable to validate customer data'
        };
    }
}