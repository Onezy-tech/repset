'use client';

import { useCancelSubscription } from '@/hooks/useSubscription';
import type { GymSubscriptionWithDetails, SubscriptionActions, SubscriptionProgress, SubscriptionStatus } from '@/types/subscription';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import CancelSubscriptionModal from '../modals/CancelSubscriptionModal';

interface CurrentPlanProps {
  subscription: GymSubscriptionWithDetails | null;
  isLoading: boolean;
  error: string | null;
  subscriptionProgress?: SubscriptionProgress;
  subscriptionActions?: SubscriptionActions;
  onRefetch: () => void;
  gymId: string;
}

export default function CurrentPlan({ 
  subscription, 
  isLoading, 
  error, 
  subscriptionProgress, 
  subscriptionActions,
  onRefetch,
  gymId 
}: CurrentPlanProps) {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const router = useRouter();
  
  // Cancel subscription functionality
  const { 
    cancelSubscription, 
    isLoading: isCancelling, 
    error: cancelError 
  } = useCancelSubscription();

  const formatDate = (date: Date | null) => {
    if (!date) return 'N/A';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: SubscriptionStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'INACTIVE':
        return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'EXPIRED':
        return 'text-red-400 bg-red-400/10 border-red-400/20';
      case 'CANCELLED':
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
      default:
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const handleUpgradePlan = () => {
    router.push(`/${gymId}/member/me/membership?action=upgrade`);
  };

  const handleConfirmCancel = async (reason: string, feedback?: string) => {
    try {
      await cancelSubscription(gymId, reason, feedback);
      onRefetch();
      setShowCancelModal(false);
    } catch (error) {
      // Error is handled by the useCancelSubscription hook
      // The error state will be displayed in the modal
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="animate-pulse">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gray-700 rounded-xl"></div>
              <div>
                <div className="h-6 bg-gray-700 rounded w-32 mb-2"></div>
                <div className="h-4 bg-gray-700 rounded w-24"></div>
              </div>
            </div>
            <div className="text-right">
              <div className="h-8 bg-gray-700 rounded w-16 mb-1"></div>
              <div className="h-4 bg-gray-700 rounded w-20"></div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="bg-gray-700/30 rounded-xl p-4">
                <div className="h-4 bg-gray-700 rounded w-24 mb-2"></div>
                <div className="h-5 bg-gray-700 rounded w-32 mb-1"></div>
                <div className="h-3 bg-gray-700 rounded w-28"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="text-center py-8">
          <i className="ri-error-warning-line text-red-400 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-red-400 mb-2">Failed to Load Plan</h3>
          <p className="text-gray-400 mb-4">{error}</p>
          <button 
            onClick={onRefetch}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // No subscription state
  if (!subscription) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="text-center py-8">
          <i className="ri-vip-crown-line text-gray-600 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-400 mb-2">No Active Subscription</h3>
          <p className="text-gray-500 mb-4">Choose a plan to start your fitness journey</p>
          <button 
            onClick={() => router.push(`/${gymId}/member/me/membership?action=choose-plan`)}
            className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            View Plans
          </button>
        </div>
      </div>
    );
  }

  // Additional safety check for subscription data integrity
  if (!subscription.plan || !subscription.gym) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="text-center py-8">
          <i className="ri-error-warning-line text-red-400 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-400 mb-2">Invalid Subscription Data</h3>
          <p className="text-gray-500 mb-4">There was an issue loading your subscription details</p>
          <button 
            onClick={onRefetch}
            className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-r from-red-600 to-red-700 rounded-xl flex items-center justify-center">
              <i className="ri-vip-crown-line text-white text-xl"></i>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{subscription.plan.name}</h2>
              <p className="text-gray-400">Your current membership</p>
            </div>
          </div>
          
          <div className="text-right">
            <p className="text-2xl font-bold text-white">${subscription.plan.price}</p>
            <p className="text-sm text-gray-400">per {subscription.plan.durationDays} days</p>
          </div>
        </div>

        {/* Near expiry warning */}
        {subscriptionProgress?.isNearExpiry && !subscriptionProgress.isExpired && (
          <div className="mb-6 p-4 bg-yellow-600/20 border border-yellow-600/30 rounded-lg">
            <div className="flex items-center space-x-3">
              <i className="ri-alarm-warning-line text-yellow-400 text-lg animate-pulse"></i>
              <div>
                <p className="text-sm font-medium text-yellow-300">Subscription Expiring Soon</p>
                <p className="text-xs text-yellow-400 mt-1">
                  Only {subscriptionProgress.daysRemaining} day{subscriptionProgress.daysRemaining !== 1 ? 's' : ''} remaining. 
                  Renew now to avoid service interruption.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Expired warning */}
        {subscriptionProgress?.isExpired && (
          <div className="mb-6 p-4 bg-red-600/20 border border-red-600/30 rounded-lg">
            <div className="flex items-center space-x-3">
              <i className="ri-error-warning-line text-red-400 text-lg"></i>
              <div>
                <p className="text-sm font-medium text-red-300">Subscription Expired</p>
                <p className="text-xs text-red-400 mt-1">
                  Your subscription expired on {formatDate(subscription.currentPeriodEnd)}. 
                  Renew now to continue accessing gym facilities.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-700/30 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <i className="ri-calendar-line text-red-500"></i>
              <h3 className="font-semibold text-white">Billing Cycle</h3>
            </div>
            <p className="text-gray-300">{subscription.plan.durationDays} day subscription</p>
            <p className="text-sm text-gray-400">Next billing: {formatDate(subscription.nextBillingAt)}</p>
          </div>
          
          <div className="bg-gray-700/30 rounded-xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <i className="ri-time-line text-green-500"></i>
              <h3 className="font-semibold text-white">Plan Status</h3>
            </div>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(subscription.status)}`}>
              <span>{subscription.status}</span>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              {subscription.status === 'ACTIVE' ? 'Auto-renewal enabled' : 'Subscription inactive'}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        {subscriptionProgress && (
          <div className="mb-6">
            <div className="flex justify-between text-sm text-gray-400 mb-2">
              <span>Subscription Progress</span>
              <span className={`font-medium ${
                subscriptionProgress.isExpired
                  ? 'text-red-400'
                  : subscriptionProgress.isNearExpiry 
                    ? 'text-yellow-400' 
                    : 'text-green-400'
              }`}>
                {subscriptionProgress.isExpired ? '100%' : `${Math.round(subscriptionProgress.progressPercentage)}%`}
              </span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ 
                  width: subscriptionProgress.isExpired ? '100%' : `${subscriptionProgress.progressPercentage}%`
                }}
                transition={{ 
                  duration: 1.2, 
                  delay: 0.3,
                  ease: "easeOut"
                }}
                className={`h-full rounded-full ${
                  subscriptionProgress.isExpired
                    ? 'bg-gradient-to-r from-red-600 via-red-500 to-red-400'
                    : subscriptionProgress.isNearExpiry 
                      ? 'bg-gradient-to-r from-yellow-600 via-yellow-500 to-yellow-400' 
                      : 'bg-gradient-to-r from-green-600 via-green-500 to-green-400'
                }`}
              />
            </div>
          </div>
        )}

        <div className="mb-6">
          <h3 className="font-semibold text-white mb-4">Plan Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {subscription.plan.benefits?.map((benefit, index) => (
              <div key={index} className="flex items-center gap-3">
                <i className="ri-check-line text-green-500"></i>
                <span className="text-gray-300">{benefit}</span>
              </div>
            )) || (
              <div className="text-gray-400">No benefits listed</div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {/* Upgrade Plan Button */}
          <button 
            onClick={handleUpgradePlan}
            className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-xl text-white font-medium transition-colors"
          >
            Upgrade Plan
          </button>
          
          {/* Change Billing Button */}
          
          {/* Cancel Button - Only show if subscription can be cancelled */}
          {subscriptionActions?.canCancel && (
            <button 
              onClick={() => setShowCancelModal(true)}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-gray-300 font-medium transition-colors"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Cancel Subscription Modal */}
      {subscription && (
        <CancelSubscriptionModal
          isOpen={showCancelModal}
          onClose={() => setShowCancelModal(false)}
          subscription={subscription}
          onConfirmCancel={handleConfirmCancel}
          isLoading={isCancelling}
          error={cancelError}
        />
      )}
    </>
  );
}