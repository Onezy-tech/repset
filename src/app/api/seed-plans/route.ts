import { getActivePlatformPlans, seedPlatformPlans } from '@/lib/seed/platformPlans';
import { NextResponse } from 'next/server';

export async function GET() {
    try {
        console.log('🌱 Manual seed endpoint called');

        const result = await seedPlatformPlans();

        const plans = await getActivePlatformPlans();

        return NextResponse.json({
            success: result.success,
            created: result.created,
            updated: result.updated,
            skipped: result.skipped,
            errors: result.errors,
            totalPlans: plans.length,
            plans: plans.map(p => ({
                name: p.name,
                tier: p.tier,
                price: p.price.toString(),
                gymLimit: p.gymLimit,
                trialDuration: p.trialDuration
            }))
        });
    } catch (error) {
        console.error('❌ Seed endpoint error:', error);
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
    }
}
