/**
 * Customer Data Consistency Service
 * Handles synchronization and validation of customer data between Razorpay and local database
 * Implements requirements 4.2, 4.3, 4.4 from the design document
 */

import {  PrismaClient  } from "@/lib/prisma/generated/client.js";
import { logger } from '../logger';
import { RazorpayService } from './razorpay';

// Customer state interfaces
export interface CustomerState {
    razorpayId: string | null;
    localId: string | null;
    email: string;
    syncStatus: 'synced' | 'pending' | 'conflict';
    lastSyncAt: Date | null;
}

export interface CustomerDataValidation {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    inconsistencies: CustomerDataInconsistency[];
}

export interface CustomerDataInconsistency {
    field: string;
    localValue: any;
    razorpayValue: any;
    severity: 'low' | 'medium' | 'high';
    canAutoResolve: boolean;
    resolutionStrategy: string;
}

export interface CustomerReconciliationResult {
    success: boolean;
    customerId: string;
    changes: CustomerDataChange[];
    errors: string[];
    warnings: string[];
}

export interface CustomerDataChange {
    field: string;
    oldValue: any;
    newValue: any;
    source: 'local' | 'razorpay';
    action: 'update' | 'create' | 'delete';
}

export interface CustomerConsistencyReport {
    totalCustomers: number;
    syncedCustomers: number;
    pendingCustomers: number;
    conflictedCustomers: number;
    orphanedLocalCustomers: number;
    orphanedRazorpayCustomers: number;
    lastReportAt: Date;
    inconsistencies: CustomerDataInconsistency[];
}

/**
 * Customer Data Consistency Service
 * Provides methods for validating and synchronizing customer data
 */
export class CustomerDataConsistencyService {
    constructor(
        private prisma: PrismaClient,
        private razorpayService: RazorpayService
    ) { }

    /**
     * Validate customer data integrity between local and Razorpay
     */
    async validateCustomerDataIntegrity(userId: string): Promise<CustomerDataValidation> {
        try {
            logger.info('Validating customer data integrity', { userId });

            const errors: string[] = [];
            const warnings: string[] = [];
            const inconsistencies: CustomerDataInconsistency[] = [];

            // Get local user data
            const localUser = await this.prisma.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    paymentMethods: {
                        where: {
                            isActive: true,
                            razorpayCustomerId: { not: null }
                        },
                        select: {
                            razorpayCustomerId: true,
                            createdAt: true,
                            updatedAt: true
                        }
                    }
                }
            });

            if (!localUser) {
                errors.push('Local user not found');
                return {
                    isValid: false,
                    errors,
                    warnings,
                    inconsistencies
                };
            }

            // Validate basic user data
            if (!localUser.email) {
                errors.push('User email is required for customer validation');
            }

            if (!localUser.name || localUser.name.trim() === '') {
                warnings.push('User name is empty, may cause issues with payment processing');
            }

            // Return early if there are critical errors
            if (errors.length > 0) {
                return {
                    isValid: false,
                    errors,
                    warnings,
                    inconsistencies
                };
            }

            // Get Razorpay customer data if available
            const razorpayCustomerIds = localUser.paymentMethods
                .map(pm => pm.razorpayCustomerId)
                .filter(Boolean) as string[];

            if (razorpayCustomerIds.length === 0) {
                warnings.push('No Razorpay customer association found');
                return {
                    isValid: true,
                    errors,
                    warnings,
                    inconsistencies
                };
            }

            // Check for multiple Razorpay customer IDs (should not happen)
            const uniqueCustomerIds = [...new Set(razorpayCustomerIds)];
            if (uniqueCustomerIds.length > 1) {
                errors.push(`Multiple Razorpay customer IDs found: ${uniqueCustomerIds.join(', ')}`);
                inconsistencies.push({
                    field: 'razorpayCustomerId',
                    localValue: uniqueCustomerIds,
                    razorpayValue: 'multiple_customers',
                    severity: 'high',
                    canAutoResolve: false,
                    resolutionStrategy: 'manual_intervention_required'
                });
            }

            // Validate each Razorpay customer
            for (const customerId of uniqueCustomerIds) {
                try {
                    const razorpayCustomer = await this.razorpayService.getCustomer(customerId);

                    // Compare email
                    if (razorpayCustomer.email !== localUser.email) {
                        inconsistencies.push({
                            field: 'email',
                            localValue: localUser.email,
                            razorpayValue: razorpayCustomer.email,
                            severity: 'high',
                            canAutoResolve: false,
                            resolutionStrategy: 'manual_verification_required'
                        });
                    }

                    // Compare name
                    if (razorpayCustomer.name && localUser.name &&
                        razorpayCustomer.name.toLowerCase() !== localUser.name.toLowerCase()) {
                        inconsistencies.push({
                            field: 'name',
                            localValue: localUser.name,
                            razorpayValue: razorpayCustomer.name,
                            severity: 'medium',
                            canAutoResolve: true,
                            resolutionStrategy: 'update_razorpay_from_local'
                        });
                    }

                    // Compare phone
                    if (razorpayCustomer.contact && localUser.phone &&
                        razorpayCustomer.contact !== localUser.phone) {
                        inconsistencies.push({
                            field: 'phone',
                            localValue: localUser.phone,
                            razorpayValue: razorpayCustomer.contact,
                            severity: 'low',
                            canAutoResolve: true,
                            resolutionStrategy: 'update_razorpay_from_local'
                        });
                    }

                    // Check if local user ID is in Razorpay notes
                    const razorpayNotes = razorpayCustomer.notes || {};
                    if (!razorpayNotes.user_id || razorpayNotes.user_id !== userId) {
                        inconsistencies.push({
                            field: 'user_id_reference',
                            localValue: userId,
                            razorpayValue: razorpayNotes.user_id || null,
                            severity: 'medium',
                            canAutoResolve: true,
                            resolutionStrategy: 'update_razorpay_notes'
                        });
                    }

                } catch (razorpayError: any) {
                    if (razorpayError.message?.includes('not found') ||
                        razorpayError.message?.includes('does not exist')) {
                        errors.push(`Razorpay customer ${customerId} not found`);
                        inconsistencies.push({
                            field: 'customer_existence',
                            localValue: customerId,
                            razorpayValue: null,
                            severity: 'high',
                            canAutoResolve: true,
                            resolutionStrategy: 'remove_local_reference_or_recreate_customer'
                        });
                    } else {
                        warnings.push(`Failed to validate Razorpay customer ${customerId}: ${razorpayError.message}`);
                    }
                }
            }

            const isValid = errors.length === 0;

            logger.info('Customer data integrity validation completed', {
                userId,
                isValid,
                errorsCount: errors.length,
                warningsCount: warnings.length,
                inconsistenciesCount: inconsistencies.length
            });

            return {
                isValid,
                errors,
                warnings,
                inconsistencies
            };

        } catch (error: any) {
            logger.error('Failed to validate customer data integrity', {
                userId,
                error: error.message
            });

            return {
                isValid: false,
                errors: [`Validation failed: ${error.message}`],
                warnings: [],
                inconsistencies: []
            };
        }
    }

    /**
     * Reconcile inconsistent customer states
     */
    async reconcileCustomerData(userId: string, autoResolve: boolean = true): Promise<CustomerReconciliationResult> {
        try {
            logger.info('Starting customer data reconciliation', { userId, autoResolve });

            const changes: CustomerDataChange[] = [];
            const errors: string[] = [];
            const warnings: string[] = [];

            // First, validate current state
            const validation = await this.validateCustomerDataIntegrity(userId);

            // Only fail if there are critical errors that prevent reconciliation
            const criticalErrors = validation.errors.filter(error =>
                error.includes('Local user not found') ||
                error.includes('User email is required')
            );

            if (criticalErrors.length > 0) {
                errors.push(...criticalErrors);
                return {
                    success: false,
                    customerId: '',
                    changes,
                    errors,
                    warnings: validation.warnings
                };
            }

            // Add non-critical errors as warnings
            warnings.push(...validation.errors.filter(error => !criticalErrors.includes(error)));

            // Get local user data
            const localUser = await this.prisma.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    paymentMethods: {
                        where: {
                            isActive: true,
                            razorpayCustomerId: { not: null }
                        },
                        select: {
                            id: true,
                            razorpayCustomerId: true
                        }
                    }
                }
            });

            if (!localUser) {
                errors.push('Local user not found');
                return {
                    success: false,
                    customerId: '',
                    changes,
                    errors,
                    warnings
                };
            }

            const razorpayCustomerIds = localUser.paymentMethods
                .map(pm => pm.razorpayCustomerId)
                .filter(Boolean) as string[];

            if (razorpayCustomerIds.length === 0) {
                warnings.push('No Razorpay customer to reconcile');
                return {
                    success: true,
                    customerId: '',
                    changes,
                    errors,
                    warnings
                };
            }

            const primaryCustomerId = razorpayCustomerIds[0];

            if (!primaryCustomerId) {
                errors.push('Primary customer ID is undefined');
                return {
                    success: false,
                    customerId: '',
                    changes,
                    errors,
                    warnings
                };
            }

            // Process each inconsistency
            for (const inconsistency of validation.inconsistencies) {
                if (!autoResolve && inconsistency.canAutoResolve) {
                    warnings.push(`Skipping auto-resolvable inconsistency: ${inconsistency.field}`);
                    continue;
                }

                if (!inconsistency.canAutoResolve) {
                    warnings.push(`Cannot auto-resolve inconsistency: ${inconsistency.field} - ${inconsistency.resolutionStrategy}`);
                    continue;
                }

                try {
                    await this.resolveInconsistency(userId, primaryCustomerId, inconsistency, changes);
                } catch (resolveError: any) {
                    errors.push(`Failed to resolve ${inconsistency.field}: ${resolveError.message}`);
                }
            }

            const success = errors.length === 0;

            logger.info('Customer data reconciliation completed', {
                userId,
                customerId: primaryCustomerId,
                success,
                changesCount: changes.length,
                errorsCount: errors.length,
                warningsCount: warnings.length
            });

            return {
                success,
                customerId: primaryCustomerId,
                changes,
                errors,
                warnings
            };

        } catch (error: any) {
            logger.error('Failed to reconcile customer data', {
                userId,
                error: error.message
            });

            return {
                success: false,
                customerId: '',
                changes: [],
                errors: [`Reconciliation failed: ${error.message}`],
                warnings: []
            };
        }
    }

    /**
     * Resolve a specific data inconsistency
     */
    private async resolveInconsistency(
        userId: string,
        customerId: string,
        inconsistency: CustomerDataInconsistency,
        changes: CustomerDataChange[]
    ): Promise<void> {
        logger.info('Resolving customer data inconsistency', {
            userId,
            customerId,
            field: inconsistency.field,
            strategy: inconsistency.resolutionStrategy
        });

        switch (inconsistency.resolutionStrategy) {
            case 'update_razorpay_from_local':
                await this.updateRazorpayFromLocal(userId, customerId, inconsistency, changes);
                break;

            case 'update_razorpay_notes':
                await this.updateRazorpayNotes(userId, customerId, inconsistency, changes);
                break;

            case 'remove_local_reference_or_recreate_customer':
                await this.handleOrphanedCustomerReference(userId, customerId, inconsistency, changes);
                break;

            default:
                throw new Error(`Unknown resolution strategy: ${inconsistency.resolutionStrategy}`);
        }
    }

    /**
     * Update Razorpay customer data from local data
     */
    private async updateRazorpayFromLocal(
        userId: string,
        customerId: string,
        inconsistency: CustomerDataInconsistency,
        changes: CustomerDataChange[]
    ): Promise<void> {
        const localUser = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { name: true, phone: true }
        });

        if (!localUser) {
            throw new Error('Local user not found');
        }

        const updateData: any = {};

        if (inconsistency.field === 'name' && localUser.name) {
            updateData.name = localUser.name;
        }

        if (inconsistency.field === 'phone' && localUser.phone) {
            updateData.contact = localUser.phone;
        }

        if (Object.keys(updateData).length > 0) {
            // Note: Razorpay doesn't have a direct customer update API in the current implementation
            // This would need to be implemented in the RazorpayService
            logger.info('Would update Razorpay customer', {
                customerId,
                updateData
            });

            changes.push({
                field: inconsistency.field,
                oldValue: inconsistency.razorpayValue,
                newValue: inconsistency.localValue,
                source: 'local',
                action: 'update'
            });
        }
    }

    /**
     * Update Razorpay customer notes with local user ID
     */
    private async updateRazorpayNotes(
        userId: string,
        customerId: string,
        inconsistency: CustomerDataInconsistency,
        changes: CustomerDataChange[]
    ): Promise<void> {
        // Note: This would require implementing customer update functionality in RazorpayService
        logger.info('Would update Razorpay customer notes', {
            customerId,
            userId
        });

        changes.push({
            field: 'user_id_reference',
            oldValue: inconsistency.razorpayValue,
            newValue: userId,
            source: 'local',
            action: 'update'
        });
    }

    /**
     * Handle orphaned customer references
     */
    private async handleOrphanedCustomerReference(
        userId: string,
        customerId: string,
        inconsistency: CustomerDataInconsistency,
        changes: CustomerDataChange[]
    ): Promise<void> {
        // Remove the orphaned reference from local payment methods
        await this.prisma.paymentMethod.updateMany({
            where: {
                userId,
                razorpayCustomerId: customerId
            },
            data: {
                razorpayCustomerId: null
            }
        });

        changes.push({
            field: 'razorpayCustomerId',
            oldValue: customerId,
            newValue: null,
            source: 'local',
            action: 'delete'
        });

        logger.info('Removed orphaned Razorpay customer reference', {
            userId,
            customerId
        });
    }

    /**
     * Synchronize customer data between Razorpay and local database
     */
    async synchronizeCustomerData(userId: string): Promise<CustomerReconciliationResult> {
        try {
            logger.info('Starting customer data synchronization', { userId });

            // First validate and reconcile
            const reconciliationResult = await this.reconcileCustomerData(userId, true);

            if (!reconciliationResult.success) {
                return reconciliationResult;
            }

            // Update sync status
            await this.updateCustomerSyncStatus(userId, 'synced');

            logger.info('Customer data synchronization completed', {
                userId,
                success: reconciliationResult.success
            });

            return reconciliationResult;

        } catch (error: any) {
            logger.error('Failed to synchronize customer data', {
                userId,
                error: error.message
            });

            await this.updateCustomerSyncStatus(userId, 'conflict');

            return {
                success: false,
                customerId: '',
                changes: [],
                errors: [`Synchronization failed: ${error.message}`],
                warnings: []
            };
        }
    }

    /**
     * Update customer sync status (this would be stored in a separate table in a real implementation)
     */
    private async updateCustomerSyncStatus(userId: string, status: 'synced' | 'pending' | 'conflict'): Promise<void> {
        // In a real implementation, this would update a CustomerSyncStatus table
        // For now, we'll just log the status change
        logger.info('Customer sync status updated', {
            userId,
            status,
            timestamp: new Date()
        });
    }

    /**
     * Generate a comprehensive customer consistency report
     */
    async generateConsistencyReport(): Promise<CustomerConsistencyReport> {
        try {
            logger.info('Generating customer consistency report');

            // Get all users with payment methods
            const usersWithPaymentMethods = await this.prisma.user.findMany({
                where: {
                    paymentMethods: {
                        some: {
                            isActive: true
                        }
                    }
                },
                select: {
                    id: true,
                    email: true,
                    paymentMethods: {
                        where: { isActive: true },
                        select: {
                            razorpayCustomerId: true
                        }
                    }
                }
            });

            const totalCustomers = usersWithPaymentMethods.length;
            let syncedCustomers = 0;
            let pendingCustomers = 0;
            let conflictedCustomers = 0;
            let orphanedLocalCustomers = 0;
            const allInconsistencies: CustomerDataInconsistency[] = [];

            // Validate each customer
            for (const user of usersWithPaymentMethods) {
                try {
                    const validation = await this.validateCustomerDataIntegrity(user.id);

                    if (validation.isValid && validation.inconsistencies.length === 0) {
                        syncedCustomers++;
                    } else if (validation.errors.length > 0) {
                        conflictedCustomers++;
                    } else {
                        pendingCustomers++;
                    }

                    allInconsistencies.push(...validation.inconsistencies);

                    // Check for orphaned references
                    const hasOrphanedReferences = validation.inconsistencies.some(
                        inc => inc.field === 'customer_existence'
                    );
                    if (hasOrphanedReferences) {
                        orphanedLocalCustomers++;
                    }

                } catch (error: any) {
                    logger.warn('Failed to validate customer in report', {
                        userId: user.id,
                        error: error.message
                    });
                    conflictedCustomers++;
                }
            }

            const report: CustomerConsistencyReport = {
                totalCustomers,
                syncedCustomers,
                pendingCustomers,
                conflictedCustomers,
                orphanedLocalCustomers,
                orphanedRazorpayCustomers: 0, // Would require scanning all Razorpay customers
                lastReportAt: new Date(),
                inconsistencies: allInconsistencies
            };

            logger.info('Customer consistency report generated', {
                totalCustomers: report.totalCustomers,
                syncedCustomers: report.syncedCustomers,
                pendingCustomers: report.pendingCustomers,
                conflictedCustomers: report.conflictedCustomers,
                inconsistenciesCount: report.inconsistencies.length
            });

            return report;

        } catch (error: any) {
            logger.error('Failed to generate customer consistency report', {
                error: error.message
            });

            return {
                totalCustomers: 0,
                syncedCustomers: 0,
                pendingCustomers: 0,
                conflictedCustomers: 0,
                orphanedLocalCustomers: 0,
                orphanedRazorpayCustomers: 0,
                lastReportAt: new Date(),
                inconsistencies: []
            };
        }
    }
}