'use client';

import { StatsGrid } from '@/components/admin/dashboard/stats/StatsGrid';
import { api } from '@/trpc';
import { calculatePlanStatistics } from '@/utils/planStatistics';
import { motion } from 'framer-motion';

interface PlansHeaderProps {
    onCreatePlan: () => void;
    gymId: string;
}

export default function PlansHeader({ onCreatePlan, gymId }: PlansHeaderProps) {
    const { data: plansData, isLoading, error } = api.gym.plans.getAll.useQuery(gymId, {
        enabled: !!gymId,
    });

    // TODO: Add gym data API call when needed
    const gymData = { name: 'Current Gym' };

    // Calculate statistics from plans data
    const statistics = plansData?.plans ? calculatePlanStatistics(plansData.plans) : null;

    return (
        <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
        >
            {/* Header */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                        <i className="ri-vip-crown-line text-yellow-400"></i>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-white">Membership Plans</h1>
                        <p className="text-gray-400 text-sm">
                            {statistics
                                ? `${statistics.totalPlans} plans • ${statistics.activeSubscriptions} active subscriptions`
                                : 'Manage subscription plans and pricing for your gym'
                            }
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={onCreatePlan}
                        className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 text-sm whitespace-nowrap"
                    >
                        <i className="ri-add-line mr-2"></i>
                        Create Plan
                    </motion.button>
                </div>
            </div>



            {/* Statistics Dashboard */}
            <StatsGrid
                statistics={statistics}
                isLoading={isLoading}
                error={error?.message || null}
            />
        </motion.div>
    );
}