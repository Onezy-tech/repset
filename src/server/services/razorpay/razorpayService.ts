import { TRPCError } from '@trpc/server';
import Razorpay from 'razorpay';

// Real Razorpay service implementation
export class RazorpayService {
    private static instance: RazorpayService;
    private razorpay: Razorpay;

    private constructor() {
        // Initialize Razorpay with your keys
        if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
            throw new Error('Razorpay credentials not found in environment variables');
        }

        this.razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET,
        });
    }

    public static getInstance(): RazorpayService {
        if (!RazorpayService.instance) {
            RazorpayService.instance = new RazorpayService();
        }
        return RazorpayService.instance;
    }

    /**
     * Create a new plan in Razorpay
     */
    async createPlan(planData: {
        name: string;
        description: string;
        amount: number; // in paise
        currency: string;
        period: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'quarterly';
        interval: number;
    }): Promise<{ id: string; status: string }> {
        try {
            // Handle quarterly by converting to monthly with interval 3
            const actualPeriod: 'daily' | 'weekly' | 'monthly' | 'yearly' = planData.period === 'quarterly' ? 'monthly' : planData.period as any;
            const actualInterval = planData.period === 'quarterly' ? 3 : planData.interval;

            const plan = await this.razorpay.plans.create({
                item: {
                    name: planData.name,
                    description: planData.description,
                    amount: planData.amount,
                    currency: planData.currency,
                },
                period: actualPeriod,
                interval: actualInterval,
            });

            console.log('Created Razorpay plan with ID:', plan.id);

            return {
                id: (plan as any).id,
                status: 'active' // Razorpay plans are active by default
            };

        } catch (error: any) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error creating Razorpay plan:', error);

            // Handle specific Razorpay errors
            if (error.statusCode) {
                throw new TRPCError({
                    code: 'BAD_REQUEST',
                    message: `Razorpay API Error: ${error.error?.description || error.message}`,
                });
            }

            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to create plan in Razorpay',
            });
        }
    }

    /**
     * Update an existing plan in Razorpay
     * Note: Razorpay doesn't allow updating plan details directly,
     * so we create a new plan and deactivate the old one
     */
    async updatePlan(planId: string, updateData: {
        name?: string;
        description?: string;
        amount?: number; // in paise
        notes?: Record<string, any>;
    }): Promise<{ id: string; status: string; oldPlanId?: string }> {
        try {
            // First fetch the current plan to get existing details
            const currentPlan = await this.razorpay.plans.fetch(planId);

            // Check if price (amount) is being updated
            const isPriceUpdate = updateData.amount && updateData.amount !== currentPlan.item.amount;

            if (isPriceUpdate || updateData.name) {
                // Create a new plan with updated details since Razorpay doesn't support price updates
                const newPlanData = {
                    name: updateData.name || currentPlan.item.name,
                    description: updateData.description || currentPlan.item.description || '',
                    amount: updateData.amount || Number(currentPlan.item.amount),
                    currency: currentPlan.item.currency,
                    period: currentPlan.period as 'daily' | 'weekly' | 'monthly' | 'yearly' | 'quarterly',
                    interval: currentPlan.interval,
                };

                const newPlan = await this.createPlan(newPlanData);

                console.log(`Created new Razorpay plan ${newPlan.id} to replace ${planId}`);

                // Note: We don't delete the old plan immediately to avoid breaking existing subscriptions
                // The old plan should be deactivated in the database separately

                return {
                    id: newPlan.id,
                    status: 'active',
                    oldPlanId: planId
                };
            } else {
                // Only metadata updates, just return the existing plan
                // Note: Razorpay doesn't support updating notes on existing plans
                console.log(`No significant changes for plan ${planId}, returning existing plan`);

                return {
                    id: planId,
                    status: 'active'
                };
            }

        } catch (error: any) {
            process.env.NODE_ENV === "development" && console.error('Error updating Razorpay plan:', error);

            if (error.statusCode) {
                throw new TRPCError({
                    code: 'BAD_REQUEST',
                    message: `Razorpay API Error: ${error.error?.description || error.message}`,
                });
            }

            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to update plan in Razorpay',
            });
        }
    }

    /**
     * Deactivate a plan in Razorpay
     * Note: Razorpay doesn't support plan deactivation directly
     * This is mainly for logging purposes
     */
    async deactivatePlan(planId: string): Promise<{ id: string; status: string }> {
        try {
            console.log('Deactivating Razorpay plan:', planId);

            // Razorpay doesn't support plan deactivation
            // In practice, you would stop creating new subscriptions with this plan
            return {
                id: planId,
                status: 'inactive'
            };

        } catch (error: any) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error deactivating Razorpay plan:', error);

            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to deactivate plan in Razorpay',
            });
        }
    }

    /**
     * Get plan details from Razorpay
     */
    async getPlan(planId: string): Promise<any> {
        try {
            const plan = await this.razorpay.plans.fetch(planId);

            return plan;

        } catch (error: any) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error fetching Razorpay plan:', error);

            if (error.statusCode) {
                throw new TRPCError({
                    code: 'NOT_FOUND',
                    message: `Razorpay plan not found: ${error.error?.description || error.message}`,
                });
            }

            throw new TRPCError({
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch plan from Razorpay',
            });
        }
    }

    /**
     * Validate Razorpay connection
     */
    async validateConnection(): Promise<boolean> {
        try {
            // Try to fetch plans to validate connection
            await this.razorpay.plans.all({ count: 1 });
            return true;
        } catch (error: any) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Razorpay connection validation failed:', error);
            return false;
        }
    }
}

export const razorpayService = RazorpayService.getInstance();
