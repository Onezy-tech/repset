import { DiscountType, PaymentStatus, PaymentType, PrismaClient } from "@/lib/prisma/generated/client";
import { ServiceContext } from "@/server/types/serviceContext";
import { TRPCError } from "@trpc/server";
import { AuditTrailService } from "../financial/AuditTrailService";
import { FinancialCalculationService } from "../financial/FinancialCalculationService";

export interface RecordPaymentInput {
    gymSubscriptionId?: string;
    memberProfileId?: string;
    gymId: string;
    amount: number;
    paymentType: PaymentType;
    discount?: DiscountInput;
    notes?: string;
    receiptNumber?: string;
}

export interface DiscountInput {
    type: DiscountType;
    value: number; // Percentage (0-100) or fixed amount
    reason?: string;
}

export interface PaymentValidationResult {
    isValid: boolean;
    errors: string[];
    calculatedAmount?: number;
}

export interface PaymentReceipt {
    receiptNumber: string;
    paymentId: string;
    memberName: string;
    gymName: string;
    planName?: string;
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
    paymentType: PaymentType;
    paymentDate: Date;
    recordedBy: string;
    notes?: string;
}

export interface PaymentFilters {
    status?: PaymentStatus[];
    paymentType?: PaymentType[];
    memberProfileId?: string;
    gymSubscriptionId?: string;
    dateRange?: {
        start: Date;
        end: Date;
    };
    minAmount?: number;
    maxAmount?: number;
    search?: string;
}

export class PaymentProcessingService {
    private auditTrailService: AuditTrailService;
    private financialService: FinancialCalculationService;

    constructor(
        private prisma: PrismaClient,
        private userId: string,
        private adminProfileId?: string
    ) {
        this.auditTrailService = new AuditTrailService(prisma, userId);
        this.financialService = new FinancialCalculationService();
    }

    /**
     * Records a manual payment with discount calculation and validation
     */
    async recordManualPayment(input: RecordPaymentInput) {
        // Validate input
        const validationResult = await this.validatePaymentInput(input);
        if (!validationResult.isValid) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: `Payment validation failed: ${validationResult.errors.join(', ')}`
            });
        }

        // Calculate discount and final amount
        const { discountAmount, finalAmount } = await this.calculateDiscountDetails(
            input.amount,
            input.discount
        );

        // Generate receipt number if not provided
        const receiptNumber = input.receiptNumber || await this.generateReceiptNumber(input.gymId);

        // Get member and subscription details
        let memberProfile = null;
        let gymSubscription = null;

        if (input.memberProfileId) {
            memberProfile = await this.prisma.memberProfile.findUnique({
                where: { id: input.memberProfileId },
                include: { user: true }
            });
        }

        if (input.gymSubscriptionId) {
            gymSubscription = await this.prisma.gymSubscription.findUnique({
                where: { id: input.gymSubscriptionId },
                include: {
                    plan: { include: { gym: true } },
                    memberProfile: { include: { user: true } }
                }
            });

            // If subscription is provided, use its member profile
            if (gymSubscription && !memberProfile) {
                memberProfile = gymSubscription.memberProfile;
            }
        }

        // Get admin profile ID if not provided
        let recordedByAdminId = this.adminProfileId;
        if (!recordedByAdminId) {
            const adminProfile = await this.prisma.adminProfile.findUnique({
                where: { userId: this.userId }
            });
            recordedByAdminId = adminProfile?.id;
        }

        if (!recordedByAdminId) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Admin profile not found for current user"
            });
        }

        // Create payment record in a transaction to ensure consistency
        try {
            const payment = await this.prisma.$transaction(async (tx) => {
                const createdPayment = await tx.payment.create({
                    data: {
                        userId: memberProfile?.userId,
                        gymId: input.gymId,
                        gymSubscriptionId: input.gymSubscriptionId,
                        planScope: 'GYM',
                        amount: input.amount,
                        originalAmount: input.amount,
                        discountAmount,
                        discountType: input.discount?.type || null,
                        discountReason: input.discount?.reason || null,
                        finalAmount,
                        paymentType: input.paymentType,
                        isManual: true,
                        recordedByAdminId,
                        receiptNumber,
                        notes: input.notes || null,
                        status: 'CAPTURED', // Manual payments are immediately captured
                        providerOrderId: `manual_${receiptNumber}`,
                        currency: 'INR'
                    },
                    include: {
                        user: true,
                        gym: true,
                        gymSubscription: {
                            include: {
                                plan: true,
                                memberProfile: { include: { user: true } }
                            }
                        },
                        recordedByAdmin: {
                            include: { user: true }
                        }
                    }
                });

                // If payment is linked to a subscription, immediately update subscription totals within transaction
                if (input.gymSubscriptionId) {
                    const subscription = await tx.gymSubscription.findUnique({
                        where: { id: input.gymSubscriptionId },
                        include: { plan: true }
                    });

                    if (subscription) {
                        // Get all payments for this subscription (including the one we just created)
                        const allPayments = await tx.payment.findMany({
                            where: {
                                gymSubscriptionId: input.gymSubscriptionId,
                                status: 'CAPTURED'
                            }
                        });

                        const totalPaid = allPayments.reduce((sum, p) => sum + (p.finalAmount || p.amount), 0);
                        const totalDiscounts = allPayments.reduce((sum, p) => sum + (p.discountAmount || 0), 0);
                        const outstandingAmount = Math.max(0, subscription.plan.price - totalPaid - totalDiscounts);

                        // Round to 2 decimal places to avoid floating point precision issues
                        const roundedOutstanding = Math.round(outstandingAmount * 100) / 100;
                        const roundedTotalPaid = Math.round(totalPaid * 100) / 100;

                        // Determine correct status based on Requirements 5.2, 5.3, 5.7
                        let newStatus = subscription.status;
                        let newPeriodEnd = subscription.currentPeriodEnd;

                        // Use tolerance-based comparison for floating point safety (within 0.01 = 1 paisa)
                        const isFullyPaid = roundedOutstanding <= 0.01;

                        if (isFullyPaid && subscription.status !== 'ACTIVE') {
                            // Fully paid - activate subscription (Requirement 5.2)
                            newStatus = 'ACTIVE';
                            const baseDate = new Date();
                            newPeriodEnd = new Date(baseDate);
                            newPeriodEnd.setDate(newPeriodEnd.getDate() + subscription.plan.durationDays);
                        } else if (roundedTotalPaid > 0 && roundedOutstanding > 0.01 && subscription.status !== 'ACTIVE') {
                            // Has partial payment - move from any non-ACTIVE status to INACTIVE (Requirement 5.3)
                            newStatus = 'INACTIVE';
                        }

                        // Update subscription within the same transaction (totalPaid/outstandingAmount calculated dynamically)
                        await tx.gymSubscription.update({
                            where: { id: input.gymSubscriptionId },
                            data: {
                                lastPaymentDate: createdPayment.createdAt,
                                status: newStatus,
                                currentPeriodEnd: newPeriodEnd,
                                lastStatusChange: newStatus !== subscription.status ? new Date() : subscription.lastStatusChange,
                                statusChangedBy: (newStatus !== subscription.status && recordedByAdminId) ? recordedByAdminId : subscription.statusChangedBy
                            }
                        });

                    }
                }

                return createdPayment;
            });

            // Create audit log for payment creation (Requirement 8.1)
            await this.auditTrailService.logPaymentCreation({
                subscriptionId: input.gymSubscriptionId,
                paymentId: payment.id,
                amount: input.amount,
                paymentType: input.paymentType,
                discountAmount,
                finalAmount,
                reason: input.notes || 'Manual payment recorded'
            });

            // Create audit log for discount if applied
            if (input.discount && discountAmount > 0) {
                await this.auditTrailService.logDiscountApplication({
                    subscriptionId: input.gymSubscriptionId,
                    paymentId: payment.id,
                    discountType: input.discount.type,
                    discountValue: input.discount.value,
                    discountAmount,
                    originalAmount: input.amount,
                    finalAmount,
                    reason: input.discount.reason || 'Manual discount'
                });
            }

            // Create audit log for subscription status change if status changed
            if (gymSubscription && payment.gymSubscription) {
                const oldStatus = gymSubscription.status;
                const newStatus = payment.gymSubscription.status;

                if (oldStatus !== newStatus) {
                    await this.auditTrailService.logSubscriptionStatusChange({
                        subscriptionId: input.gymSubscriptionId!,
                        oldStatus,
                        newStatus,
                        reason: `Status changed due to payment: ${payment.receiptNumber}`
                    });
                }

                // Log outstanding amount adjustment (Requirement 8.4)
                // Calculate financials dynamically
                const allPayments = await this.prisma.payment.findMany({
                    where: {
                        gymSubscriptionId: input.gymSubscriptionId,
                        status: 'CAPTURED'
                    },
                    select: {
                        status: true,
                        amount: true,
                        finalAmount: true,
                        discountAmount: true
                    }
                });

                const financials = this.financialService.calculateFinancials({
                    planPrice: gymSubscription.plan.price,
                    payments: allPayments
                });

                const oldOutstanding = financials.outstandingAmount - finalAmount; // Approximate old value
                const newOutstanding = financials.outstandingAmount;

                if (oldOutstanding !== newOutstanding) {
                    await this.auditTrailService.logOutstandingAmountAdjustment({
                        subscriptionId: input.gymSubscriptionId!,
                        oldAmount: oldOutstanding,
                        newAmount: newOutstanding,
                        totalPaid: financials.totalPaid,
                        reason: `Outstanding amount updated after payment: ${payment.receiptNumber}`
                    });
                }
            }

            return payment;
        } catch (error) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error creating payment:', error);
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to create payment: ${error instanceof Error ? error.message : 'Unknown error'}`,
                cause: error
            });
        }
    }

    /**
     * Calculates discounted amount based on discount type and value
     */
    async calculateDiscountedAmount(
        originalAmount: number,
        discount?: DiscountInput
    ): Promise<number> {
        const result = await this.calculateDiscountDetails(originalAmount, discount);
        return result.finalAmount;
    }

    /**
     * Calculates discount details including discount amount and final amount
     * Uses FinancialCalculationService for consistency (Requirements: 1.1, 3.1, 3.2, 3.3)
     */
    async calculateDiscountDetails(
        originalAmount: number,
        discount?: DiscountInput
    ): Promise<{ discountAmount: number; finalAmount: number }> {
        if (!discount || discount.value <= 0) {
            return {
                discountAmount: 0,
                finalAmount: originalAmount
            };
        }

        // Use FinancialCalculationService for discount calculation
        const discountAmount = this.financialService.calculateDiscountAmount(
            originalAmount,
            discount
        );

        const finalAmount = this.financialService.calculateFinalAmount(
            originalAmount,
            discountAmount
        );

        return {
            discountAmount: Math.round(discountAmount * 100) / 100, // Round to 2 decimal places
            finalAmount: Math.round(finalAmount * 100) / 100
        };
    }

    /**
     * Links a payment to a subscription and updates subscription status
     */
    async linkPaymentToSubscription(paymentId: string, subscriptionId: string) {
        const updatedSubscription = await this.prisma.$transaction(async (tx) => {
            const payment = await tx.payment.findUnique({
                where: { id: paymentId }
            });

            const subscription = await tx.gymSubscription.findUnique({
                where: { id: subscriptionId },
                include: { plan: true }
            });

            if (!payment || !subscription) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Payment or subscription not found"
                });
            }

            // Update payment to link it to subscription if not already linked
            if (payment.gymSubscriptionId !== subscriptionId) {
                await tx.payment.update({
                    where: { id: paymentId },
                    data: { gymSubscriptionId: subscriptionId }
                });
            }

            // Recalculate totals from all linked payments to ensure accuracy
            const allPayments = await tx.payment.findMany({
                where: {
                    gymSubscriptionId: subscriptionId,
                    status: 'CAPTURED'
                }
            });

            const actualTotalPaid = allPayments.reduce((sum, p) => sum + (p.finalAmount || p.amount), 0);
            const actualTotalDiscounts = allPayments.reduce((sum, p) => sum + (p.discountAmount || 0), 0);
            const newOutstandingAmount = Math.max(0, subscription.plan.price - actualTotalPaid - actualTotalDiscounts);

            // Round to 2 decimal places to avoid floating point precision issues
            const roundedOutstanding = Math.round(newOutstandingAmount * 100) / 100;
            const roundedTotalPaid = Math.round(actualTotalPaid * 100) / 100;

            // Use tolerance-based comparison for floating point safety (within 0.01 = 1 paisa)
            const isFullyPaid = roundedOutstanding <= 0.01;

            // Determine if subscription should be activated
            const shouldActivate = subscription.status !== 'ACTIVE' && isFullyPaid;

            // Determine if subscription should be partially paid (has some payment but not fully paid)
            const hasPartialPayment = roundedTotalPaid > 0 && roundedOutstanding > 0.01;

            // Calculate new period end if activating
            let newPeriodEnd = subscription.currentPeriodEnd;
            let newStatus = subscription.status;

            if (shouldActivate) {
                // Fully paid - activate subscription (Requirement 5.2)
                newStatus = 'ACTIVE';
                const baseDate = new Date(); // Start from today when activating
                newPeriodEnd = new Date(baseDate);
                newPeriodEnd.setDate(newPeriodEnd.getDate() + subscription.plan.durationDays);
            } else if (hasPartialPayment && subscription.status !== 'ACTIVE') {
                // Partially paid - move from any non-ACTIVE status to INACTIVE (Requirement 5.3)
                newStatus = 'INACTIVE';
            } else if (hasPartialPayment && subscription.status === 'INACTIVE') {
                // Partially paid - keep as INACTIVE but update totals
                newStatus = 'INACTIVE';
            }

            // Update subscription with status and dates (totalPaid/outstandingAmount calculated dynamically)
            const updatedSubscription = await tx.gymSubscription.update({
                where: { id: subscriptionId },
                data: {
                    lastPaymentDate: payment.createdAt,
                    status: newStatus,
                    currentPeriodEnd: newPeriodEnd,
                    lastStatusChange: shouldActivate ? new Date() : subscription.lastStatusChange,
                    statusChangedBy: (shouldActivate && this.adminProfileId) ? this.adminProfileId : subscription.statusChangedBy
                }
            });

            return updatedSubscription;
        });

        // Create audit logs after transaction completes (Requirement 8.1, 8.3, 8.4)
        const payment = await this.prisma.payment.findUnique({
            where: { id: paymentId }
        });

        const subscription = await this.prisma.gymSubscription.findUnique({
            where: { id: subscriptionId },
            include: { plan: true }
        });

        if (payment && subscription) {
            // Log payment creation
            await this.auditTrailService.logPaymentCreation({
                subscriptionId,
                paymentId,
                amount: payment.amount,
                paymentType: payment.paymentType,
                discountAmount: payment.discountAmount || 0,
                finalAmount: payment.finalAmount || payment.amount,
                reason: `Payment linked to subscription: ${payment.receiptNumber}`
            });

            // Log status change if it occurred
            const oldStatus = subscription.status;
            const allPayments = await this.prisma.payment.findMany({
                where: { gymSubscriptionId: subscriptionId, status: 'CAPTURED' }
            });
            const totalPaid = allPayments.reduce((sum, p) => sum + (p.finalAmount || p.amount), 0);
            const outstandingAmount = Math.max(0, subscription.plan.price - totalPaid);

            let expectedStatus = subscription.status;
            if (outstandingAmount === 0) {
                expectedStatus = 'ACTIVE';
            } else if (totalPaid > 0 && outstandingAmount > 0) {
                expectedStatus = 'INACTIVE';
            }

            if (oldStatus !== expectedStatus) {
                await this.auditTrailService.logSubscriptionStatusChange({
                    subscriptionId,
                    oldStatus,
                    newStatus: expectedStatus,
                    reason: `Status changed after linking payment: ${payment.receiptNumber}`
                });
            }

            // Log outstanding amount adjustment
            // Calculate old outstanding (before this payment was linked)
            const paymentsBeforeLink = allPayments.filter(p => p.id !== paymentId);
            const totalPaidBefore = paymentsBeforeLink.reduce((sum, p) => sum + (p.finalAmount || p.amount), 0);
            const oldOutstanding = Math.max(0, subscription.plan.price - totalPaidBefore);

            await this.auditTrailService.logOutstandingAmountAdjustment({
                subscriptionId,
                oldAmount: oldOutstanding,
                newAmount: outstandingAmount,
                totalPaid,
                reason: `Outstanding amount updated after linking payment: ${payment.receiptNumber}`
            });
        }

        return updatedSubscription;
    }

    /**
     * Validates payment input data
     * Uses FinancialCalculationService for payment validation (Requirements: 2.1, 2.2, 2.3, 2.4, 2.5)
     */
    async validatePaymentInput(input: RecordPaymentInput): Promise<PaymentValidationResult> {
        const errors: string[] = [];

        // Validate amount
        if (input.amount <= 0) {
            errors.push("Payment amount must be positive");
        }

        // Validate gym exists
        const gym = await this.prisma.gym.findUnique({
            where: { id: input.gymId }
        });

        if (!gym) {
            errors.push("Gym not found");
        }

        // Validate member profile if provided
        if (input.memberProfileId) {
            const memberProfile = await this.prisma.memberProfile.findUnique({
                where: { id: input.memberProfileId }
            });

            if (!memberProfile) {
                errors.push("Member profile not found");
            }
        }

        // Validate subscription if provided and get plan price for validation
        let planPrice = 0;
        if (input.gymSubscriptionId) {
            const subscription = await this.prisma.gymSubscription.findUnique({
                where: { id: input.gymSubscriptionId },
                include: { plan: true }
            });

            if (!subscription) {
                errors.push("Gym subscription not found");
            } else if (subscription.plan.gymId !== input.gymId) {
                errors.push("Subscription does not belong to the specified gym");
            } else {
                planPrice = subscription.plan.price;
            }
        }

        // Use FinancialCalculationService for payment validation (Requirements: 2.1, 2.2, 2.3, 2.4, 2.5)
        if (planPrice > 0) {
            const validation = this.financialService.validatePayment({
                amount: input.amount,
                planPrice: planPrice,
                discount: input.discount
            });

            if (!validation.isValid) {
                errors.push(...validation.errors);
            }
        } else {
            // Basic validation when no plan price available
            if (input.discount) {
                if (input.discount.value < 0) {
                    errors.push("Discount value cannot be negative");
                }

                if (input.discount.type === 'PERCENTAGE' && input.discount.value > 100) {
                    errors.push("Percentage discount cannot exceed 100%");
                }

                if (input.discount.type === 'FIXED_AMOUNT' && input.discount.value > input.amount) {
                    errors.push("Fixed discount amount cannot exceed payment amount");
                }
            }
        }

        // Validate receipt number uniqueness if provided
        if (input.receiptNumber) {
            const existingPayment = await this.prisma.payment.findUnique({
                where: { receiptNumber: input.receiptNumber }
            });

            if (existingPayment) {
                errors.push("Receipt number already exists");
            }
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Generates a unique receipt number
     */
    async generateReceiptNumber(gymId: string): Promise<string> {
        const gym = await this.prisma.gym.findUnique({
            where: { id: gymId },
            select: { name: true }
        });

        const gymPrefix = gym?.name.substring(0, 3).toUpperCase() || 'GYM';
        const timestamp = Date.now().toString().slice(-8);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');

        return `${gymPrefix}-${timestamp}-${random}`;
    }

    /**
     * Generates a payment receipt
     */
    async generatePaymentReceipt(paymentId: string): Promise<PaymentReceipt> {
        const payment = await this.prisma.payment.findUnique({
            where: { id: paymentId },
            include: {
                user: true,
                gym: true,
                gymSubscription: {
                    include: {
                        plan: true,
                        memberProfile: { include: { user: true } }
                    }
                },
                recordedByAdmin: {
                    include: { user: true }
                }
            }
        });

        if (!payment) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Payment not found"
            });
        }

        const memberName = payment.gymSubscription?.memberProfile.user.name ||
            payment.user?.name ||
            'Unknown Member';

        return {
            receiptNumber: payment.receiptNumber || 'N/A',
            paymentId: payment.id,
            memberName,
            gymName: payment.gym?.name || 'Unknown Gym',
            planName: payment.gymSubscription?.plan.name,
            originalAmount: payment.originalAmount || payment.amount,
            discountAmount: payment.discountAmount || 0,
            finalAmount: payment.finalAmount || payment.amount,
            paymentType: payment.paymentType,
            paymentDate: payment.createdAt,
            recordedBy: payment.recordedByAdmin?.user.name || 'System',
            notes: payment.notes || undefined
        };
    }

    /**
     * Gets payment history with filtering and pagination
     */
    async getPaymentHistory(
        gymId: string,
        filters?: PaymentFilters,
        pagination?: { page: number; limit: number }
    ) {
        // Build where clause
        const where: any = {
            gymId,
            planScope: 'GYM'
        };

        if (filters?.status && filters.status.length > 0) {
            where.status = { in: filters.status };
        }

        if (filters?.paymentType && filters.paymentType.length > 0) {
            where.paymentType = { in: filters.paymentType };
        }

        if (filters?.memberProfileId) {
            // Get the user ID for this member profile first
            const memberProfile = await this.prisma.memberProfile.findUnique({
                where: { id: filters.memberProfileId },
                select: { userId: true }
            });

            if (memberProfile) {
                where.userId = memberProfile.userId;
            }
        }

        if (filters?.gymSubscriptionId) {
            where.gymSubscriptionId = filters.gymSubscriptionId;
        }

        if (filters?.dateRange) {
            where.createdAt = {
                gte: filters.dateRange.start,
                lte: filters.dateRange.end
            };
        }

        if (filters?.minAmount !== undefined || filters?.maxAmount !== undefined) {
            where.finalAmount = {};
            if (filters.minAmount !== undefined) {
                where.finalAmount.gte = filters.minAmount;
            }
            if (filters.maxAmount !== undefined) {
                where.finalAmount.lte = filters.maxAmount;
            }
        }

        if (filters?.search) {
            where.OR = [
                { receiptNumber: { contains: filters.search, mode: "insensitive" } },
                { notes: { contains: filters.search, mode: "insensitive" } },
                {
                    gymSubscription: {
                        memberProfile: {
                            user: {
                                OR: [
                                    { name: { contains: filters.search, mode: "insensitive" } },
                                    { email: { contains: filters.search, mode: "insensitive" } }
                                ]
                            }
                        }
                    }
                }
            ];
        }

        // Get total count
        const totalCount = await this.prisma.payment.count({ where });

        // Calculate pagination
        const page = pagination?.page || 1;
        const limit = pagination?.limit || 20;
        const skip = (page - 1) * limit;

        // Get payments
        const payments = await this.prisma.payment.findMany({
            where,
            include: {
                user: true,
                gymSubscription: {
                    include: {
                        plan: true,
                        memberProfile: { include: { user: true } }
                    }
                },
                recordedByAdmin: {
                    include: { user: true }
                }
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit
        });

        return {
            payments,
            pagination: {
                page,
                limit,
                total: totalCount,
                totalPages: Math.ceil(totalCount / limit),
                hasNext: page * limit < totalCount,
                hasPrev: page > 1
            }
        };
    }

    /**
     * Recalculates and updates subscription status based on payments
     * Useful for fixing subscriptions that may be out of sync
     */
    async recalculateSubscriptionStatus(subscriptionId: string) {
        return await this.prisma.$transaction(async (tx) => {
            const subscription = await tx.gymSubscription.findUnique({
                where: { id: subscriptionId },
                include: { plan: true }
            });

            if (!subscription) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Subscription not found"
                });
            }

            // Get all captured payments for this subscription
            const allPayments = await tx.payment.findMany({
                where: {
                    gymSubscriptionId: subscriptionId,
                    status: 'CAPTURED'
                }
            });

            const actualTotalPaid = allPayments.reduce((sum, p) => sum + (p.finalAmount || p.amount), 0);
            const newOutstandingAmount = Math.max(0, subscription.plan.price - actualTotalPaid);

            // Determine correct status based on Requirements 5.2, 5.3, 5.7
            let newStatus = subscription.status;
            let newPeriodEnd = subscription.currentPeriodEnd;

            if (actualTotalPaid >= subscription.plan.price) {
                // Fully paid - should be ACTIVE (Requirement 5.2)
                if (subscription.status !== 'ACTIVE') {
                    newStatus = 'ACTIVE';
                    const baseDate = new Date();
                    newPeriodEnd = new Date(baseDate);
                    newPeriodEnd.setDate(newPeriodEnd.getDate() + subscription.plan.durationDays);
                }
            } else if (actualTotalPaid > 0) {
                // Partially paid - should be INACTIVE (Requirement 5.3)
                newStatus = 'INACTIVE';
            } else {
                // No payments - should be PENDING (Requirement 5.7)
                newStatus = 'INACTIVE';
            }

            // Update subscription (totalPaid/outstandingAmount calculated dynamically)
            const updatedSubscription = await tx.gymSubscription.update({
                where: { id: subscriptionId },
                data: {
                    status: newStatus,
                    currentPeriodEnd: newPeriodEnd,
                    lastStatusChange: newStatus !== subscription.status ? new Date() : subscription.lastStatusChange,
                    statusChangedBy: (newStatus !== subscription.status && this.adminProfileId) ? this.adminProfileId : subscription.statusChangedBy,
                    lastPaymentDate: allPayments.length > 0 ? allPayments[allPayments.length - 1]?.createdAt : subscription.lastPaymentDate
                }
            });

            return updatedSubscription;
        });
    }
}

/**
 * Utility function to fix subscription inconsistencies
 * Can be called from anywhere to ensure subscription data is accurate
 */
export async function fixSubscriptionInconsistencies(
    prisma: PrismaClient,
    subscriptionId: string,
    adminProfileId?: string
): Promise<void> {
    try {
        const subscription = await prisma.gymSubscription.findUnique({
            where: { id: subscriptionId },
            include: { plan: true }
        });

        if (!subscription) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`Subscription ${subscriptionId} not found`);
            return;
        }

        // Get all captured payments
        const allPayments = await prisma.payment.findMany({
            where: {
                gymSubscriptionId: subscriptionId,
                status: 'CAPTURED'
            }
        });

        const actualTotalPaid = allPayments.reduce((sum, p) => sum + (p.finalAmount || p.amount), 0);
        const correctOutstandingAmount = Math.max(0, subscription.plan.price - actualTotalPaid);

        // Determine correct status
        let correctStatus = subscription.status;
        if (actualTotalPaid >= subscription.plan.price && subscription.status !== 'ACTIVE') {
            correctStatus = 'ACTIVE';
        } else if (actualTotalPaid < subscription.plan.price && subscription.status === 'ACTIVE') {
            correctStatus = 'INACTIVE';
        }

        // Check if update is needed (only status needs checking now)
        const needsUpdate = subscription.status !== correctStatus;

        if (needsUpdate) {
            await prisma.gymSubscription.update({
                where: { id: subscriptionId },
                data: {
                    status: correctStatus,
                    lastStatusChange: correctStatus !== subscription.status ? new Date() : subscription.lastStatusChange,
                    statusChangedBy: correctStatus !== subscription.status && adminProfileId ? adminProfileId : subscription.statusChangedBy,
                    lastPaymentDate: allPayments.length > 0 ? allPayments[allPayments.length - 1]?.createdAt : subscription.lastPaymentDate
                }
            });

        } else {
        }
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`❌ Failed to fix subscription ${subscriptionId}:`, error);
    }
}

/**
 * Utility function to fix all subscriptions for a gym
 * Useful for bulk fixes or maintenance tasks
 */
export async function fixAllGymSubscriptions(
    prisma: PrismaClient,
    gymId: string,
    adminProfileId?: string
): Promise<{ fixed: number; total: number }> {
    try {
        const subscriptions = await prisma.gymSubscription.findMany({
            where: {
                plan: { gymId }
            },
            select: { id: true }
        });

        let fixedCount = 0;
        for (const subscription of subscriptions) {
            // Get subscription data before fix
            const beforeFix = await prisma.gymSubscription.findUnique({
                where: { id: subscription.id },
                select: { status: true }
            });

            await fixSubscriptionInconsistencies(prisma, subscription.id, adminProfileId);

            // Get subscription data after fix
            const afterFix = await prisma.gymSubscription.findUnique({
                where: { id: subscription.id },
                select: { status: true }
            });

            // Check if status changed
            if (beforeFix && afterFix && beforeFix.status !== afterFix.status) {
                fixedCount++;
            }
        }

        return { fixed: fixedCount, total: subscriptions.length };
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`❌ Failed to fix gym subscriptions:`, error);
        return { fixed: 0, total: 0 };
    }
}

/**
 * Factory function to create payment processing service
 */
export function createPaymentProcessingService(ctx: ServiceContext, adminProfileId?: string) {
    return new PaymentProcessingService(ctx.prisma, ctx.user.id, adminProfileId);
}
