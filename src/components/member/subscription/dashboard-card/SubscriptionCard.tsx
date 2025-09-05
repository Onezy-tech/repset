
'use client';

import { useCancelSubscription, useSubscription } from '@/hooks/useSubscription';
import type { SubscriptionStatus } from '@/types/subscription';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import CancelSubscriptionModal from '../../modals/CancelSubscriptionModal';
import PlanDetailsModal from '../../modals/PlanDetailsModal';
import GymAmenities from './GymAmenities';
import { SubscriptionError } from './SubscriptionError';
import { SubscriptionErrorBoundary } from './SubscriptionErrorBoundary';
import { SubscriptionSkeleton } from './SubscriptionSkeleton';

interface SubscriptionCardProps {
  gymId: string;
}

export default function SubscriptionCard({ gymId }: SubscriptionCardProps) {
  const {
    subscription,
    isLoading,
    error,
    refetch,
    subscriptionProgress,
    subscriptionActions
  } = useSubscription(gymId);

  const router = useRouter();
  const [showPlanDetails, setShowPlanDetails] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  
  // Cancel subscription functionality
  const { 
    cancelSubscription, 
    isLoading: isCancelling, 
    error: cancelError
  } = useCancelSubscription();

  // Navigation functions - Requirements 5.1-5.5
  const handleRenewPlan = () => {
    // Navigate to renewal/payment flow
    router.push(`/${gymId}/member/me/membership?action=renew`);
  };

  const handleViewPaymentHistory = () => {
    // Navigate to payment history section of membership page
    router.push(`/${gymId}/member/me/membership?section=billing`);
  };

  const handlePlanDetails = () => {
    // Show plan details modal
    setShowPlanDetails(true);
  };

  const handleCancelSubscription = () => {
    // Show cancel subscription modal
    setShowCancelModal(true);
  };

  const handleConfirmCancel = async (reason: string, feedback?: string) => {
    try {
      await cancelSubscription(gymId, reason, feedback);
      // Refresh subscription data after successful cancellation
      refetch();
      setShowCancelModal(false);
    } catch (error) {
      // Error is handled by the hook and displayed in the modal
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to cancel subscription:', error);
      }
    }
  };

  const handleReactivate = () => {
    // Navigate to reactivation flow
    router.push(`/${gymId}/member/me/membership?action=reactivate`);
  };

  const handleRestartMembership = () => {
    // Navigate to new membership signup
    router.push(`/${gymId}/member/me/membership?action=restart`);
  };

  // Loading state - Requirement 1.2
  if (isLoading) {
    return (
      <SubscriptionErrorBoundary>
        <SubscriptionSkeleton />
      </SubscriptionErrorBoundary>
    );
  }

  // Error state - Requirement 1.4
  if (error) {
    return (
      <SubscriptionErrorBoundary>
        <SubscriptionError 
          error={error} 
          onRetry={refetch}
          isRetrying={isLoading}
        />
      </SubscriptionErrorBoundary>
    );
  }

  // No subscription state - Requirement 1.3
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

  // Additional safety check for subscription data integrity
  if (!subscription.plan || !subscription.gym) {
    return (
      <SubscriptionErrorBoundary>
        <SubscriptionError 
          error="Invalid subscription data" 
          onRetry={refetch}
          isRetrying={isLoading}
        />
      </SubscriptionErrorBoundary>
    );
  }

  // Status-specific styling - Requirements 6.1-6.5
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

  const formatDate = (date: Date | null) => {
    if (!date) return 'N/A';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Get status-specific header styling - Requirement 4.3
  const getHeaderGradient = (status: SubscriptionStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'from-green-600/20 to-green-800/20';
      case 'INACTIVE':
        return 'from-yellow-600/20 to-yellow-800/20';
      case 'EXPIRED':
        return 'from-red-600/20 to-red-800/20';
      case 'CANCELLED':
        return 'from-gray-600/20 to-gray-800/20';
      default:
        return 'from-red-600/20 to-red-800/20';
    }
  };

  return (
    <SubscriptionErrorBoundary>
      <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 overflow-hidden">
        {/* Header with status-specific styling */}
        <div className={`bg-gradient-to-r ${getHeaderGradient(subscription.status)} border-b border-gray-800 p-6`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <i className="ri-vip-crown-line text-red-400 text-2xl"></i>
              <div>
                <h2 className="text-xl font-bold text-white">{subscription.plan.name}</h2>
                <p className="text-sm text-gray-400">{subscription.gym.name}</p>
              </div>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center space-x-1 ${getStatusColor(subscription.status)}`}>
              {subscription.status === 'ACTIVE' && <i className="ri-check-circle-fill text-xs"></i>}
              {subscription.status === 'INACTIVE' && <i className="ri-pause-circle-fill text-xs"></i>}
              {subscription.status === 'EXPIRED' && <i className="ri-close-circle-fill text-xs"></i>}
              {subscription.status === 'CANCELLED' && <i className="ri-stop-circle-fill text-xs"></i>}
              <span>{subscription.status}</span>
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

          {/* Near expiry warning - Requirement 4.3 */}
          {subscriptionProgress.isNearExpiry && !subscriptionProgress.isExpired && (
            <div className="mt-3 p-3 bg-yellow-600/20 border border-yellow-600/30 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <i className="ri-alarm-warning-line text-yellow-400 text-lg animate-pulse"></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-yellow-300">
                    Subscription Expiring Soon
                  </p>
                  <p className="text-xs text-yellow-400 mt-1">
                    Only {subscriptionProgress.daysRemaining} day{subscriptionProgress.daysRemaining !== 1 ? 's' : ''} remaining. 
                    Renew now to avoid service interruption.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Expired warning - Requirement 4.4 */}
          {subscriptionProgress.isExpired && (
            <div className="mt-3 p-3 bg-red-600/20 border border-red-600/30 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <i className="ri-error-warning-line text-red-400 text-lg"></i>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-300">
                    Subscription Expired
                  </p>
                  <p className="text-xs text-red-400 mt-1">
                    Your subscription expired on {formatDate(subscription.currentPeriodEnd)}. 
                    Renew now to continue accessing gym facilities.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Key Dates - Requirement 2.2 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="text-center p-3 bg-gray-800/50 rounded-lg">
              <div className="text-xs text-gray-400 mb-1">Started</div>
              <div className="font-semibold text-white">{formatDate(subscription.startDate)}</div>
            </div>
            <div className={`text-center p-3 rounded-lg border ${
              subscriptionProgress.isExpired 
                ? 'bg-red-900/20 border-red-600/30' 
                : subscriptionProgress.isNearExpiry 
                  ? 'bg-yellow-900/20 border-yellow-600/30' 
                  : 'bg-gray-800/50 border-gray-700/50'
            }`}>
              <div className="text-xs text-gray-400 mb-1">Current Period Ends</div>
              <div className="font-semibold text-white">{formatDate(subscription.currentPeriodEnd)}</div>
              <div className={`text-xs mt-1 font-medium flex items-center justify-center space-x-1 ${
                subscriptionProgress.isExpired 
                  ? 'text-red-400' 
                  : subscriptionProgress.isNearExpiry 
                    ? 'text-yellow-400' 
                    : 'text-green-400'
              }`}>
                {subscriptionProgress.isExpired && <i className="ri-close-circle-line"></i>}
                {subscriptionProgress.isNearExpiry && !subscriptionProgress.isExpired && <i className="ri-alarm-warning-line"></i>}
                {!subscriptionProgress.isExpired && !subscriptionProgress.isNearExpiry && <i className="ri-check-circle-line"></i>}
                <span>
                  {subscriptionProgress.isExpired 
                    ? 'Expired' 
                    : `${subscriptionProgress.daysRemaining} day${subscriptionProgress.daysRemaining !== 1 ? 's' : ''} left`
                  }
                </span>
              </div>
            </div>
            <div className="text-center p-3 bg-gray-800/50 rounded-lg">
              <div className="text-xs text-gray-400 mb-1">Next Billing</div>
              <div className="font-semibold text-white">{formatDate(subscription.nextBillingAt)}</div>
            </div>
          </div>

          {/* Progress Bar - Requirements 4.1, 4.2, 4.4 */}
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
                className={`h-full rounded-full relative ${
                  subscriptionProgress.isExpired
                    ? 'bg-gradient-to-r from-red-600 via-red-500 to-red-400'
                    : subscriptionProgress.isNearExpiry 
                      ? 'bg-gradient-to-r from-yellow-600 via-yellow-500 to-yellow-400' 
                      : 'bg-gradient-to-r from-green-600 via-green-500 to-green-400'
                }`}
              >
                {/* Progress bar shine effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"></div>
              </motion.div>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Started: {formatDate(subscription.startDate)}</span>
              <span className={`${
                subscriptionProgress.isExpired
                  ? 'text-red-400 font-medium'
                  : subscriptionProgress.isNearExpiry 
                    ? 'text-yellow-400 font-medium' 
                    : 'text-gray-400'
              }`}>
                {subscriptionProgress.isExpired 
                  ? 'Subscription ended'
                  : `${subscriptionProgress.daysRemaining} days remaining`
                }
              </span>
            </div>
          </div>

          {/* Plan Features - Requirement 2.3 */}
          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-300 mb-3">Plan Includes:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {subscription.plan.benefits?.map((benefit, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <i className="ri-check-line text-green-400 text-sm"></i>
                  <span className="text-sm text-gray-300">{benefit}</span>
                </div>
              )) || (
                <div className="text-sm text-gray-400">No benefits listed</div>
              )}
            </div>
          </div>

          {/* Gym Amenities - Requirements 3.1, 3.2, 3.3 */}
          <GymAmenities 
            amenities={subscription.gym.amenitiesJson} 
            isLoading={isLoading}
          />

          {/* Action Buttons - Requirements 5.1-5.5, 6.1-6.5 */}
          <div className="flex flex-wrap gap-3">
            {/* Renew Plan Button - Enhanced for near expiry and expired states */}
            {subscriptionActions.canRenew && (
              <button 
                onClick={handleRenewPlan}
                className={`px-4 py-2 text-white rounded-lg transition-all text-sm font-medium flex items-center ${
                  subscription.status === 'EXPIRED' || subscriptionProgress.isNearExpiry
                    ? 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-600/25 animate-pulse'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                <i className="ri-refresh-line mr-2"></i>
                {subscription.status === 'EXPIRED' 
                  ? 'Renew Now' 
                  : subscriptionProgress.isNearExpiry 
                    ? 'Renew Early' 
                    : 'Renew Plan'
                }
                {(subscription.status === 'EXPIRED' || subscriptionProgress.isNearExpiry) && (
                  <i className="ri-fire-line ml-1 text-xs"></i>
                )}
              </button>
            )}

            {/* Reactivate Button for INACTIVE status */}
            {subscriptionActions.canReactivate && (
              <button 
                onClick={handleReactivate}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors text-sm font-medium shadow-lg shadow-green-600/25"
              >
                <i className="ri-play-line mr-2"></i>
                Reactivate Subscription
              </button>
            )}

            {/* Plan Details Button */}
            <button 
              onClick={handlePlanDetails}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors text-sm font-medium"
            >
              <i className="ri-file-list-line mr-2"></i>
              Plan Details
            </button>

            {/* Payment History Button */}
            {subscriptionActions.showPaymentHistory && (
              <button 
                onClick={handleViewPaymentHistory}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors text-sm font-medium"
              >
                <i className="ri-history-line mr-2"></i>
                Payment History
              </button>
            )}

            {/* Cancel Subscription Button - Only show if not near expiry or expired */}
            {subscriptionActions.canCancel && !subscriptionProgress.isNearExpiry && !subscriptionProgress.isExpired && (
              <button 
                onClick={handleCancelSubscription}
                className="px-4 py-2 text-red-400 hover:bg-red-600/10 rounded-lg transition-colors text-sm font-medium"
              >
                <i className="ri-close-circle-line mr-2"></i>
                Cancel Subscription
              </button>
            )}

            {/* Restart Membership for CANCELLED status */}
            {subscription.status === 'CANCELLED' && (
              <button 
                onClick={handleRestartMembership}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium shadow-lg shadow-blue-600/25"
              >
                <i className="ri-restart-line mr-2"></i>
                Restart Membership
              </button>
            )}
          </div>

          {/* Status-specific messages - Requirements 6.2, 6.3, 6.4 */}
          {subscription.status === 'INACTIVE' && (
            <div className="mt-4 p-3 bg-yellow-600/10 border border-yellow-600/20 rounded-lg">
              <div className="flex items-start space-x-2">
                <i className="ri-pause-circle-line text-yellow-400 mt-0.5"></i>
                <div>
                  <p className="text-sm text-yellow-300 font-medium">Subscription Inactive</p>
                  <p className="text-xs text-yellow-400 mt-1">
                    Your subscription is currently inactive. Reactivate to continue enjoying gym benefits.
                  </p>
                </div>
              </div>
            </div>
          )}

          {subscription.status === 'CANCELLED' && (
            <div className="mt-4 p-3 bg-gray-600/10 border border-gray-600/20 rounded-lg">
              <div className="flex items-start space-x-2">
                <i className="ri-close-circle-line text-gray-400 mt-0.5"></i>
                <div>
                  <p className="text-sm text-gray-300 font-medium">Subscription Cancelled</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Your subscription was cancelled. You can restart your membership at any time.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {subscription && (
        <>
          <PlanDetailsModal
            isOpen={showPlanDetails}
            onClose={() => setShowPlanDetails(false)}
            subscription={subscription}
          />
          <CancelSubscriptionModal
            isOpen={showCancelModal}
            onClose={() => setShowCancelModal(false)}
            subscription={subscription}
            onConfirmCancel={handleConfirmCancel}
            isLoading={isCancelling}
            error={cancelError}
          />
        </>
      )}
    </SubscriptionErrorBoundary>
  );
}
