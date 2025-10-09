
'use client';

import { api } from '@/trpc';
import { useEffect, useState } from 'react';
import { PlanDetailModalProps } from './types';



export default function PlanDetailModal({ isOpen, onClose, plan, onDataChange }: PlanDetailModalProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Always call hooks - move the early return after all hooks
    const { data: subscriptionsData, isLoading: subscriptionsLoading } = api.superAdmin.recentSubscriptions.getRecentPlatformSubscriptions.useQuery(
        {
            planId: plan?.id || '',
            limit: 10
        },
        {
            enabled: !!plan?.id && isOpen
        }
    );

    // Early return after all hooks are called
    if (!isOpen || !plan) return null;

    const recentSubscriptions = subscriptionsData?.subscriptions || [];

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-gray-800">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-semibold text-white">{plan.name} Plan Details</h2>
                            <p className="text-gray-400 mt-1">{plan.description}</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded"
                        >
                            <i className="ri-close-line"></i>
                        </button>
                    </div>
                </div>

                <div className="p-6">
                    {/* Plan Overview */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                        {/* Plan Info */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-gray-800/50 rounded-lg p-6">
                                <h3 className="text-lg font-semibold text-white mb-4">Plan Information</h3>
                                <dl className="grid grid-cols-2 gap-4">
                                    <div>
                                        <dt className="text-sm text-gray-400">Price</dt>
                                        <dd className="text-xl font-bold text-white">{plan.priceLabel}</dd>
                                        <dd className="text-sm text-gray-400">{plan.durationLabel}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm text-gray-400">Trial Period</dt>
                                        <dd className="text-lg text-white">{plan.trialDurationLabel}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm text-gray-400">Gym Limit</dt>
                                        <dd className="text-lg text-white">{plan.gymLimitLabel}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm text-gray-400">Razorpay Integration</dt>
                                        <dd className="text-sm text-white">
                                            {plan.razorpayPlanId ? (
                                                <div>
                                                    <span className="text-green-400">✓ Integrated</span>
                                                    <div className="text-xs text-gray-400 font-mono mt-1">{plan.razorpayPlanId}</div>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">Not integrated</span>
                                            )}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm text-gray-400">Status</dt>
                                        <dd>
                                            <span className={`px-2 py-1 rounded-full text-xs ${plan.statusUi === 'active'
                                                ? 'bg-green-500/10 text-green-400'
                                                : 'bg-gray-500/10 text-gray-400'
                                                }`}>
                                                {plan.statusUi}
                                            </span>
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-sm text-gray-400">Created</dt>
                                        <dd className="text-white">{plan.createdAt ? new Date(plan.createdAt).toLocaleDateString() : 'N/A'}</dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Features */}
                            <div className="bg-gray-800/50 rounded-lg p-6">
                                <h3 className="text-lg font-semibold text-white mb-4">Included Features</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {plan.features.map((feature: string, index: number) => (
                                        <div key={index} className="flex items-center gap-3 p-3 bg-gray-900/50 rounded-lg">
                                            <i className="ri-check-line text-green-400"></i>
                                            <span className="text-white">{feature}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="space-y-6">
                            <div className="bg-gray-800/50 rounded-lg p-6">
                                <h3 className="text-lg font-semibold text-white mb-4">Performance Stats</h3>
                                <div className="space-y-4">
                                    <div className="text-center p-4 bg-blue-500/10 rounded-lg">
                                        <div className="text-2xl font-bold text-blue-400">
                                            {mounted ? (plan.subscriptions || 0).toLocaleString() : (plan.subscriptions || 0)}
                                        </div>
                                        <div className="text-sm text-gray-400">Active Subscriptions</div>
                                    </div>

                                    <div className="text-center p-4 bg-green-500/10 rounded-lg">
                                        <div className="text-2xl font-bold text-green-400">
                                            {plan.revenueLabel || '₹0'}
                                        </div>
                                        <div className="text-sm text-gray-400">Total Revenue</div>
                                    </div>

                                    <div className="text-center p-4 bg-purple-500/10 rounded-lg">
                                        <div className="text-2xl font-bold text-purple-400">
                                            {plan.subscriptions && plan.subscriptions > 0
                                                ? `₹${mounted ? ((plan.priceNumber || 0)).toLocaleString() : (plan.priceNumber || 0)}`
                                                : '₹0'
                                            }
                                        </div>
                                        <div className="text-sm text-gray-400">Price per Sub</div>
                                    </div>
                                </div>
                            </div>

                            {/* Quick Actions */}
                            <div className="bg-gray-800/50 rounded-lg p-6">
                                <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
                                <div className="space-y-3">
                                    <button className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm whitespace-nowrap">
                                        Edit Plan
                                    </button>
                                    <button className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm">
                                        Duplicate Plan
                                    </button>
                                    <button className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm">
                                        Export Data
                                    </button>
                                    {plan.statusUi === 'active' ? (
                                        <button className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm">
                                            Deactivate Plan
                                        </button>
                                    ) : (
                                        <button className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm">
                                            Activate Plan
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Recent Subscriptions */}
                    <div className="bg-gray-800/50 rounded-lg overflow-hidden">
                        <div className="p-6 border-b border-gray-700">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-semibold text-white">Recent Subscriptions</h3>
                                <button className="text-blue-400 hover:text-blue-300 text-sm">View All</button>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            {subscriptionsLoading ? (
                                <div className="flex items-center justify-center py-12">
                                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
                                    <span className="ml-2 text-gray-400">Loading subscriptions...</span>
                                </div>
                            ) : recentSubscriptions.length > 0 ? (
                                <table className="w-full">
                                    <thead className="bg-gray-900/50">
                                        <tr>
                                            <th className="text-left p-4 text-gray-300 font-medium">Subscription</th>
                                            <th className="text-left p-4 text-gray-300 font-medium">Gym</th>
                                            <th className="text-left p-4 text-gray-300 font-medium">Admin</th>
                                            <th className="text-left p-4 text-gray-300 font-medium">Start Date</th>
                                            <th className="text-left p-4 text-gray-300 font-medium">Status</th>
                                            <th className="text-left p-4 text-gray-300 font-medium">Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentSubscriptions.map((sub, index) => (
                                            <tr key={sub.id} className="border-b border-gray-800">
                                                <td className="p-4">
                                                    <div className="font-medium text-white text-xs">{sub.id.substring(0, 8)}...</div>
                                                    <div className="text-xs text-gray-400">{sub.planName}</div>
                                                </td>
                                                <td className="p-4">
                                                    <div className="text-white">{sub.gymName}</div>
                                                    {sub.gymStatus && (
                                                        <div className={`text-xs px-2 py-1 rounded mt-1 inline-block ${sub.gymStatus === 'ACTIVE' ? 'bg-green-500/10 text-green-400' :
                                                            sub.gymStatus === 'ON_TRIAL' ? 'bg-blue-500/10 text-blue-400' :
                                                                'bg-gray-500/10 text-gray-400'
                                                            }`}>
                                                            {sub.gymStatus}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    <div className="text-white">{sub.adminName}</div>
                                                    <div className="text-xs text-gray-400">{sub.adminEmail}</div>
                                                </td>
                                                <td className="p-4">
                                                    <div className="text-gray-300">
                                                        {mounted ? new Date(sub.startDate).toLocaleDateString() : 'Loading...'}
                                                    </div>
                                                    {sub.currentPeriodEnd && (
                                                        <div className="text-xs text-gray-400">
                                                            Until: {mounted ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'Loading...'}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    <span className={`px-2 py-1 rounded-full text-xs ${sub.status === 'ACTIVE'
                                                        ? 'bg-green-500/10 text-green-400'
                                                        : sub.status === 'INACTIVE'
                                                            ? 'bg-orange-500/10 text-orange-400'
                                                            : sub.status === 'CANCELLED'
                                                                ? 'bg-red-500/10 text-red-400'
                                                                : 'bg-gray-500/10 text-gray-400'
                                                        }`}>
                                                        {sub.status}
                                                    </span>
                                                </td>
                                                <td className="p-4">
                                                    <div className="font-medium text-white">
                                                        ₹{mounted ? sub.lastPaymentAmount.toLocaleString('en-IN') : sub.lastPaymentAmount}
                                                    </div>
                                                    {sub.lastPaymentDate && (
                                                        <div className="text-xs text-gray-400">
                                                            {mounted ? new Date(sub.lastPaymentDate).toLocaleDateString() : 'Loading...'}
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="text-center py-12">
                                    <div className="text-gray-400 mb-2">
                                        <i className="ri-inbox-line text-3xl"></i>
                                    </div>
                                    <p className="text-gray-400">No subscriptions found for this plan</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
