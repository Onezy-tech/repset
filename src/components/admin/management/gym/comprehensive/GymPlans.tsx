"use client";

import CreatePlanModal from "@/components/admin/dashboard/modals/CreatePlanModal";
import PlansErrorBoundaryWrapper from "@/components/ui/error-boundaries/PlansErrorBoundary";
import PlansEmptyState from "@/components/ui/error-states/PlansEmptyState";
import PlansErrorDisplay from "@/components/ui/error-states/PlansErrorDisplay";
import PlanCardSkeleton from "@/components/ui/skeletons/PlanCardSkeleton";
import StatCardSkeleton from "@/components/ui/skeletons/StatCardSkeleton";
import { useErrorRecovery } from "@/hooks/useErrorRecovery";
import { useGymPlans } from "@/hooks/useGymPlans";
import { motion } from "framer-motion";
import { useState } from "react";

interface GymPlansProps {
  gymId: string;
}

export default function GymPlans({ gymId }: GymPlansProps) {
  const [sortBy, setSortBy] = useState("popular");
  const [createPlan, setCreatePlan] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedPlanId, setSelectedPlanId] = useState<string | undefined>(undefined);

  // Error recovery hook for additional error handling
  const {
    error: recoveryError,
    handleError,
    retry,
    clearError,
    executeWithRecovery
  } = useErrorRecovery({
    maxRetries: 3,
    onError: (error: any, context?: string) => {
      console.error(`GymPlans Error (${context}):`, error);
    },
    onRetrySuccess: () => {
      console.log("GymPlans operation completed successfully after retry");
    }
  });

  const {
    data: sortedPlans,
    isLoading,
    error,
    refetch,
  } = useGymPlans(gymId, sortBy);

  const formatPrice = (price: number) => {
    return `₹${price.toLocaleString()}`;
  };

  const formatDuration = (days: number) => {
    if (days === 1) return "1 Day";
    if (days === 7) return "1 Week";
    if (days === 30) return "1 Month";
    if (days === 90) return "3 Months";
    if (days === 365) return "1 Year";
    return `${days} Days`;
  };

  const formatRevenue = (revenue: number) => {
    return `₹${(revenue / 100000).toFixed(1)}L`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const totalActiveSubscriptions =
    sortedPlans?.reduce((sum, plan) => sum + plan.activeSubscriptions, 0) || 0;
  const totalRevenue =
    sortedPlans?.reduce((sum, plan) => sum + plan.totalRevenue, 0) || 0;

  // Enhanced error handling with retry mechanism
  const handleRetryWithRecovery = async () => {
    try {
      await executeWithRecovery(async () => {
        await refetch();
      }, "GymPlans Refetch");
    } catch (error) {
      console.error("Failed to retry GymPlans:", error);
    }
  };

  // Error handling
  if (error) {
    return (
      <PlansErrorBoundaryWrapper
        componentName="GymPlans"
        level="section"
        onRetry={handleRetryWithRecovery}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
        >
          <PlansErrorDisplay
            title="Failed to Load Gym Plans"
            error={error}
            onRetry={handleRetryWithRecovery}
            context="Gym Plans"
            showReload={true}
            showContactSupport={true}
          />
        </motion.div>
      </PlansErrorBoundaryWrapper>
    );
  }

  return (
    <PlansErrorBoundaryWrapper
      componentName="GymPlans"
      level="section"
      onRetry={handleRetryWithRecovery}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6"
      >
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-vip-crown-line text-yellow-400"></i>
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Membership Plans</h3>
              <p className="text-gray-400 text-sm">
                {isLoading
                  ? "Loading..."
                  : `${sortedPlans?.length || 0
                  } plans • ${totalActiveSubscriptions} active subscriptions`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 pr-8 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm"
            >
              <option value="popular">Most Popular</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="duration">Duration</option>
              <option value="revenue">Revenue</option>
            </select>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 text-sm whitespace-nowrap"
              onClick={() => {
                setSelectedPlanId(undefined);
                setModalMode('create');
                setCreatePlan(true);
              }}
            >
              <i className="ri-add-line mr-2"></i>
              Create Plan
            </motion.button>
          </div>
        </div>

        {/* Revenue Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {isLoading ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : (
            <>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-money-dollar-circle-line text-green-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">
                      {formatRevenue(totalRevenue)}
                    </div>
                    <div className="text-gray-400 text-xs">Total Revenue</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-user-heart-line text-blue-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">
                      {totalActiveSubscriptions}
                    </div>
                    <div className="text-gray-400 text-xs">Active Subs</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-bar-chart-line text-purple-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">
                      ₹
                      {totalActiveSubscriptions > 0
                        ? Math.round(totalRevenue / totalActiveSubscriptions)
                        : 0}
                    </div>
                    <div className="text-gray-400 text-xs">Avg Revenue</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800/30 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                    <i className="ri-trophy-line text-orange-400 text-sm"></i>
                  </div>
                  <div>
                    <div className="text-white font-bold">
                      {sortedPlans && sortedPlans.length > 0
                        ? sortedPlans[0].name.split(" ")[0]
                        : "N/A"}
                    </div>
                    <div className="text-gray-400 text-xs">Top Plan</div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {isLoading ? (
            // Show skeleton loaders while loading
            Array.from({ length: 6 }).map((_, index) => (
              <PlanCardSkeleton key={index} />
            ))
          ) : sortedPlans && sortedPlans.length > 0 ? (
            sortedPlans.map((plan, index) => (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`relative bg-gray-800/30 rounded-2xl p-6 border transition-all duration-200 group hover:bg-gray-800/50 ${plan.isPopular
                  ? "border-yellow-500/50 ring-2 ring-yellow-500/20"
                  : "border-gray-700/50 hover:border-gray-600/50"
                  }`}
              >
                {/* Popular Badge */}
                {plan.isPopular && (
                  <div className="absolute -top-3 left-6">
                    <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                      Most Popular
                    </div>
                  </div>
                )}

                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="text-white font-bold text-lg mb-1">
                      {plan.name}
                    </h4>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-green-400">
                        {formatPrice(plan.price)}
                      </span>
                      <span className="text-gray-400 text-sm">
                        / {formatDuration(plan.durationDays)}
                      </span>
                    </div>
                  </div>
                  <button className="opacity-0 group-hover:opacity-100 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-all duration-200">
                    <i className="ri-more-line"></i>
                  </button>
                </div>

                {/* Description */}
                <p className="text-gray-300 text-sm mb-4 leading-relaxed break-words">
                  {plan.description}
                </p>

                {/* Benefits */}
                <div className="mb-4">
                  <div className="text-white font-medium text-sm mb-2">
                    Benefits Included:
                  </div>
                  <div className="space-y-2">
                    {plan.benefits
                      .slice(0, 3)
                      .map((benefit: string, benefitIndex: number) => (
                        <div
                          key={benefitIndex}
                          className="flex items-center gap-2 text-sm"
                        >
                          <i className="ri-check-line text-green-400"></i>
                          <span className="text-gray-300">{benefit}</span>
                        </div>
                      ))}
                    {plan.benefits.length > 3 && (
                      <div className="text-gray-500 text-xs">
                        +{plan.benefits.length - 3} more benefits
                      </div>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-gray-700/30 rounded-lg p-3">
                    <div className="text-white font-bold text-lg">
                      {plan.activeSubscriptions}
                    </div>
                    <div className="text-gray-400 text-xs">Active Members</div>
                  </div>
                  <div className="bg-gray-700/30 rounded-lg p-3">
                    <div className="text-green-400 font-bold text-lg">
                      {formatRevenue(plan.totalRevenue)}
                    </div>
                    <div className="text-gray-400 text-xs">Total Revenue</div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-700/50">
                  <div className="text-gray-400 text-xs">
                    Created {formatDate(plan.createdAt)}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        setModalMode('edit');
                        setCreatePlan(true);
                      }}
                      className="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 text-xs"
                    >
                      <i className="ri-edit-line mr-1"></i>
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        setModalMode('view');
                        setCreatePlan(true);
                      }}
                      className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-all duration-200 text-xs"
                    >
                      <i className="ri-eye-line mr-1"></i>
                      View
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            // Empty state when no plans are found
            <div className="col-span-full">
              <PlansEmptyState
                onCreatePlan={() => {
                  setSelectedPlanId(undefined);
                  setModalMode('create');
                  setCreatePlan(true);
                }}
              />
            </div>
          )}
        </div>
      </motion.div>
      <CreatePlanModal
        isOpen={createPlan}
        onClose={() => {
          setCreatePlan(false);
          setSelectedPlanId(undefined);
          setModalMode('create');
        }}
        mode={modalMode}
        planId={selectedPlanId}
        onPlanCreated={() => {
          refetch();
          setCreatePlan(false);
          setSelectedPlanId(undefined);
          setModalMode('create');
        }}
        onPlanUpdated={() => {
          refetch();
          setCreatePlan(false);
          setSelectedPlanId(undefined);
          setModalMode('create');
        }}
      />
    </PlansErrorBoundaryWrapper>
  );
}
