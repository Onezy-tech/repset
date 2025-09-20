
'use client';

interface PlanDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    plan: any;
}

export default function PlanDetailModal({ isOpen, onClose, plan }: PlanDetailModalProps) {
    if (!isOpen || !plan) return null;

    const recentSubscriptions = [
        {
            id: 'sub_001',
            gymName: 'FitZone Premium',
            admin: 'John Smith',
            startDate: '2024-03-15',
            status: 'active',
            revenue: plan.price
        },
        {
            id: 'sub_002',
            gymName: 'PowerHouse Gym',
            admin: 'Sarah Johnson',
            startDate: '2024-03-12',
            status: 'active',
            revenue: plan.price
        },
        {
            id: 'sub_003',
            gymName: 'Elite Fitness',
            admin: 'Mike Chen',
            startDate: '2024-03-10',
            status: 'active',
            revenue: plan.price
        },
        {
            id: 'sub_004',
            gymName: 'Urban Gym',
            admin: 'Lisa Brown',
            startDate: '2024-03-08',
            status: 'cancelled',
            revenue: 0
        }
    ];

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
                                        <dd className="text-white">{plan.createdAt}</dd>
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
                                        <div className="text-2xl font-bold text-blue-400">{plan.subscriptions.toLocaleString()}</div>
                                        <div className="text-sm text-gray-400">Active Subscriptions</div>
                                    </div>

                                    <div className="text-center p-4 bg-green-500/10 rounded-lg">
                                        <div className="text-2xl font-bold text-green-400">${plan.revenue.toLocaleString()}</div>
                                        <div className="text-sm text-gray-400">Monthly Revenue</div>
                                    </div>

                                    <div className="text-center p-4 bg-purple-500/10 rounded-lg">
                                        <div className="text-2xl font-bold text-purple-400">
                                            ${(plan.revenue / plan.subscriptions).toFixed(2)}
                                        </div>
                                        <div className="text-sm text-gray-400">Avg. Revenue per Sub</div>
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
                                    {plan.status === 'active' ? (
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
                                        <tr key={index} className="border-b border-gray-800">
                                            <td className="p-4">
                                                <div className="font-medium text-white">{sub.id}</div>
                                            </td>
                                            <td className="p-4">
                                                <div className="text-white">{sub.gymName}</div>
                                            </td>
                                            <td className="p-4">
                                                <div className="text-white">{sub.admin}</div>
                                            </td>
                                            <td className="p-4">
                                                <div className="text-gray-300">{sub.startDate}</div>
                                            </td>
                                            <td className="p-4">
                                                <span className={`px-2 py-1 rounded-full text-xs ${sub.status === 'active'
                                                    ? 'bg-green-500/10 text-green-400'
                                                    : 'bg-red-500/10 text-red-400'
                                                    }`}>
                                                    {sub.status}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="font-medium text-white">
                                                    ${sub.revenue}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
