/**
 * Customer Data Consistency Integration Example
 * Shows how to integrate the customer data consistency service with existing payment flows
 */

import { PrismaClient } from '@prisma/client';
import { logger } from '../logger';
import { CustomerDataSyncManager, validateCustomerForPayment } from '../utils/customer-data-sync';
import { CustomerDataConsistencyService } from './customer-data-consistency';
import { RazorpayService } from './razorpay';

/**
 * Enhanced Payment Method Service with Customer Data Consistency
 * This example shows how to integrate consistency checks into existing payment flows
 */
export class EnhancedPaymentMethodService {
    private consistencyService: CustomerDataConsistencyService;
    private syncManager: CustomerDataSyncManager;

    constructor(
        private prisma: PrismaClient,
        private razorpayService: RazorpayService
    ) {
        this.consistencyService = new CustomerDataConsistencyService(prisma, razorpayService);
        this.syncManager = new CustomerDataSyncManager(prisma, razorpayService);
    }

    /**
     * Create payment method with customer data validation
     */
    async createPaymentMethodWithValidation(userId: string, paymentMethodData: any) {
        try {
            logger.info('Creating payment method with customer data validation', { userId });

            // Step 1: Validate customer data before proceeding
            const validationResult = await validateCustomerForPayment(userId, this.prisma, this.razorpayService);

            if (!validationResult.canProceed) {
                throw new Error(`Cannot create payment method: ${validationResult.message}`);
            }

            // Step 2: Validate and sync customer data if needed
            const syncResult = await this.syncManager.validateAndSyncCustomer(userId);

            if (!syncResult.success) {
                logger.warn('Customer sync failed, but proceeding with payment method creation', {
                    userId,
                    errors: syncResult.errors
                });
            } else if (syncResult.changesApplied > 0) {
                logger.info('Customer data synchronized before payment method creation', {
                    userId,
                    changesApplied: syncResult.changesApplied
                });
            }

            // Step 3: Create the payment method (existing logic would go here)
            // This is where you would call your existing payment method creation logic
            logger.info('Payment method creation would proceed here', { userId });

            return {
                success: true,
                paymentMethodId: 'pm_example_123',
                customerDataSynced: syncResult.success,
                changesApplied: syncResult.changesApplied
            };

        } catch (error: any) {
            logger.error('Failed to create payment method with validation', {
                userId,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Validate customer after Razorpay customer creation
     */
    async validateAfterCustomerCreation(userId: string, customerId: string) {
        try {
            logger.info('Validating customer after creation', { userId, customerId });

            const validation = await this.syncManager.validateAfterCustomerCreation(userId, customerId);

            if (!validation.isValid) {
                logger.error('Customer validation failed after creation', {
                    userId,
                    customerId,
                    issues: validation.issues
                });

                // Attempt to fix the issues
                if (validation.needsSync) {
                    const syncResult = await this.syncManager.validateAndSyncCustomer(userId);
                    if (syncResult.success) {
                        logger.info('Customer data synchronized after creation', {
                            userId,
                            customerId,
                            changesApplied: syncResult.changesApplied
                        });
                    }
                }
            }

            return validation;

        } catch (error: any) {
            logger.error('Failed to validate customer after creation', {
                userId,
                customerId,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Generate customer health report
     */
    async generateCustomerHealthReport() {
        try {
            logger.info('Generating customer health report');

            const healthReport = await this.syncManager.generateHealthReport();

            logger.info('Customer health report generated', {
                overallHealth: healthReport.overallHealth,
                totalCustomers: healthReport.summary.totalCustomers,
                healthyCustomers: healthReport.summary.healthyCustomers
            });

            return healthReport;

        } catch (error: any) {
            logger.error('Failed to generate customer health report', {
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Perform bulk customer data validation and sync
     */
    async performBulkCustomerSync(userIds: string[]) {
        try {
            logger.info('Starting bulk customer sync', { userCount: userIds.length });

            const results = [];

            for (const userId of userIds) {
                try {
                    const syncResult = await this.syncManager.validateAndSyncCustomer(userId);
                    results.push({
                        userId,
                        success: syncResult.success,
                        changesApplied: syncResult.changesApplied,
                        errors: syncResult.errors
                    });

                    // Add a small delay to avoid overwhelming the API
                    await new Promise(resolve => setTimeout(resolve, 100));

                } catch (error: any) {
                    results.push({
                        userId,
                        success: false,
                        changesApplied: 0,
                        errors: [error.message]
                    });
                }
            }

            const successCount = results.filter(r => r.success).length;
            const totalChanges = results.reduce((sum, r) => sum + r.changesApplied, 0);

            logger.info('Bulk customer sync completed', {
                totalUsers: userIds.length,
                successCount,
                totalChanges
            });

            return {
                totalUsers: userIds.length,
                successCount,
                failureCount: userIds.length - successCount,
                totalChanges,
                results
            };

        } catch (error: any) {
            logger.error('Failed to perform bulk customer sync', {
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Validate specific customer data integrity
     */
    async validateCustomerIntegrity(userId: string) {
        try {
            logger.info('Validating customer data integrity', { userId });

            const validation = await this.consistencyService.validateCustomerDataIntegrity(userId);

            logger.info('Customer data integrity validation completed', {
                userId,
                isValid: validation.isValid,
                errorsCount: validation.errors.length,
                warningsCount: validation.warnings.length,
                inconsistenciesCount: validation.inconsistencies.length
            });

            return validation;

        } catch (error: any) {
            logger.error('Failed to validate customer data integrity', {
                userId,
                error: error.message
            });
            throw error;
        }
    }

    /**
     * Reconcile customer data inconsistencies
     */
    async reconcileCustomerInconsistencies(userId: string, autoResolve: boolean = true) {
        try {
            logger.info('Reconciling customer data inconsistencies', { userId, autoResolve });

            const reconciliation = await this.consistencyService.reconcileCustomerData(userId, autoResolve);

            logger.info('Customer data reconciliation completed', {
                userId,
                success: reconciliation.success,
                changesApplied: reconciliation.changes.length,
                errorsCount: reconciliation.errors.length
            });

            return reconciliation;

        } catch (error: any) {
            logger.error('Failed to reconcile customer data inconsistencies', {
                userId,
                error: error.message
            });
            throw error;
        }
    }
}

/**
 * Example usage of the customer data consistency service
 */
export async function exampleUsage(prisma: PrismaClient, razorpayService: RazorpayService) {
    const enhancedService = new EnhancedPaymentMethodService(prisma, razorpayService);

    try {
        // Example 1: Create payment method with validation
        const paymentMethodResult = await enhancedService.createPaymentMethodWithValidation('user-123', {
            type: 'card',
            token: 'token_123'
        });
        console.log('Payment method created:', paymentMethodResult);

        // Example 2: Validate customer integrity
        const integrityResult = await enhancedService.validateCustomerIntegrity('user-123');
        console.log('Customer integrity:', integrityResult);

        // Example 3: Generate health report
        const healthReport = await enhancedService.generateCustomerHealthReport();
        console.log('Health report:', healthReport);

        // Example 4: Bulk sync customers
        const bulkSyncResult = await enhancedService.performBulkCustomerSync(['user-123', 'user-456']);
        console.log('Bulk sync result:', bulkSyncResult);

    } catch (error) {
        console.error('Example usage failed:', error);
    }
}

/**
 * Scheduled task example for regular customer data maintenance
 */
export async function scheduledCustomerDataMaintenance(prisma: PrismaClient, razorpayService: RazorpayService) {
    const enhancedService = new EnhancedPaymentMethodService(prisma, razorpayService);

    try {
        logger.info('Starting scheduled customer data maintenance');

        // Generate health report
        const healthReport = await enhancedService.generateCustomerHealthReport();

        // If there are issues, perform targeted maintenance
        if (healthReport.overallHealth !== 'healthy') {
            logger.warn('Customer data health issues detected', {
                overallHealth: healthReport.overallHealth,
                customersWithErrors: healthReport.summary.customersWithErrors,
                customersWithWarnings: healthReport.summary.customersWithWarnings
            });

            // Get users with payment methods that might need sync
            const usersWithPaymentMethods = await prisma.user.findMany({
                where: {
                    paymentMethods: {
                        some: {
                            isActive: true
                        }
                    }
                },
                select: { id: true },
                take: 100 // Limit to avoid overwhelming the system
            });

            const userIds = usersWithPaymentMethods.map(u => u.id);

            if (userIds.length > 0) {
                const bulkSyncResult = await enhancedService.performBulkCustomerSync(userIds);

                logger.info('Scheduled maintenance completed', {
                    processedUsers: bulkSyncResult.totalUsers,
                    successfulSyncs: bulkSyncResult.successCount,
                    totalChanges: bulkSyncResult.totalChanges
                });
            }
        } else {
            logger.info('Customer data health is good, no maintenance needed');
        }

    } catch (error: any) {
        logger.error('Scheduled customer data maintenance failed', {
            error: error.message
        });
    }
}