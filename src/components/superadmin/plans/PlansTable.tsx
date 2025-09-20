'use client';

import { useMemo, useState } from 'react';
import { api } from '../../../trpc';
import EditPlanModal from './EditPlanModal';
import PlanDetailModal from './PlanDetailModal';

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
    price: string;                 // string from API
    duration: number;              // duration in days
    trialDuration: number;         // trial duration in days
    description: string;
    gymLimit: number;              // -1 means unlimited
    features: string[];
    razorpayPlanId: string | null; // Razorpay integration ID
    status: 'ACTIVE' | 'INACTIVE';
    activeSubscriptions: number;
    totalRevenue: number;
    isPopular?: boolean;
};

type UiPlan = {
    id: string;
    name: string;
    description: string;
    priceNumber: number;
    priceLabel: string;
    durationLabel: string;
    trialDurationLabel: string;
    gymLimitLabel: string;
    features: string[];
    razorpayPlanId: string | null;
    subscriptions: number;
    revenueLabel: string;
    statusRaw: 'ACTIVE' | 'INACTIVE';
    statusUi: 'active' | 'inactive';
    isPopular?: boolean;
};

const inr = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
});

export default function PlansTable() {
    const [selectedPlans, setSelectedPlans] = useState<string[]>([]);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<UiPlan | null>(null);
    const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

    const { data, isLoading, error } = api.superAdmin.getPlatformPlans.getAllPlatformPlans.useQuery();

    const plans: UiPlan[] = useMemo(() => {
        const apiPlans: ApiPlan[] = data?.plans ?? [];
        return apiPlans.map((p) => {
            const priceNumber = Number(p.price) || 0;
            const durationInDays = p.duration;
            const trialDurationInDays = p.trialDuration || 0;

            // Convert days to months for display (assuming 30 days = 1 month)
            const durationInMonths = Math.round(durationInDays / 30);
            const trialDurationInMonths = Math.round(trialDurationInDays / 30);

            return {
                id: p.id,
                name: p.name,
                description: p.description,
                priceNumber,
                priceLabel: inr.format(priceNumber),
                durationLabel: durationInMonths === 1 ? 'per month' : `per ${durationInMonths} months`,
                trialDurationLabel: trialDurationInDays === 0 ? 'No trial' :
                    trialDurationInDays < 30 ? `${trialDurationInDays} days trial` :
                        trialDurationInMonths === 1 ? '1 month trial' : `${trialDurationInMonths} months trial`,
                gymLimitLabel: p.gymLimit === -1 ? 'Unlimited gyms' : `${p.gymLimit} gyms`,
                features: p.features,
                razorpayPlanId: p.razorpayPlanId,
                subscriptions: p.activeSubscriptions ?? 0,
                revenueLabel: inr.format(p.totalRevenue ?? 0),
                statusRaw: p.status,
                statusUi: p.status === 'ACTIVE' ? 'active' : 'inactive',
                isPopular: p.isPopular,
            };
        });
    }, [data]);

    const filteredPlans = useMemo(
        () => plans.filter((p) => (filterStatus === 'all' ? true : p.statusUi === filterStatus)),
        [plans, filterStatus]
    );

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
                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
                                className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm pr-8"
                            >
                                <option value="all">All Status</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>

                            <Button variant="outline" className="border-gray-700 text-gray-300 hover:text-white bg-gray-800">
                                <i className="ri-filter-line w-4 h-4" />
                            </Button>
                        </div>
                    </div>

                    {selectedPlans.length > 0 && (
                        <div className="flex items-center gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                            <span className="text-sm text-blue-400">{selectedPlans.length} plans selected</span>
                            <Button variant="ghost" className="px-3 py-1 bg-red-500/10 text-red-400 hover:bg-red-500/20 h-7">
                                Deactivate
                            </Button>
                            <Button variant="ghost" className="px-3 py-1 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 h-7">
                                Bulk Edit
                            </Button>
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
                                                {plan.features.slice(0, 2).map((f, i) => (
                                                    <span key={i} className="px-2 py-1 bg-blue-500/10 text-blue-400 text-xs rounded">
                                                        {f}
                                                    </span>
                                                ))}
                                                {plan.features.length > 2 && (
                                                    <span className="px-2 py-1 bg-gray-700 text-gray-400 text-xs rounded">
                                                        +{plan.features.length - 2} more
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
                                            {(plan.subscriptions ?? 0).toLocaleString('en-IN')}
                                        </div>
                                        <div className="text-sm text-gray-400">active</div>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <div className="font-medium text-white">{plan.revenueLabel}</div>
                                        <div className="text-sm text-gray-400">total</div>
                                    </TableCell>

                                    <TableCell className="align-top">
                                        <span
                                            className={`px-2 py-1 rounded-full text-xs ${plan.statusUi === 'active'
                                                ? 'bg-green-500/10 text-green-400'
                                                : 'bg-gray-500/10 text-gray-400'
                                                }`}
                                        >
                                            {plan.statusUi}
                                        </span>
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
                                                className="w-8 h-8 text-gray-400 hover:text-red-400 hover:bg-red-500/10"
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
