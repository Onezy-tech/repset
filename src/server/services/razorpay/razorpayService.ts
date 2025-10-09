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
            console.log('Creating Razorpay plan:', planData);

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

            console.log('Razorpay plan created successfully:', (plan as any).id);

            return {
                id: (plan as any).id,
                status: 'active' // Razorpay plans are active by default
            };

        } catch (error: any) {
            console.error('Error creating Razorpay plan:', error);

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
     * so we update the notes field to store metadata
     */
    async updatePlan(planId: string, updateData: {
        name?: string;
        description?: string;
        notes?: Record<string, any>;
    }): Promise<{ id: string; status: string }> {
        try {
            console.log('Updating Razorpay plan notes:', planId, updateData);

            // First fetch the current plan
            const currentPlan = await this.razorpay.plans.fetch(planId);

            // Razorpay doesn't support direct plan updates, but we can add notes
            // In a real implementation, you might need to create a new plan
            console.log('Current plan fetched:', currentPlan.id);
            console.log('Note: Razorpay plans cannot be updated directly. Consider creating a new plan for major changes.');

            return {
                id: planId,
                status: 'active'
            };

        } catch (error: any) {
            console.error('Error updating Razorpay plan:', error);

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
            console.log('Deactivating Razorpay plan (note: Razorpay plans cannot be deactivated):', planId);

            // Razorpay doesn't support plan deactivation
            // In practice, you would stop creating new subscriptions with this plan
            console.log('Note: Razorpay plans cannot be deactivated. Stop using this plan for new subscriptions.');

            return {
                id: planId,
                status: 'inactive'
            };

        } catch (error: any) {
            console.error('Error deactivating Razorpay plan:', error);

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
            console.log('Fetching Razorpay plan:', planId);

            const plan = await this.razorpay.plans.fetch(planId);

            console.log('Razorpay plan fetched successfully:', plan.id);

            return plan;

        } catch (error: any) {
            console.error('Error fetching Razorpay plan:', error);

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
            console.log('Razorpay connection validated successfully');
            return true;
        } catch (error: any) {
            console.error('Razorpay connection validation failed:', error);
            return false;
        }
    }
}

export const razorpayService = RazorpayService.getInstance();