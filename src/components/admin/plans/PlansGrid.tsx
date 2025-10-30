'use client';

import { GymPlan } from '@/types/types';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface PlansGridProps {
    plans: GymPlan[];
    loading: boolean;
    searchQuery: string;
    filters: any;
    sortBy: string;
    selectedPlans: string[];
    onSelectionChange: (selected: string[]) => void;
    onPlanSelect: (planId: string) => void;
    gymId: string;
}

function getPointers(plan: GymPlan): string[] {
    // Use the benefits field
    const benefits = (plan as any).benefits as string[] | undefined;
    if (Array.isArray(benefits) && benefits.length) return benefits.filter(Boolean);

    // Fallback: parse description text
    const txt = (plan as any).description as string | undefined;
    if (!txt) return [];
    return txt
        .split(/\n|•|;|-\s/g)
        .map((s) => s.trim())
        .filter(Boolean);
}

export default function PlansGrid({
    plans,
    loading,
    searchQuery,
    filters,
    sortBy,
    selectedPlans,
    onSelectionChange,
    onPlanSelect,
    gymId
}: PlansGridProps) {
    const router = useRouter();
    const [filteredPlans, setFilteredPlans] = useState<GymPlan[]>([]);

    useEffect(() => {
        let filtered = [...plans];

        // Apply search filter
        if (searchQuery) {
            filtered = filtered.filter(plan =>
                plan.name.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        // Apply duration filter
        if (filters.duration) {
            filtered = filtered.filter(plan =>
                plan.durationDays === parseInt(filters.duration)
            );
        }

        // Apply price range filter
        if (filters.priceRange) {
            const [min, max] = filters.priceRange.split('-').map(Number);
            if (max) {
                filtered = filtered.filter(plan =>
                    plan.price >= min && plan.price <= max
                );
            } else {
                filtered = filtered.filter(plan => plan.price >= min);
            }
        }

        // Apply sorting
        switch (sortBy) {
            case 'price-low':
                filtered.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                filtered.sort((a, b) => b.price - a.price);
                break;
            case 'duration':
                filtered.sort((a, b) => a.durationDays - b.durationDays);
                break;
            case 'newest':
                filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                break;
            default:
                // Keep original order for 'popular'
                break;
        }

        setFilteredPlans(filtered);
    }, [plans, searchQuery, filters, sortBy]);

    const handleSelectPlan = (planId: string) => {
        if (selectedPlans.includes(planId)) {
            onSelectionChange(selectedPlans.filter(id => id !== planId));
        } else {
            onSelectionChange([...selectedPlans, planId]);
        }
    };

    const handleEditPlan = (planId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        router.push(`/${gymId}/admin/management/plans/${planId}`);
    };

    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                    <div key={i} className="bg-gray-900/50 rounded-2xl border border-gray-800/50 p-6 animate-pulse">
                        <div className="h-6 bg-gray-800 rounded mb-4"></div>
                        <div className="h-8 bg-gray-800 rounded mb-4"></div>
                        <div className="h-4 bg-gray-800 rounded mb-2"></div>
                        <div className="h-4 bg-gray-800 rounded mb-4"></div>
                        <div className="space-y-2 mb-6">
                            <div className="h-3 bg-gray-800 rounded"></div>
                            <div className="h-3 bg-gray-800 rounded"></div>
                            <div className="h-3 bg-gray-800 rounded"></div>
                        </div>
                        <div className="flex justify-between">
                            <div className="h-6 bg-gray-800 rounded w-16"></div>
                            <div className="h-6 bg-gray-800 rounded w-20"></div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (filteredPlans.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-16"
            >
                <div className="w-24 h-24 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <i className="ri-vip-crown-line text-4xl text-gray-500"></i>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">No Plans Found</h3>
                <p className="text-gray-400 mb-6">
                    {searchQuery || Object.values(filters).some(v => v !== '' && v !== false && v !== 'all')
                        ? 'Try adjusting your search or filters'
                        : 'Create your first subscription plan to get started'
                    }
                </p>
                <button
                    onClick={() => router.push(`/${gymId}/admin/management/plans/add`)}
                    className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-xl font-medium transition-colors"
                >
                    Create Plan
                </button>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
            {filteredPlans.map((plan, index) => {
                const features = getPointers(plan);
                const perDayPrice = Math.round(plan.price / plan.durationDays);

                return (
                    <motion.div
                        key={plan.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-800/50 p-6 hover:border-gray-700/50 transition-all duration-300 cursor-pointer group ${selectedPlans.includes(plan.id) ? 'ring-2 ring-red-500/50 border-red-500/50' : ''
                            }`}
                        onClick={() => onPlanSelect(plan.id)}
                    >
                        {/* Plan Header */}
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    checked={selectedPlans.includes(plan.id)}
                                    onChange={() => handleSelectPlan(plan.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="w-4 h-4 text-red-500 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                                />
                                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
                                    <i className="ri-vip-crown-line text-white text-xl"></i>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={(e) => handleEditPlan(plan.id, e)}
                                    className="p-2 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 rounded-lg transition-colors"
                                    title="Edit Plan"
                                >
                                    <i className="ri-edit-line"></i>
                                </button>
                            </div>
                        </div>

                        {/* Plan Info */}
                        <div className="mb-6">
                            <h3 className="text-xl font-bold text-white mb-2">{plan.name}</h3>
                            <div className="flex items-baseline gap-2 mb-3">
                                <span className="text-3xl font-black text-white">₹{plan.price.toLocaleString()}</span>
                                <span className="text-sm text-gray-400">/{plan.durationDays} days</span>
                            </div>
                            <p className="text-gray-400 text-sm line-clamp-2">
                                {(plan as any).description || 'No description available'}
                            </p>
                        </div>

                        {/* Features */}
                        <div className="mb-6">
                            <div className="space-y-2">
                                {features.slice(0, 3).map((feature, idx) => (
                                    <div key={idx} className="flex items-center gap-2 text-sm">
                                        <i className="ri-check-line text-green-400 text-xs"></i>
                                        <span className="text-gray-300">{feature}</span>
                                    </div>
                                ))}
                                {features.length > 3 && (
                                    <div className="text-xs text-gray-500">
                                        +{features.length - 3} more features
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-800/30 rounded-xl">
                            <div className="text-center">
                                <div className="text-lg font-bold text-green-400">0</div>
                                <div className="text-xs text-gray-400">Active Subs</div>
                            </div>
                            <div className="text-center">
                                <div className="text-lg font-bold text-blue-400">₹{perDayPrice}/day</div>
                                <div className="text-xs text-gray-400">Per Day</div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onPlanSelect(plan.id);
                                }}
                                className="flex-1 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 px-4 py-2 rounded-lg transition-colors text-sm font-medium whitespace-nowrap"
                            >
                                View Details
                            </button>
                            <button
                                onClick={(e) => handleEditPlan(plan.id, e)}
                                className="px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 rounded-lg transition-colors whitespace-nowrap"
                            >
                                <i className="ri-edit-line"></i>
                            </button>
                        </div>
                    </motion.div>
                );
            })}
        </motion.div>
    );
}