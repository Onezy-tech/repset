'use client';

import { api } from '@/trpc';
import { GymPlan } from '@/types/types';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface PlanDetailDrawerProps {
    planId: string | null;
    isOpen: boolean;
    onClose: () => void;
    gymId: string;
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

export default function PlanDetailDrawer({ planId, isOpen, onClose, gymId }: PlanDetailDrawerProps) {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('overview');

    const { data: planData, isLoading } = api.gym.plans.getById.useQuery(
        { id: planId || '' },
        { enabled: !!planId && isOpen }
    );

    const plan = planData?.plan;

    const tabs = [
        { id: 'overview', label: 'Overview', icon: 'ri-information-line' },
        { id: 'subscriptions', label: 'Subscriptions', icon: 'ri-user-line' },
        { id: 'analytics', label: 'Analytics', icon: 'ri-bar-chart-line' },
        { id: 'settings', label: 'Settings', icon: 'ri-settings-3-line' }
    ];

    const handleEditPlan = () => {
        if (planId) {
            router.push(`/${gymId}/admin/management/plans/${planId}`);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex justify-end"
            onClick={onClose}
        >
            <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-gray-900 w-full max-w-2xl h-full overflow-hidden flex flex-col border-l border-gray-800"
            >
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800">
                    <div>
                        <h2 className="text-xl font-bold text-white">Plan Details</h2>
                        <p className="text-gray-400 text-sm mt-1">View and manage plan information</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                    >
                        <i className="ri-close-line text-xl"></i>
                    </button>
                </div>

                {isLoading ? (
                    <div className="flex-1 p-6">
                        <div className="animate-pulse space-y-6">
                            <div className="h-32 bg-gray-800 rounded-xl"></div>
                            <div className="h-12 bg-gray-800 rounded"></div>
                            <div className="space-y-3">
                                {[...Array(6)].map((_, i) => (
                                    <div key={i} className="h-16 bg-gray-800/50 rounded"></div>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : plan ? (
                    <>
                        {/* Plan Header */}
                        <div className="p-6 border-b border-gray-800">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <div className="flex items-center gap-3 mb-2">
                                        <h3 className="text-2xl font-bold text-white">{plan.name}</h3>
                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                                            <div className="w-1.5 h-1.5 rounded-full mr-2 bg-green-400"></div>
                                            Active
                                        </span>
                                    </div>
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-3xl font-black text-white">₹{plan.price.toLocaleString()}</span>
                                        <span className="text-gray-400">/{plan.durationDays} days</span>
                                        <span className="text-sm text-gray-500">
                                            (₹{Math.round(plan.price / plan.durationDays)}/day)
                                        </span>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleEditPlan}
                                        className="p-2 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 rounded-lg transition-colors"
                                    >
                                        <i className="ri-edit-line"></i>
                                    </button>
                                </div>
                            </div>

                            {/* Stats */}
                            <div className="grid grid-cols-3 gap-4 mb-4">
                                <div className="text-center p-3 bg-gray-800/30 rounded-xl">
                                    <div className="text-xl font-bold text-green-400">0</div>
                                    <div className="text-xs text-gray-400">Active Subscriptions</div>
                                </div>
                                <div className="text-center p-3 bg-gray-800/30 rounded-xl">
                                    <div className="text-xl font-bold text-blue-400">₹0</div>
                                    <div className="text-xs text-gray-400">Monthly Revenue</div>
                                </div>
                                <div className="text-center p-3 bg-gray-800/30 rounded-xl">
                                    <div className="text-xl font-bold text-purple-400">{plan.durationDays}</div>
                                    <div className="text-xs text-gray-400">Days Duration</div>
                                </div>
                            </div>

                            <p className="text-gray-400">
                                {(plan as any).description || 'No description available'}
                            </p>
                        </div>

                        {/* Tabs */}
                        <div className="flex border-b border-gray-800">
                            {tabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 font-medium transition-colors ${activeTab === tab.id
                                        ? 'text-red-400 border-b-2 border-red-500'
                                        : 'text-gray-400 hover:text-white'
                                        }`}
                                >
                                    <i className={tab.icon}></i>
                                    <span className="hidden sm:block">{tab.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 overflow-y-auto">
                            {/* Overview Tab */}
                            {activeTab === 'overview' && (
                                <div className="p-6 space-y-6">
                                    {/* Features */}
                                    <div>
                                        <h4 className="font-semibold text-white mb-3">Plan Features</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {getPointers(plan).map((feature, idx) => (
                                                <div key={idx} className="flex items-center gap-2 text-sm">
                                                    <i className="ri-check-line text-green-400"></i>
                                                    <span className="text-gray-300">{feature}</span>
                                                </div>
                                            ))}
                                            {getPointers(plan).length === 0 && (
                                                <p className="text-gray-500 text-sm">No features listed</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Plan Details */}
                                    <div>
                                        <h4 className="font-semibold text-white mb-3">Plan Information</h4>
                                        <div className="space-y-3">
                                            <div className="flex justify-between py-2 border-b border-gray-800/50">
                                                <span className="text-gray-400">Duration</span>
                                                <span className="text-white">{plan.durationDays} days</span>
                                            </div>
                                            <div className="flex justify-between py-2 border-b border-gray-800/50">
                                                <span className="text-gray-400">Price per day</span>
                                                <span className="text-white">₹{Math.round(plan.price / plan.durationDays)}</span>
                                            </div>
                                            <div className="flex justify-between py-2 border-b border-gray-800/50">
                                                <span className="text-gray-400">Created</span>
                                                <span className="text-white">
                                                    {new Date(plan.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <div className="flex justify-between py-2">
                                                <span className="text-gray-400">Last Modified</span>
                                                <span className="text-white">
                                                    {new Date(plan.updatedAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Subscriptions Tab */}
                            {activeTab === 'subscriptions' && (
                                <div className="p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <h4 className="font-semibold text-white">Active Subscriptions</h4>
                                        <span className="text-sm text-gray-400">0 total</span>
                                    </div>
                                    <div className="text-center py-12 text-gray-400">
                                        <i className="ri-user-line text-4xl mb-4"></i>
                                        <p>No active subscriptions yet</p>
                                    </div>
                                </div>
                            )}

                            {/* Analytics Tab */}
                            {activeTab === 'analytics' && (
                                <div className="p-6">
                                    <h4 className="font-semibold text-white mb-4">Plan Analytics</h4>
                                    <div className="text-center py-12 text-gray-400">
                                        <i className="ri-bar-chart-line text-4xl mb-4"></i>
                                        <p>Analytics coming soon...</p>
                                    </div>
                                </div>
                            )}

                            {/* Settings Tab */}
                            {activeTab === 'settings' && (
                                <div className="p-6">
                                    <h4 className="font-semibold text-white mb-4">Plan Settings</h4>
                                    <div className="space-y-4">
                                        <button
                                            onClick={handleEditPlan}
                                            className="w-full flex items-center gap-3 p-4 bg-gray-800/30 hover:bg-gray-800/50 rounded-xl transition-colors text-left"
                                        >
                                            <i className="ri-edit-line text-red-400"></i>
                                            <div>
                                                <div className="font-medium text-white">Edit Plan</div>
                                                <div className="text-sm text-gray-400">Modify plan details and features</div>
                                            </div>
                                        </button>
                                        <button className="w-full flex items-center gap-3 p-4 bg-gray-800/30 hover:bg-gray-800/50 rounded-xl transition-colors text-left">
                                            <i className="ri-file-copy-line text-blue-400"></i>
                                            <div>
                                                <div className="font-medium text-white">Duplicate Plan</div>
                                                <div className="text-sm text-gray-400">Create a copy of this plan</div>
                                            </div>
                                        </button>
                                        <button className="w-full flex items-center gap-3 p-4 bg-gray-800/30 hover:bg-gray-800/50 rounded-xl transition-colors text-left">
                                            <i className="ri-archive-line text-amber-400"></i>
                                            <div>
                                                <div className="font-medium text-white">Archive Plan</div>
                                                <div className="text-sm text-gray-400">Hide this plan from new subscriptions</div>
                                            </div>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                            <i className="ri-error-warning-line text-4xl text-gray-500 mb-4"></i>
                            <p className="text-gray-400">Plan not found</p>
                        </div>
                    </div>
                )}
            </motion.div>
        </motion.div>
    );
}