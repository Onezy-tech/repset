'use client';

import { useMyPermissions } from '@/hooks/usePermissions';
import { motion } from 'framer-motion';

export default function SubscriptionStatusBanner() {
  const { hasActiveSubscription, subscription, planName, planTier, isLoading } = useMyPermissions();

  if (isLoading) {
    return (
      <div className="h-16 bg-gray-800/50 rounded-xl animate-pulse"></div>
    );
  }

  if (!subscription) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-red-600/10 to-orange-600/10 border border-red-500/20 rounded-xl p-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-alert-line text-red-400 text-xl"></i>
            </div>
            <div>
              <h3 className="text-white font-semibold">No Active Subscription</h3>
              <p className="text-gray-300 text-sm">
                Subscribe to a plan to access gym management features
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
              View Plans
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  if (!hasActiveSubscription) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-yellow-600/10 to-orange-600/10 border border-yellow-500/20 rounded-xl p-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-time-line text-yellow-400 text-xl"></i>
            </div>
            <div>
              <h3 className="text-white font-semibold">Subscription {subscription.status}</h3>
              <p className="text-gray-300 text-sm">
                Your {planName} plan is currently {subscription.status.toLowerCase()}. Some features may be limited.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors">
              Manage Subscription
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  // Active subscription - show success banner
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-r from-green-600/10 to-emerald-600/10 border border-green-500/20 rounded-xl p-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
            <i className="ri-check-line text-green-400 text-xl"></i>
          </div>
          <div>
            <h3 className="text-white font-semibold">
              {planName} Plan Active
            </h3>
            <p className="text-gray-300 text-sm">
              Your subscription is active and all {planName} features are available.
              {/* {subscription.currentPeriodEnd && (
                <span className="ml-1">
                  Renews on {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                </span>
              )} */}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${planTier === "1" ? 'bg-green-500/10 text-green-400' :
            planTier === "2" ? 'bg-blue-500/10 text-blue-400' :
              planTier === "3" ? 'bg-purple-500/10 text-purple-400' :
                'bg-gray-500/10 text-gray-400'
            }`}>
            Tier {planTier}
          </span>
          <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors">
            Manage Plan
          </button>
        </div>
      </div>
    </motion.div>
  );
}