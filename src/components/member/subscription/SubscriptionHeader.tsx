'use client';

import type { GymSubscriptionWithDetails, SubscriptionProgress, SubscriptionStatus } from '@/types/subscription';
import { useState } from 'react';

interface SubscriptionHeaderProps {
  subscription: GymSubscriptionWithDetails | null;
  isLoading: boolean;
  error: string | null;
  subscriptionProgress?: SubscriptionProgress;
}

export default function SubscriptionHeader({
  subscription,
  isLoading,
  error,
  subscriptionProgress
}: SubscriptionHeaderProps) {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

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
        return 'bg-green-500';
      case 'INACTIVE':
        return 'bg-yellow-500';
      case 'PAUSED':
        return 'bg-orange-500';
      case 'EXPIRED':
        return 'bg-red-500';
      case 'CANCELLED':
        return 'bg-gray-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusTextColor = (status: SubscriptionStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'text-green-500';
      case 'INACTIVE':
        return 'text-yellow-500';
      case 'PAUSED':
        return 'text-orange-500';
      case 'EXPIRED':
        return 'text-red-500';
      case 'CANCELLED':
        return 'text-gray-500';
      default:
        return 'text-gray-500';
    }
  };

  if (isLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-8 border border-gray-700/50">
        <div className="animate-pulse">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <div className="h-8 bg-gray-700 rounded w-64 mb-2"></div>
              <div className="h-4 bg-gray-700 rounded w-80"></div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="h-4 bg-gray-700 rounded w-20 mb-1"></div>
                <div className="h-6 bg-gray-700 rounded w-24"></div>
              </div>
              <div className="h-12 bg-gray-700 rounded w-32"></div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-gray-700/30 rounded-xl p-4">
                <div className="h-4 bg-gray-700 rounded w-16 mb-2"></div>
                <div className="h-5 bg-gray-700 rounded w-20"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-8 border border-gray-700/50">
        <div className="text-center py-8">
          <i className="ri-error-warning-line text-red-400 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-red-400 mb-2">Failed to Load Subscription</h3>
          <p className="text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-8 border border-gray-700/50">
        {/* Paused Membership Banner */}
        {subscription && subscription.status === 'PAUSED' && (
          <div className="mb-6 bg-gradient-to-r from-orange-500/10 to-yellow-500/10 border border-orange-500/30 rounded-xl p-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500 to-yellow-500 flex items-center justify-center flex-shrink-0">
                <i className="ri-pause-circle-line text-white text-2xl"></i>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-orange-400 mb-1">Membership Paused</h3>
                <p className="text-gray-300 text-sm mb-2">
                  Your membership is currently paused. You won't have access to gym facilities during this period.
                </p>
                {subscription.pauseReason && (
                  <p className="text-gray-400 text-sm">
                    <span className="font-medium">Reason:</span> {subscription.pauseReason}
                  </p>
                )}
                {subscription.pauseEndDate && (
                  <p className="text-gray-400 text-sm mt-1">
                    <span className="font-medium">Scheduled to resume:</span> {formatDate(subscription.pauseEndDate)}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-2 text-orange-400">
                  <i className="ri-information-line"></i>
                  <span className="text-xs">Contact gym staff to resume your membership</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Membership & Billing</h1>
            <p className="text-gray-400">Manage your membership plan and billing information</p>
            {subscription && subscriptionProgress?.isNearExpiry && (
              <div className="mt-2 flex items-center gap-2 text-yellow-400">
                <i className="ri-alarm-warning-line animate-pulse"></i>
                <span className="text-sm font-medium">
                  Expires in {subscriptionProgress.daysRemaining} day{subscriptionProgress.daysRemaining !== 1 ? 's' : ''}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            {subscription && (
              <div className="text-right">
                <p className="text-sm text-gray-400">Current Plan</p>
                <p className="text-xl font-bold text-red-500">{subscription.plan.name}</p>
              </div>
            )}

          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-8">
          <div className="bg-gray-700/30 rounded-xl p-4">
            <p className="text-sm text-gray-400">Next Billing</p>
            <p className="text-lg font-semibold text-white">
              {subscription && subscription.currentPeriodEnd ? formatDate(new Date(subscription.currentPeriodEnd.getTime() + 24 * 60 * 60 * 1000)) : 'N/A'}
            </p>
          </div>
          <div className="bg-gray-700/30 rounded-xl p-4">
            <p className="text-sm text-gray-400">Monthly Cost</p>
            <p className="text-lg font-semibold text-white">
              {subscription ? `$${subscription.plan.price}` : 'N/A'}
            </p>
          </div>
          <div className="bg-gray-700/30 rounded-xl p-4">
            <p className="text-sm text-gray-400">Member Since</p>
            <p className="text-lg font-semibold text-white">
              {subscription ? formatDate(subscription.startDate) : 'N/A'}
            </p>
          </div>
          <div className="bg-gray-700/30 rounded-xl p-4">
            <p className="text-sm text-gray-400">Status</p>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${subscription ? getStatusColor(subscription.status) : 'bg-gray-500'}`}></div>
              <p className={`text-lg font-semibold ${subscription ? getStatusTextColor(subscription.status) : 'text-gray-500'}`}>
                {subscription ? subscription.status : 'No Plan'}
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* 
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Upgrade Plan</h3>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <i className="ri-close-line text-xl"></i>
              </button>
            </div>
            <p className="text-gray-400 mb-6">Choose your new plan to unlock more features</p>

            <div className="space-y-3">
              <div className="p-4 border border-gray-600 rounded-xl hover:border-red-500 cursor-pointer transition-colors">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-white">Elite</p>
                    <p className="text-sm text-gray-400">$79.99/month</p>
                  </div>
                  <i className="ri-vip-crown-2-line text-yellow-500"></i>
                </div>
              </div>

              <div className="p-4 border border-gray-600 rounded-xl hover:border-red-500 cursor-pointer transition-colors">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-white">Professional</p>
                    <p className="text-sm text-gray-400">$99.99/month</p>
                  </div>
                  <i className="ri-vip-diamond-line text-purple-500"></i>
                </div>
              </div>
            </div>

            <button className="w-full mt-6 py-3 bg-red-600 hover:bg-red-700 rounded-xl text-white font-medium transition-colors">
              Continue Upgrade
            </button>
          </div>
        </div>
      )} */}
    </>
  );
}
