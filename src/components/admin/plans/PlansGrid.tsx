'use client';

import { GymPlan } from '@/types/types';
import { formatRevenue } from '@/utils/planStatistics';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import PlansErrorBoundaryWrapper from '../../ui/error-boundaries/PlansErrorBoundary';
import PlansErrorDisplay from '../../ui/error-states/PlansErrorDisplay';

interface PlansGridProps {
    plans: GymPlan[];
    loading: boolean;
    searchQuery: string;
    filters: any;
    sortBy: string;
    selectedPlans: string[];
    onSelectionChange: (selected: string[]) => void;
    onPlanSelect: (planId: string) => void;
    onPlanEdit: (planId: string) => void;
    gymId: string;
    error?: any;
    onRetry?: () => void;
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
    onPlanEdit,
    gymId,
    error,
    onRetry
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

        // Apply active subscriptions filter
        if (filters.hasActiveSubs) {
            filtered = filtered.filter(plan =>
                (plan as any).activeSubscriptions && (plan as any).activeSubscriptions > 0
            );
        }

        // Apply status filter
        if (filters.status && filters.status !== 'all') {
            // For now, we'll assume all plans are active since we don't have a status field
            // This can be enhanced when the status field is added to the plan data
            if (filters.status === 'archived') {
                filtered = []; // No archived plans for now
            }
        }

        // Apply sorting
        switch (sortBy) {
            case 'popular':
                filtered.sort((a, b) => ((b as any).activeSubscriptions || 0) - ((a as any).activeSubscriptions || 0));
                break;
            case 'price-low':
                filtered.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                filtered.sort((a, b) => b.price - a.price);
                break;
            case 'duration':
                filtered.sort((a, b) => a.durationDays - b.durationDays);
                break;
            case 'revenue':
                filtered.sort((a, b) => ((b as any).totalRevenue || 0) - ((a as any).totalRevenue || 0));
                break;
            case 'newest':
                filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                break;
            default:
                // Default to popular sorting
                filtered.sort((a, b) => ((b as any).activeSubscriptions || 0) - ((a as any).activeSubscriptions || 0));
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
        onPlanEdit(planId);
    };

    // Show error state if there's an error
    if (error && !loading) {
        return (
            <PlansErrorBoundaryWrapper
                componentName="PlansGrid"
                level="section"
                onRetry={onRetry}
            >
                <PlansErrorDisplay
                    title="Failed to Load Plans"
                    error={error}
                    onRetry={onRetry}
                    context="Plans Grid"
                    showReload={true}
                />
            </PlansErrorBoundaryWrapper>
        );
    }

    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {[...Array(6)].map((_, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-gray-800/30 rounded-xl sm:rounded-2xl border border-gray-700/50 p-4 sm:p-6 animate-pulse"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className="w-3 h-3 sm:w-4 sm:h-4 bg-gray-700 rounded"></div>
                                <div>
                                    <div className="h-4 sm:h-5 bg-gray-700 rounded mb-2 w-24 sm:w-32"></div>
                                    <div className="h-5 sm:h-6 bg-gray-700 rounded w-20 sm:w-24"></div>
                                </div>
                            </div>
                            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gray-700 rounded-lg"></div>
                        </div>
                        <div className="h-3 sm:h-4 bg-gray-700 rounded mb-4"></div>
                        <div className="space-y-1 sm:space-y-2 mb-4">
                            <div className="h-2 sm:h-3 bg-gray-700 rounded"></div>
                            <div className="h-2 sm:h-3 bg-gray-700 rounded"></div>
                            <div className="h-2 sm:h-3 bg-gray-700 rounded"></div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4">
                            <div className="bg-gray-700/30 rounded-lg p-2 sm:p-3">
                                <div className="h-4 sm:h-5 bg-gray-700 rounded mb-1"></div>
                                <div className="h-2 sm:h-3 bg-gray-700 rounded"></div>
                            </div>
                            <div className="bg-gray-700/30 rounded-lg p-2 sm:p-3">
                                <div className="h-4 sm:h-5 bg-gray-700 rounded mb-1"></div>
                                <div className="h-2 sm:h-3 bg-gray-700 rounded"></div>
                            </div>
                        </div>
                        <div className="flex justify-between pt-3 sm:pt-4 border-t border-gray-700/50">
                            <div className="h-2 sm:h-3 bg-gray-700 rounded w-16 sm:w-20"></div>
                            <div className="flex gap-1 sm:gap-2">
                                <div className="h-5 sm:h-6 bg-gray-700 rounded w-10 sm:w-12"></div>
                                <div className="h-5 sm:h-6 bg-gray-700 rounded w-10 sm:w-12"></div>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>
        );
    }

    if (filteredPlans.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-12 sm:py-16"
            >
                <div className="w-16 h-16 sm:w-24 sm:h-24 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
                    <i className="ri-vip-crown-line text-2xl sm:text-4xl text-gray-500"></i>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">No Plans Found</h3>
                <p className="text-gray-400 mb-4 sm:mb-6 text-sm sm:text-base px-4">
                    {searchQuery || Object.values(filters).some(v => v !== '' && v !== false && v !== 'all')
                        ? 'Try adjusting your search or filters'
                        : 'Create your first subscription plan to get started'
                    }
                </p>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onPlanEdit('')}
                    className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl font-medium transition-all duration-200 text-sm sm:text-base"
                >
                    <i className="ri-add-line mr-2"></i>
                    Create Plan
                </motion.button>
            </motion.div>
        );
    }

    return (
        <PlansErrorBoundaryWrapper
            componentName="PlansGrid"
            level="section"
            onRetry={onRetry}
        >
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6"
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
                            className={`relative bg-gray-800/30 rounded-xl sm:rounded-2xl p-4 sm:p-6 border transition-all duration-200 group hover:bg-gray-800/50 hover:scale-[1.02] cursor-pointer ${(plan as any).isPopular
                                ? "border-yellow-500/50 ring-2 ring-yellow-500/20"
                                : "border-gray-700/50 hover:border-gray-600/50"
                                } ${selectedPlans.includes(plan.id) ? 'ring-2 ring-red-500/50 border-red-500/50' : ''}`}
                            onClick={() => onPlanSelect(plan.id)}
                            whileHover={{ y: -4 }}
                            whileTap={{ scale: 0.98 }}
                        >
                            {/* Popular Badge */}
                            {(plan as any).isPopular && (
                                <div className="absolute -top-2 sm:-top-3 left-4 sm:left-6">
                                    <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-2 sm:px-3 py-1 rounded-full text-xs font-bold">
                                        Most Popular
                                    </div>
                                </div>
                            )}

                            {/* Header */}
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <input
                                        type="checkbox"
                                        checked={selectedPlans.includes(plan.id)}
                                        onChange={() => handleSelectPlan(plan.id)}
                                        onClick={(e) => e.stopPropagation()}
                                        className="w-4 h-4 text-red-500 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                                    />
                                    <div>
                                        <h4 className="text-white font-bold text-base sm:text-lg mb-1">
                                            {plan.name}
                                        </h4>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xl sm:text-2xl font-black text-green-400">
                                                ₹{plan.price.toLocaleString()}
                                            </span>
                                            <span className="text-gray-400 text-xs sm:text-sm">
                                                / {plan.durationDays === 1 ? "1 Day" :
                                                    plan.durationDays === 7 ? "1 Week" :
                                                        plan.durationDays === 30 ? "1 Month" :
                                                            plan.durationDays === 90 ? "3 Months" :
                                                                plan.durationDays === 365 ? "1 Year" :
                                                                    `${plan.durationDays} Days`}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <button className="opacity-0 group-hover:opacity-100 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-all duration-200">
                                    <i className="ri-more-line"></i>
                                </button>
                            </div>

                            {/* Description */}
                            <p className="text-gray-300 text-xs sm:text-sm mb-4 leading-relaxed break-words">
                                {(plan as any).description || 'No description available'}
                            </p>

                            {/* Benefits */}
                            <div className="mb-4">
                                <div className="text-white font-medium text-xs sm:text-sm mb-2">
                                    Benefits Included:
                                </div>
                                <div className="space-y-1 sm:space-y-2">
                                    {features
                                        .slice(0, 3)
                                        .map((benefit: string, benefitIndex: number) => (
                                            <div
                                                key={benefitIndex}
                                                className="flex items-center gap-2 text-xs sm:text-sm"
                                            >
                                                <i className="ri-check-line text-green-400 text-sm"></i>
                                                <span className="text-gray-300">{benefit}</span>
                                            </div>
                                        ))}
                                    {features.length > 3 && (
                                        <div className="text-gray-500 text-xs">
                                            +{features.length - 3} more benefits
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4">
                                <div className="bg-gray-700/30 rounded-lg p-2 sm:p-3">
                                    <div className="text-white font-bold text-base sm:text-lg">
                                        {(plan as any).activeSubscriptions || 0}
                                    </div>
                                    <div className="text-gray-400 text-xs">Active Members</div>
                                </div>
                                <div className="bg-gray-700/30 rounded-lg p-2 sm:p-3">
                                    <div className="text-green-400 font-bold text-base sm:text-lg">
                                        {(plan as any).totalRevenue ? formatRevenue((plan as any).totalRevenue) : '₹0'}
                                    </div>
                                    <div className="text-gray-400 text-xs">Total Revenue</div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-between pt-3 sm:pt-4 border-t border-gray-700/50">
                                <div className="text-gray-400 text-xs hidden sm:block">
                                    Created {new Date(plan.createdAt).toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                    })}
                                </div>
                                <div className="text-gray-400 text-xs sm:hidden">
                                    {new Date(plan.createdAt).toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                    })}
                                </div>
                                <div className="flex gap-1 sm:gap-2">
                                    <motion.button
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={(e) => handleEditPlan(plan.id, e)}
                                        className="px-2 sm:px-3 py-1 sm:py-1.5 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-md sm:rounded-lg transition-all duration-200 text-xs"
                                    >
                                        <i className="ri-edit-line mr-1"></i>
                                        <span className="hidden sm:inline">Edit</span>
                                    </motion.button>
                                    <motion.button
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onPlanSelect(plan.id);
                                        }}
                                        className="px-2 sm:px-3 py-1 sm:py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-md sm:rounded-lg transition-all duration-200 text-xs"
                                    >
                                        <i className="ri-eye-line mr-1"></i>
                                        <span className="hidden sm:inline">View</span>
                                    </motion.button>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </motion.div>
        </PlansErrorBoundaryWrapper>
    );
}