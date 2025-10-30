'use client';

import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface PlansHeaderProps {
    onCreatePlan: () => void;
    gymId: string;
}

export default function PlansHeader({ onCreatePlan, gymId }: PlansHeaderProps) {
    const [kpis, setKpis] = useState({
        totalPlans: 0,
        activeSubscriptions: 0,
        mrr: 0,
        loading: true
    });

    const { data: plansData } = api.gym.plans.getAll.useQuery(gymId, {
        enabled: !!gymId,
    });

    // TODO: Add gym data API call when needed
    const gymData = { name: 'Current Gym' };

    useEffect(() => {
        if (plansData) {
            // Calculate KPIs from actual data
            const plans = plansData.plans || [];
            const totalPlans = plans.length;

            // Mock data for subscriptions and MRR - you can replace with actual API calls
            setKpis({
                totalPlans,
                activeSubscriptions: 145, // Replace with actual subscription count
                mrr: 387500, // Replace with actual MRR calculation
                loading: false
            });
        }
    }, [plansData]);

    return (
        <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
        >
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-white mb-2">Plans</h1>
                    <p className="text-gray-400">Manage subscription plans and pricing for your gym</p>
                </div>
                <div className="flex items-center gap-3">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={onCreatePlan}
                        className="bg-red-500 hover:bg-red-600 text-white px-6 py-2.5 rounded-xl font-medium transition-colors flex items-center gap-2 whitespace-nowrap"
                    >
                        <i className="ri-add-line text-lg"></i>
                        Create Plan
                    </motion.button>
                </div>
            </div>

            {/* Gym Info & KPIs */}
            <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-800/50 p-6">
                <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-400 mb-2">Active Gym Location</label>
                        <div className="bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-2.5">
                            {gymData?.name || 'Loading...'}
                        </div>
                    </div>

                    {/* KPIs */}
                    <div className="flex-1">
                        <div className="grid grid-cols-3 gap-6">
                            <div className="text-center">
                                <div className="text-2xl font-bold text-white">
                                    {kpis.loading ? (
                                        <div className="h-8 bg-gray-800 rounded animate-pulse"></div>
                                    ) : (
                                        kpis.totalPlans
                                    )}
                                </div>
                                <div className="text-sm text-gray-400">Total Plans</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-green-400">
                                    {kpis.loading ? (
                                        <div className="h-8 bg-gray-800 rounded animate-pulse"></div>
                                    ) : (
                                        kpis.activeSubscriptions
                                    )}
                                </div>
                                <div className="text-sm text-gray-400">Active Subs</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-blue-400">
                                    {kpis.loading ? (
                                        <div className="h-8 bg-gray-800 rounded animate-pulse"></div>
                                    ) : (
                                        `₹${(kpis.mrr / 1000).toFixed(0)}K`
                                    )}
                                </div>
                                <div className="text-sm text-gray-400">Monthly Revenue</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}