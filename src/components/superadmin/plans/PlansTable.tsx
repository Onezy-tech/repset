'use client';

import { showBulkDeleteConfirmation, showConfirmationToast, showDeleteConfirmation } from '@/lib/utils/confirmationToast';
import { api } from '@/trpc';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import EditPlanModal from './EditPlanModal';
import PlanDetailModal from './PlanDetailModal';
import { UiPlan } from './types';

import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Checkbox } from '../../ui/checkbox';

type ApiPlan = {
    id: string;
    name: string;
    price: number;                 // Decimal converted to number
    duration: number;              // duration in days
    trialDuration: number;         // trial duration in days
    description: string;
    gymLimit: number;              // -1 means unlimited
    platformPlanFeatures?: { feature: { name: string } }[]; // New relationship
    features?: string[];           // Deprecated - kept for compatibility
    razorpayPlanId: string | null; // Razorpay integration ID
    status: 'ACTIVE' | 'INACTIVE';
    activeSubscriptions: number;
    totalRevenue: number;
    isPopular?: boolean;
};


const inr = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
});

interface PlansTableProps {
    searchQuery?: string;
    onDataChange?: () => void;
}

export default function PlansTable({ searchQuery = '', onDataChange }: PlansTableProps) {
    const [selectedPlans, setSelectedPlans] = useState<string[]>([]);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<UiPlan | null>(null);
    const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
    const [sortBy, setSortBy] = useState<'name' | 'price' | 'subscriptions' | 'revenue'>('name');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const { data, isLoading, error } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery();

    const utils = api.useUtils();

    const deletePlanMutation = api.superAdmin.planManagement.deletePlatformPlan.useMutation({
        onSuccess: (response) => {
            const message = response.razorpayDeactivated
                ? 'Plan deleted successfully and deactivated in Razorpay!'
                : 'Plan deleted successfully!';
            toast.success(message);
            utils.superAdmin.getPlatformPlans.getAllPlatformPlans.invalidate();
            onDataChange?.();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to delete plan');
        },
    });

    const toggleStatusMutation = api.superAdmin.planManagement.togglePlanStatus.useMutation({
        onSuccess: (response) => {
            toast.success(`Plan ${response.data.status.toLowerCase() === 'active' ? 'activated' : 'deactivated'} successfully!`);
            utils.superAdmin.getPlatformPlans.getAllPlatformPlans.invalidate();
            onDataChange?.();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to update plan status');
        },
    });

    const plans: UiPlan[] = useMemo(() => {
        const apiPlans: ApiPlan[] = data?.plans ?? [];
        return apiPlans.map((p): UiPlan => {
            const priceNumber = p.price || 0;
            const durationInDays = p.duration;
            const trialDurationInDays = p.trialDuration || 0;

            // Convert days to months for display (assuming 30 days = 1 month)
            const durationInMonths = Math.round(durationInDays / 30);
            const trialDurationInMonths = Math.round(trialDurationInDays / 30);

            return {
                // Base PlatformPlan properties
                id: p.id,
                name: p.name,
                description: p.description,
                price: priceNumber, // Convert string to number
                duration: p.duration,
                trialDuration: p.trialDuration,
                gymLimit: p.gymLimit,
                platformPlanFeatures: p.platformPlanFeatures?.map(ppf => ppf.feature?.name).filter(Boolean) ?? [],
                razorpayPlanId: p.razorpayPlanId,
                status: p.status,

                // UI-specific computed fields
                priceNumber,
                priceLabel: inr.format(priceNumber),
                durationLabel: durationInMonths === 1 ? 'per month' : `per ${durationInMonths} months`,
                trialDurationLabel: trialDurationInDays === 0 ? 'No trial' :
                    trialDurationInDays < 30 ? `${trialDurationInDays} days trial` :
                        trialDurationInMonths === 1 ? '1 month trial' : `${trialDurationInMonths} months trial`,
                gymLimitLabel: p.gymLimit === -1 ? 'Unlimited gyms' : `${p.gymLimit} gyms`,
                subscriptions: p.activeSubscriptions ?? 0,
                revenueLabel: inr.format(p.totalRevenue ?? 0),
                statusRaw: p.status,
                statusUi: p.status === 'ACTIVE' ? 'active' : 'inactive',

                // Additional UI fields
                isPopular: p.isPopular,
                activeSubscriptions: p.activeSubscriptions,
                totalRevenue: p.totalRevenue,
            };
        });
    }, [data]);

    const filteredPlans = useMemo(() => {
        let filtered = plans;

        // Apply status filter
        if (filterStatus !== 'all') {
            filtered = filtered.filter(p => p.statusUi === filterStatus);
        }

        // Apply search filter
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(p =>
                p.name.toLowerCase().includes(query) ||
                p.description.toLowerCase().includes(query) ||
                p.priceLabel.toLowerCase().includes(query) ||
                p.gymLimitLabel.toLowerCase().includes(query) ||
                (p.razorpayPlanId && p.razorpayPlanId.toLowerCase().includes(query))
            );
        }

        // Apply sorting
        filtered.sort((a, b) => {
            let aVal: any, bVal: any;

            switch (sortBy) {
                case 'name':
                    aVal = a.name.toLowerCase();
                    bVal = b.name.toLowerCase();
                    break;
                case 'price':
                    aVal = a.priceNumber;
                    bVal = b.priceNumber;
                    break;
                case 'subscriptions':
                    aVal = a.subscriptions;
                    bVal = b.subscriptions;
                    break;
                case 'revenue':
                    // Extract numeric value from revenueLabel
                    aVal = parseFloat(a.revenueLabel.replace(/[^0-9.-]+/g, '')) || 0;
                    bVal = parseFloat(b.revenueLabel.replace(/[^0-9.-]+/g, '')) || 0;
                    break;
                default:
                    aVal = a.name.toLowerCase();
                    bVal = b.name.toLowerCase();
            }

            if (typeof aVal === 'string') {
                return sortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            } else {
                return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
            }
        });

        return filtered;
    }, [plans, filterStatus, searchQuery, sortBy, sortOrder]);

    const allSelected = filteredPlans.length > 0 && selectedPlans.length === filteredPlans.length;
    const isIndeterminate = selectedPlans.length > 0 && !allSelected;

    const toggleSelectAll = () => {
        if (selectedPlans.length === filteredPlans.length) {
            setSelectedPlans([]);
        } else {
            setSelectedPlans(filteredPlans.map((p) => p.id));
        }
    };

    const toggleSelectOne = (id: string) => {
        setSelectedPlans((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleEditPlan = (plan: UiPlan) => {
        setSelectedPlan(plan);
        setShowEditModal(true);
    };

    const handleViewDetails = (plan: UiPlan) => {
        setSelectedPlan(plan);
        setShowDetailModal(true);
    };

    const handleDeletePlan = (plan: UiPlan) => {
        const message = plan.razorpayPlanId
            ? `Are you sure you want to delete the plan "${plan.name}"? This will also deactivate the plan in Razorpay. This action cannot be undone.`
            : `Are you sure you want to delete the plan "${plan.name}"? This action cannot be undone.`;

        showDeleteConfirmation(
            plan.name,
            () => deletePlanMutation.mutate({ id: plan.id }),
            {
                message,
                confirmText: plan.razorpayPlanId ? 'Delete & Deactivate' : 'Delete'
            }
        );
    };

    const handleToggleStatus = (plan: UiPlan) => {
        toggleStatusMutation.mutate({ id: plan.id });
    };

    const handleBulkDelete = () => {
        const selectedPlanDetails = selectedPlans.map(id => {
            const plan = filteredPlans.find(p => p.id === id);
            return plan;
        }).filter(Boolean) as UiPlan[];

        const planNames = selectedPlanDetails.map(p => p.name).join(', ');
        const hasRazorpayPlans = selectedPlanDetails.some(p => p.razorpayPlanId);

        const message = hasRazorpayPlans
            ? `Are you sure you want to delete ${selectedPlans.length} plan(s): ${planNames}? Plans with Razorpay integration will also be deactivated in Razorpay. This action cannot be undone.`
            : `Are you sure you want to delete ${selectedPlans.length} plan(s): ${planNames}? This action cannot be undone.`;

        showBulkDeleteConfirmation(
            selectedPlans.length,
            'plan',
            planNames,
            () => {
                selectedPlans.forEach(planId => {
                    deletePlanMutation.mutate({ id: planId });
                });
                setSelectedPlans([]);
            },
            {
                message,
                confirmText: hasRazorpayPlans ? `Delete & Deactivate ${selectedPlans.length} plans` : `Delete ${selectedPlans.length} plans`
            }
        );
    };

    const handleBulkToggleStatus = (targetStatus: 'ACTIVE' | 'INACTIVE') => {
        const actionText = targetStatus === 'ACTIVE' ? 'activate' : 'deactivate';
        const actionTextCap = targetStatus === 'ACTIVE' ? 'Activate' : 'Deactivate';

        const plansToUpdate = selectedPlans.filter(planId => {
            const plan = filteredPlans.find(p => p.id === planId);
            return plan && plan.statusRaw !== targetStatus;
        });

        if (plansToUpdate.length === 0) {
            toast.info(`All selected plans are already ${targetStatus.toLowerCase()}`);
            return;
        }

        showConfirmationToast(
            {
                title: `${actionTextCap} Plans`,
                message: `Are you sure you want to ${actionText} ${plansToUpdate.length} selected plan(s)?`,
                confirmText: actionTextCap,
                cancelText: 'Cancel',
                variant: targetStatus === 'ACTIVE' ? 'info' : 'warning'
            },
            () => {
                plansToUpdate.forEach(planId => {
                    toggleStatusMutation.mutate({ id: planId });
                });
                setSelectedPlans([]);
            }
        );
    };

    if (isLoading) {
        return (
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 text-gray-300">
                Loading plans…
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl p-6">
                Failed to load plans.
            </div>
        );
    }

    return (
        <>
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden">
                {/* Header */}
                <div className="p-6 border-b border-gray-800">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-white">All Platform Plans</h3>

                        <div className="flex items-center gap-3">
                            {/* Status Filter */}
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
                                className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm pr-8"
                            >
                                <option value="all">All Status</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>

                            {/* Sort Dropdown */}
                            <select
                                value={`${sortBy}-${sortOrder}`}
                                onChange={(e) => {
                                    const [field, order] = e.target.value.split('-');
                                    setSortBy(field as typeof sortBy);
                                    setSortOrder(order as typeof sortOrder);
                                }}
                                className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm pr-8"
                            >
                                <option value="name-asc">Name A-Z</option>
                                <option value="name-desc">Name Z-A</option>
                                <option value="price-asc">Price Low-High</option>
                                <option value="price-desc">Price High-Low</option>
                                <option value="subscriptions-desc">Most Subscriptions</option>
                                <option value="subscriptions-asc">Least Subscriptions</option>
                                <option value="revenue-desc">Highest Revenue</option>
                                <option value="revenue-asc">Lowest Revenue</option>
                            </select>

                            {/* Search/Filter Indicator */}
                            {(searchQuery || filterStatus !== 'all') && (
                                <div className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                                    <i className="ri-filter-3-line text-blue-400 text-sm"></i>
                                    <span className="text-blue-400 text-sm">
                                        {filteredPlans.length} of {plans.length}
                                    </span>
                                    {(searchQuery || filterStatus !== 'all') && (
                                        <button
                                            onClick={() => {
                                                setFilterStatus('all');
                                                // Note: searchQuery reset is handled by parent component
                                            }}
                                            className="text-blue-400 hover:text-blue-300 text-xs"
                                        >
                                            <i className="ri-close-line"></i>
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {selectedPlans.length > 0 && (
                        <div className="flex items-center gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                            <span className="text-sm text-blue-400">{selectedPlans.length} plan{selectedPlans.length > 1 ? 's' : ''} selected</span>

                            <div className="flex items-center gap-2">
                                <Button
                                    variant="ghost"
                                    onClick={() => handleBulkToggleStatus('ACTIVE')}
                                    disabled={deletePlanMutation.isPending || toggleStatusMutation.isPending}
                                    className="px-3 py-1 bg-green-500/10 text-green-400 hover:bg-green-500/20 h-7 text-xs"
                                >
                                    <i className="ri-check-line mr-1"></i>
                                    Activate
                                </Button>

                                <Button
                                    variant="ghost"
                                    onClick={() => handleBulkToggleStatus('INACTIVE')}
                                    disabled={deletePlanMutation.isPending || toggleStatusMutation.isPending}
                                    className="px-3 py-1 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 h-7 text-xs"
                                >
                                    <i className="ri-pause-line mr-1"></i>
                                    Deactivate
                                </Button>

                                <Button
                                    variant="ghost"
                                    onClick={handleBulkDelete}
                                    disabled={deletePlanMutation.isPending || toggleStatusMutation.isPending}
                                    className="px-3 py-1 bg-red-500/10 text-red-400 hover:bg-red-500/20 h-7 text-xs"
                                >
                                    <i className="ri-delete-bin-line mr-1"></i>
                                    Delete
                                </Button>

                                <Button
                                    variant="ghost"
                                    onClick={() => setSelectedPlans([])}
                                    className="px-3 py-1 bg-gray-500/10 text-gray-400 hover:bg-gray-500/20 h-7 text-xs"
                                >
                                    <i className="ri-close-line mr-1"></i>
                                    Clear
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-gray-800/50">
                            <TableRow>
                                <TableHead className="w-[48px]">
                                    <Checkbox
                                        checked={allSelected ? true : isIndeterminate ? 'indeterminate' : false}
                                        onCheckedChange={toggleSelectAll}
                                        className="border-gray-600 data-[state=checked]:bg-blue-600"
                                    />
                                </TableHead>
                                <TableHead className="text-gray-300 font-medium">Plan Details</TableHead>
                                <TableHead className="text-gray-300 font-medium">Pricing & Trial</TableHead>
                                <TableHead className="text-gray-300 font-medium">Limits</TableHead>
                                <TableHead className="text-gray-300 font-medium">Integration</TableHead>
                                <TableHead className="text-gray-300 font-medium">Subscriptions</TableHead>
                                <TableHead className="text-gray-300 font-medium">Revenue</TableHead>
                                <TableHead className="text-gray-300 font-medium">Status</TableHead>
                                <TableHead className="text-gray-300 font-medium">Actions</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {filteredPlans.map((plan) => (
                                <TableRow key={plan.id} className="border-gray-800 hover:bg-gray-800/30">
                                    <TableCell className="align-top">
                                        <Checkbox
                                            checked={selectedPlans.includes(plan.id)}
                                            onCheckedChange={() => toggleSelectOne(plan.id)}
                                            className="border-gray-600 data-[state=checked]:bg-blue-600"
                                        />
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-medium text-white">{plan.name}</h4>
                                                {plan.isPopular && (
                                                    <span className="px-2 py-0.5 text-[10px] rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                                        Popular
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-gray-400 mt-1">{plan.description}</p>
                                            <div className="flex flex-wrap gap-1 mt-2">
                                                {(plan.platformPlanFeatures || []).slice(0, 2).map((f, i) => (
                                                    <span key={i} className="px-2 py-1 bg-blue-500/10 text-blue-400 text-xs rounded">
                                                        {f}
                                                    </span>
                                                ))}
                                                {(plan.platformPlanFeatures || []).length > 2 && (
                                                    <span className="px-2 py-1 bg-gray-700 text-gray-400 text-xs rounded">
                                                        +{(plan.platformPlanFeatures || []).length - 2} more
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <div className="font-semibold text-white text-lg">{plan.priceLabel}</div>
                                        <div className="text-sm text-gray-400">{plan.durationLabel}</div>
                                        <div className="text-xs text-blue-400 mt-1">{plan.trialDurationLabel}</div>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <div className="text-white">{plan.gymLimitLabel}</div>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <div className="text-white">
                                            {plan.razorpayPlanId ? (
                                                <div>
                                                    <div className="text-xs text-green-400">✓ Integrated</div>
                                                    <div className="text-xs text-gray-400 font-mono">{plan.razorpayPlanId}</div>
                                                </div>
                                            ) : (
                                                <div className="text-xs text-gray-400">Not integrated</div>
                                            )}
                                        </div>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <div className="font-medium text-white">
                                            {mounted ? (plan.subscriptions ?? 0).toLocaleString('en-IN') : (plan.subscriptions ?? 0)}
                                        </div>
                                        <div className="text-sm text-gray-400">active</div>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <div className="font-medium text-white">{plan.revenueLabel}</div>
                                        <div className="text-sm text-gray-400">total</div>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <button
                                            onClick={() => handleToggleStatus(plan)}
                                            disabled={toggleStatusMutation.isPending}
                                            className={`px-2 py-1 rounded-full text-xs cursor-pointer transition-colors hover:opacity-80 disabled:opacity-50 ${plan.statusUi === 'active'
                                                ? 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
                                                : 'bg-gray-500/10 text-gray-400 hover:bg-gray-500/20'
                                                }`}
                                            title="Click to toggle status"
                                        >
                                            {toggleStatusMutation.isPending ? '...' : plan.statusUi}
                                        </button>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="ghost"
                                                onClick={() => handleViewDetails(plan)}
                                                className="w-8 h-8 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10"
                                                title="View details"
                                            >
                                                <i className="ri-eye-line" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                onClick={() => handleEditPlan(plan)}
                                                className="w-8 h-8 text-gray-400 hover:text-green-400 hover:bg-green-500/10"
                                                title="Edit"
                                            >
                                                <i className="ri-edit-line" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                onClick={() => handleDeletePlan(plan)}
                                                disabled={deletePlanMutation.isPending}
                                                className="w-8 h-8 text-gray-400 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                                                title="Delete"
                                            >
                                                <i className="ri-delete-bin-line" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}

                            {filteredPlans.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={9} className="p-8 text-center text-gray-400">
                                        No plans found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Footer / Pagination stub */}
                <div className="p-4 border-t border-gray-800 flex items-center justify-between">
                    <div className="text-sm text-gray-400">
                        Showing {filteredPlans.length} of {plans.length} plans
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" disabled className="border-gray-700 text-gray-400 bg-gray-800">
                            Previous
                        </Button>
                        <span className="px-3 py-1 bg-blue-600 text-white rounded">1</span>
                        <Button variant="outline" disabled className="border-gray-700 text-gray-400 bg-gray-800">
                            Next
                        </Button>
                    </div>
                </div>
            </div>

            <EditPlanModal
                isOpen={showEditModal}
                onClose={() => setShowEditModal(false)}
                plan={selectedPlan}
            />
            <PlanDetailModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                plan={selectedPlan}
            />
        </>
    );
}
