
'use client';

import { useState } from 'react';

export default function PlansOverview() {
    const [activeTab, setActiveTab] = useState('overview');

    const popularPlans = [
        {
            name: 'Professional',
            subscriptions: 3248,
            revenue: '$97,440',
            growth: '+15.2%',
            color: 'blue'
        },
        {
            name: 'Enterprise',
            subscriptions: 1842,
            revenue: '$147,360',
            growth: '+22.1%',
            color: 'purple'
        },
        {
            name: 'Basic',
            subscriptions: 2859,
            revenue: '$28,590',
            growth: '+8.5%',
            color: 'green'
        }
    ];

    const recentActivity = [
        {
            action: 'Plan Created',
            plan: 'Premium Pro',
            user: 'System Admin',
            time: '2 hours ago',
            icon: 'ri-add-circle-line',
            color: 'green'
        },
        {
            action: 'Plan Updated',
            plan: 'Enterprise',
            user: 'Sarah Johnson',
            time: '5 hours ago',
            icon: 'ri-edit-line',
            color: 'blue'
        },
        {
            action: 'Plan Deactivated',
            plan: 'Starter Plus',
            user: 'Mike Chen',
            time: '1 day ago',
            icon: 'ri-close-circle-line',
            color: 'red'
        },
        {
            action: 'Bulk Subscription',
            plan: 'Professional',
            user: 'Auto System',
            time: '2 days ago',
            icon: 'ri-group-line',
            color: 'purple'
        }
    ];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Popular Plans */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-white">Top Performing Plans</h3>
                    <button className="text-gray-400 hover:text-white">
                        <i className="ri-more-line w-4 h-4 flex items-center justify-center"></i>
                    </button>
                </div>

                <div className="space-y-4">
                    {popularPlans.map((plan, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full bg-${plan.color}-500`}></div>
                                <div>
                                    <h4 className="font-medium text-white">{plan.name}</h4>
                                    <p className="text-sm text-gray-400">{plan.subscriptions.toLocaleString()} subscriptions</p>
                                </div>
                            </div>

                            <div className="text-right">
                                <p className="font-semibold text-white">{plan.revenue}</p>
                                <p className="text-sm text-green-400">{plan.growth}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-white">Recent Activity</h3>
                    <button className="text-blue-400 hover:text-blue-300 text-sm">View All</button>
                </div>

                <div className="space-y-4">
                    {recentActivity.map((activity, index) => (
                        <div key={index} className="flex items-start gap-3">
                            <div className={`w-8 h-8 rounded-full bg-${activity.color}-500/10 flex items-center justify-center mt-1`}>
                                <i className={`${activity.icon} text-${activity.color}-400 text-sm`}></i>
                            </div>

                            <div className="flex-1 min-w-0">
                                <p className="text-sm text-white">
                                    <span className="font-medium">{activity.action}</span>
                                    <span className="text-gray-400"> - {activity.plan}</span>
                                </p>
                                <p className="text-xs text-gray-500">by {activity.user} • {activity.time}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
