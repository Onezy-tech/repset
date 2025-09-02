'use client';

import { motion } from 'framer-motion';

interface GymSubscription {
  id: string;
  gymId: string;
  planId: string;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'CANCELLED';
  startDate: string;
  currentPeriodEnd: string;
  nextBillingAt: string;
  plan: {
    name: string;
    price: number;
    currency: string;
    durationDays: number;
    features: string[];
  };
  gym: {
    name: string;
    slug: string;
  };
}

interface SubscriptionCardProps {
  subscription: GymSubscription | null;
  isLoading?: boolean;
}

export default function SubscriptionCard({ subscription, isLoading = false }: SubscriptionCardProps) {
  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6 animate-pulse">
        <div className="space-y-4">
          <div className="h-6 bg-gray-700 rounded w-1/3"></div>
          <div className="h-4 bg-gray-700 rounded w-1/2"></div>
          <div className="grid grid-cols-3 gap-4">
            <div className="h-16 bg-gray-700 rounded"></div>
            <div className="h-16 bg-gray-700 rounded"></div>
            <div className="h-16 bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-6">
        <div className="text-center py-8">
          <i className="ri-vip-crown-line text-gray-600 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-400 mb-2">No Active Subscription</h3>
          <p className="text-gray-500 mb-4">Choose a plan to start your fitness journey</p>
          <button className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors">
            View Plans
          </button>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'text-green-400 bg-green-400/10';
      case 'INACTIVE':
        return 'text-yellow-400 bg-yellow-400/10';
      case 'EXPIRED':
        return 'text-red-400 bg-red-400/10';
      case 'CANCELLED':
        return 'text-gray-400 bg-gray-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getDaysRemaining = () => {
    const endDate = new Date(subscription.currentPeriodEnd);
    const today = new Date();
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const daysRemaining = getDaysRemaining();

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-red-600/20 to-red-800/20 border-b border-gray-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <i className="ri-vip-crown-line text-red-400 text-2xl"></i>
            <div>
              <h2 className="text-xl font-bold text-white">{subscription.plan.name}</h2>
              <p className="text-sm text-gray-400">{subscription.gym.name}</p>
            </div>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(subscription.status)}`}>
            {subscription.status}
          </div>
        </div>

        <div className="flex items-baseline space-x-2">
          <span className="text-3xl font-bold text-white">
            ${subscription.plan.price}
          </span>
          <span className="text-gray-400">
            / {subscription.plan.durationDays} days
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Key Dates */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="text-center p-3 bg-gray-800/50 rounded-lg">
            <div className="text-xs text-gray-400 mb-1">Started</div>
            <div className="font-semibold text-white">{formatDate(subscription.startDate)}</div>
          </div>
          <div className="text-center p-3 bg-gray-800/50 rounded-lg">
            <div className="text-xs text-gray-400 mb-1">Current Period Ends</div>
            <div className="font-semibold text-white">{formatDate(subscription.currentPeriodEnd)}</div>
            <div className="text-xs text-red-400 mt-1">
              {daysRemaining > 0 ? `${daysRemaining} days left` : 'Expired'}
            </div>
          </div>
          <div className="text-center p-3 bg-gray-800/50 rounded-lg">
            <div className="text-xs text-gray-400 mb-1">Next Billing</div>
            <div className="font-semibold text-white">{formatDate(subscription.nextBillingAt)}</div>
          </div>
        </div>

        {/* Progress Bar */}
        {daysRemaining > 0 && (
          <div className="mb-6">
            <div className="flex justify-between text-sm text-gray-400 mb-2">
              <span>Subscription Progress</span>
              <span>{Math.round(((subscription.plan.durationDays - daysRemaining) / subscription.plan.durationDays) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ 
                  width: `${((subscription.plan.durationDays - daysRemaining) / subscription.plan.durationDays) * 100}%` 
                }}
                transition={{ duration: 1, delay: 0.5 }}
                className="bg-gradient-to-r from-red-600 to-red-500 h-2 rounded-full"
              ></motion.div>
            </div>
          </div>
        )}

        {/* Plan Features */}
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-gray-300 mb-3">Plan Includes:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {subscription.plan.features.map((feature, index) => (
              <div key={index} className="flex items-center space-x-2">
                <i className="ri-check-line text-green-400 text-sm"></i>
                <span className="text-sm text-gray-300">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <button className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm font-medium">
            <i className="ri-refresh-line mr-2"></i>
            Renew Plan
          </button>
          <button className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors text-sm font-medium">
            <i className="ri-file-list-line mr-2"></i>
            Plan Details
          </button>
          <button className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors text-sm font-medium">
            <i className="ri-history-line mr-2"></i>
            Payment History
          </button>
          <button className="px-4 py-2 text-red-400 hover:bg-red-600/10 rounded-lg transition-colors text-sm font-medium">
            <i className="ri-close-circle-line mr-2"></i>
            Cancel Subscription
          </button>
        </div>
      </div>
    </div>
  );
}
