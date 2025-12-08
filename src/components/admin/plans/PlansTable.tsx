'use client';

import { GymPlan } from '@/types/types';
import { formatRevenue } from '@/utils/planStatistics';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import PlansErrorBoundaryWrapper from '../../ui/error-boundaries/PlansErrorBoundary';
import PlansErrorDisplay from '../../ui/error-states/PlansErrorDisplay';

interface PlansTableProps {
    plans: GymPlan[];
    loading: boolean;
    searchQuery: string;
    filters: any;
    sortBy: string;
    selectedPlans: string[];
    onSelectionChange: (selected: string[]) => void;
    onPlanSelect: (planId: string) => void;
    onPlanEdit?: (planId: string) => void;
    gymId: string;
    error?: any;
    onRetry?: () => void;
}

function getPointers(plan: GymPlan): string[] {
    const benefits = (plan as any).benefits as string[] | undefined;
    if (Array.isArray(benefits) && benefits.length) return benefits.filter(Boolean);

    const txt = (plan as any).description as string | undefined;
    if (!txt) return [];
    return txt
        .split(/\n|•|;|-\s/g)
        .map((s) => s.trim())
        .filter(Boolean);
}

export default function PlansTable({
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
}: PlansTableProps) {
    const router = useRouter();
    const [filteredPlans, setFilteredPlans] = useState<GymPlan[]>([]);
    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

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

    const handleSort = (key: string) => {
        const direction = sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc';
        setSortConfig({ key, direction });
    };

    const handleSelectAll = () => {
        if (selectedPlans.length === filteredPlans.length) {
            onSelectionChange([]);
        } else {
            onSelectionChange(filteredPlans.map(plan => plan.id));
        }
    };

    const handleSelectPlan = (planId: string) => {
        if (selectedPlans.includes(planId)) {
            onSelectionChange(selectedPlans.filter(id => id !== planId));
        } else {
            onSelectionChange([...selectedPlans, planId]);
        }
    };

    const handleEditPlan = (planId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (onPlanEdit) {
            onPlanEdit(planId);
        }
    };

    // Show error state if there's an error
    if (error && !loading) {
        return (
            <PlansErrorBoundaryWrapper
                componentName="PlansTable"
                level="section"
                onRetry={onRetry}
            >
                <PlansErrorDisplay
                    title="Failed to Load Plans"
                    error={error}
                    onRetry={onRetry}
                    context="Plans Table"
                    showReload={true}
                />
            </PlansErrorBoundaryWrapper>
        );
    }

    if (loading) {
        return (
            <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-800/50 overflow-hidden">
                <div className="p-6">
                    <div className="animate-pulse space-y-4">
                        <div className="h-12 bg-gray-800 rounded"></div>
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="h-16 bg-gray-800/50 rounded"></div>
                        ))}
                    </div>
                </div>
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
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onPlanEdit?.('')}
                    className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200"
                >
                    <i className="ri-add-line mr-2"></i>
                    Create Plan
                </motion.button>
            </motion.div>
        );
    }

    return (
        <PlansErrorBoundaryWrapper
            componentName="PlansTable"
            level="section"
            onRetry={onRetry}
        >
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-800/50 overflow-hidden"
            >
                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-800/50 border-b border-gray-700">
                            <tr>
                                <th className="text-left p-4">
                                    <input
                                        type="checkbox"
                                        checked={selectedPlans.length === filteredPlans.length && filteredPlans.length > 0}
                                        onChange={handleSelectAll}
                                        className="w-4 h-4 text-red-500 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                                    />
                                </th>
                                <th
                                    className="text-left p-4 text-sm font-semibold text-gray-300 cursor-pointer hover:text-white"
                                    onClick={() => handleSort('name')}
                                >
                                    <div className="flex items-center gap-2">
                                        Plan Name
                                        <i className="ri-arrow-up-down-line text-xs"></i>
                                    </div>
                                </th>
                                <th
                                    className="text-left p-4 text-sm font-semibold text-gray-300 cursor-pointer hover:text-white"
                                    onClick={() => handleSort('price')}
                                >
                                    <div className="flex items-center gap-2">
                                        Price
                                        <i className="ri-arrow-up-down-line text-xs"></i>
                                    </div>
                                </th>
                                <th className="text-left p-4 text-sm font-semibold text-gray-300">Duration</th>
                                <th className="text-left p-4 text-sm font-semibold text-gray-300">Active Members</th>
                                <th className="text-left p-4 text-sm font-semibold text-gray-300">Revenue</th>
                                <th className="text-left p-4 text-sm font-semibold text-gray-300">Status</th>
                                <th className="text-left p-4 text-sm font-semibold text-gray-300">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredPlans.map((plan, index) => {
                                const features = getPointers(plan);
                                const perDayPrice = Math.round(plan.price / plan.durationDays);

                                return (
                                    <motion.tr
                                        key={plan.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                        className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors cursor-pointer"
                                        onClick={() => onPlanSelect(plan.id)}
                                    >
                                        <td className="p-4">
                                            <input
                                                type="checkbox"
                                                checked={selectedPlans.includes(plan.id)}
                                                onChange={() => handleSelectPlan(plan.id)}
                                                onClick={(e) => e.stopPropagation()}
                                                className="w-4 h-4 text-red-500 bg-gray-800 border-gray-600 rounded focus:ring-red-500 focus:ring-2"
                                            />
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="relative">
                                                    <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                                                        <i className="ri-vip-crown-line text-white text-lg"></i>
                                                    </div>
                                                    {(plan as any).isPopular && (
                                                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-500 rounded-full border-2 border-gray-900"></div>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-semibold text-white">{plan.name}</span>
                                                        {(plan as any).isPopular && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                                                                Popular
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-sm text-gray-400 truncate max-w-xs">
                                                        {(plan as any).description || 'No description'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div className="font-bold text-white">₹{plan.price.toLocaleString()}</div>
                                            <div className="text-sm text-gray-400">₹{perDayPrice}/day</div>
                                        </td>
                                        <td className="p-4">
                                            <div className="text-white">
                                                {plan.durationDays === 1 ? "1 Day" :
                                                    plan.durationDays === 7 ? "1 Week" :
                                                        plan.durationDays === 30 ? "1 Month" :
                                                            plan.durationDays === 90 ? "3 Months" :
                                                                plan.durationDays === 365 ? "1 Year" :
                                                                    `${plan.durationDays} Days`}
                                            </div>
                                            <div className="text-sm text-gray-400">
                                                {plan.durationDays} days
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div className="text-white font-semibold">
                                                {(plan as any).activeSubscriptions || 0}
                                            </div>
                                            <div className="text-sm text-gray-400">members</div>
                                        </td>
                                        <td className="p-4">
                                            <div className="text-green-400 font-semibold">
                                                {(plan as any).totalRevenue ? formatRevenue((plan as any).totalRevenue) : '₹0'}
                                            </div>
                                            <div className="text-sm text-gray-400">total</div>
                                        </td>
                                        <td className="p-4">
                                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                                                <div className="w-1.5 h-1.5 rounded-full mr-2 bg-green-400"></div>
                                                Active
                                            </span>
                                            {features.length > 0 && (
                                                <div className="text-xs text-gray-400 mt-1">
                                                    {features.length} features
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-2">
                                                <motion.button
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onPlanSelect(plan.id);
                                                    }}
                                                    className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-all duration-200"
                                                    title="View Details"
                                                >
                                                    <i className="ri-eye-line"></i>
                                                </motion.button>
                                                <motion.button
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    onClick={(e) => handleEditPlan(plan.id, e)}
                                                    className="p-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200"
                                                    title="Edit Plan"
                                                >
                                                    <i className="ri-edit-line"></i>
                                                </motion.button>
                                                <div className="relative group">
                                                    <motion.button
                                                        whileHover={{ scale: 1.05 }}
                                                        whileTap={{ scale: 0.95 }}
                                                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-all duration-200"
                                                        title="More Actions"
                                                    >
                                                        <i className="ri-more-line"></i>
                                                    </motion.button>
                                                    {/* Dropdown Menu */}
                                                    <div className="absolute right-0 top-full mt-1 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
                                                        <div className="py-1">
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    // Add duplicate functionality
                                                                }}
                                                                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                                                            >
                                                                <i className="ri-file-copy-line mr-2"></i>
                                                                Duplicate Plan
                                                            </button>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    // Add archive functionality
                                                                }}
                                                                className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                                                            >
                                                                <i className="ri-archive-line mr-2"></i>
                                                                Archive Plan
                                                            </button>
                                                            <div className="border-t border-gray-700 my-1"></div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    // Add delete functionality
                                                                }}
                                                                className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                                                            >
                                                                <i className="ri-delete-bin-line mr-2"></i>
                                                                Delete Plan
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                    </motion.tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        </PlansErrorBoundaryWrapper>
    );
}