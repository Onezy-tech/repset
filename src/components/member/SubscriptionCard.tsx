"use client";

import React from "react";
import { motion } from "framer-motion";
import { Crown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  SubscriptionCardProps,
  SubscriptionProgress,
} from "@/types/member/subscription";
import { useMemberSubscription } from "@/hooks/useMemberSubscription";

/**
 * Calculate subscription progress and days remaining
 */
const calculateSubscriptionProgress = (
  startDate: string,
  currentPeriodEnd: string
): SubscriptionProgress => {
  const start = new Date(startDate);
  const end = new Date(currentPeriodEnd);
  const now = new Date();

  const totalDays = Math.ceil(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  const daysRemaining = Math.ceil(
    (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );
  const progressPercentage = Math.max(
    0,
    Math.min(100, ((totalDays - daysRemaining) / totalDays) * 100)
  );

  return {
    daysRemaining: Math.max(0, daysRemaining),
    totalDays,
    progressPercentage,
    isExpiringSoon: daysRemaining <= 7 && daysRemaining > 0,
  };
};

/**
 * Format currency display
 */
const formatCurrency = (amount: number, currency: string) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
  }).format(amount);
};

/**
 * Format date display
 */
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/**
 * No subscription empty state component
 */
const NoSubscriptionCard = () => (
  <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-8">
    <div className="flex flex-col items-center justify-center text-center">
      <Crown className="h-16 w-16 text-gray-400 mb-6" />
      <h3 className="text-xl font-semibold text-white mb-2">
        No Active Subscription
      </h3>
      <p className="text-gray-400 mb-8 max-w-md">
        You don't have an active gym membership. Choose a plan to start your
        fitness journey!
      </p>
      <Button className="bg-red-600 hover:bg-red-700 text-white px-8 py-3">
        <Crown className="h-4 w-4 mr-2" />
        View Plans
      </Button>
    </div>
  </div>
);

/**
 * SubscriptionCard component with glassmorphism styling
 */
export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  subscription: propSubscription,
  isLoading: propIsLoading = false,
  className,
  gymId,
}) => {
  // Use hook if gymId is provided, otherwise use props
  const hookData = gymId
    // eslint-disable-next-line react-hooks/rules-of-hooks
    ? useMemberSubscription(gymId)
    : { subscription: undefined, isLoading: false };

  const subscription = propSubscription ?? hookData.subscription;
  const isLoading = propIsLoading || hookData.isLoading;

  // Show loading state
  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 animate-pulse">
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

  // Show no subscription state
  if (!subscription) {
    return <NoSubscriptionCard />;
  }

  const progress = calculateSubscriptionProgress(
    subscription.startDate,
    subscription.currentPeriodEnd
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn("w-full", className)}
    >
      {/* Glassmorphism Card */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden">
        {/* Gradient Header Section */}
        <div className="bg-gradient-to-r from-red-600/20 to-red-800/20 p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="h-6 w-6 text-red-400" />
              <div>
                <h3 className="text-xl font-bold text-white">
                  {subscription.plan.name}
                </h3>
                <p className="text-gray-300 text-sm">{subscription.gym.name}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-white">
                {formatCurrency(subscription.plan.price, subscription.plan.currency)}
              </p>
              <p className="text-red-400 text-sm font-medium">Active</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* 3-Column Date Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700">
              <p className="text-gray-400 text-sm mb-1">Started</p>
              <p className="text-white font-semibold">
                {formatDate(subscription.startDate)}
              </p>
            </div>
            <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700">
              <p className="text-gray-400 text-sm mb-1">Current Period Ends</p>
              <p className="text-white font-semibold">
                {formatDate(subscription.currentPeriodEnd)}
              </p>
            </div>
            <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700">
              <p className="text-gray-400 text-sm mb-1">Next Billing</p>
              <p className="text-white font-semibold">
                {formatDate(subscription.nextBillingAt)}
              </p>
            </div>
          </div>

          {/* Animated Progress Bar */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-gray-300 font-medium">Subscription Progress</p>
              <p className="text-gray-400 text-sm">
                {progress.daysRemaining} days remaining
              </p>
            </div>
            <div className="relative h-2 bg-gray-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress.progressPercentage}%` }}
                transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-red-500 to-red-600 rounded-full"
              />
            </div>
            <p className="text-gray-400 text-xs text-center">
              {Math.round(progress.progressPercentage)}% complete
            </p>
          </div>

          {/* 2-Column Feature Grid */}
          {subscription.plan.features && subscription.plan.features.length > 0 && (
            <div className="space-y-3">
              <p className="text-gray-300 font-medium">Plan Features</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {subscription.plan.features.map((feature, index) => (
                  <motion.div
                    key={feature}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                    className="flex items-center gap-3 p-3 bg-gray-800/20 rounded-lg border border-gray-700"
                  >
                    <Check className="h-4 w-4 text-green-400 flex-shrink-0" />
                    <span className="text-gray-300 text-sm">{feature}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button className="w-full bg-red-600 hover:bg-red-700 text-white">
                Renew
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button variant="outline" className="w-full border-gray-600 text-gray-300 hover:bg-gray-800">
                Details
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button variant="outline" className="w-full border-gray-600 text-gray-300 hover:bg-gray-800">
                History
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button variant="ghost" className="w-full text-gray-400 hover:bg-gray-800 hover:text-white">
                Cancel
              </Button>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default SubscriptionCard;
