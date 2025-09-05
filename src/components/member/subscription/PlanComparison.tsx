'use client';

import { api } from '@/trpc/provider';
import type { GymSubscriptionWithDetails } from '@/types/subscription';

interface GymPlan {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  description?: string;
  benefits: string[];
  activeSubscriptions: number;
  totalRevenue: number;
  createdAt: string;
  isPopular: boolean;
}

interface PlanComparisonProps {
  currentSubscription: GymSubscriptionWithDetails | null;
  isLoading: boolean;
  gymId: string;
}

export default function PlanComparison({ currentSubscription, isLoading, gymId }: PlanComparisonProps) {
  
  // Fetch available plans from API
  const { 
    data: plansResponse, 
    isLoading: plansLoading, 
    error: plansError 
  } = api.gym.plans.getAll.useQuery(
    gymId,
    { 
      enabled: !!gymId,
      staleTime: 10 * 60 * 1000, // 10 minutes
    }
  );

  const plans = plansResponse?.plans || [];
  
  const handleSelectPlan = (planId: string) => {
    // Navigate to plan selection/payment flow
    window.location.href = `/payment/subscribe?gymId=${gymId}&planId=${planId}`;
  };

  const isCurrentPlan = (planId: string) => {
    return currentSubscription?.plan.id === planId;
  };

  // Loading state
  if (isLoading || plansLoading) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="animate-pulse">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <div className="h-6 bg-gray-700 rounded w-32 mb-2"></div>
              <div className="h-4 bg-gray-700 rounded w-64"></div>
            </div>
            <div className="h-10 bg-gray-700 rounded w-48"></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-gray-700/30 rounded-xl p-6">
                <div className="h-6 bg-gray-700 rounded w-24 mb-4"></div>
                <div className="h-8 bg-gray-700 rounded w-20 mb-6"></div>
                <div className="space-y-3 mb-6">
                  {[...Array(5)].map((_, j) => (
                    <div key={j} className="h-4 bg-gray-700 rounded w-full"></div>
                  ))}
                </div>
                <div className="h-10 bg-gray-700 rounded w-full"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (plansError) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
        <div className="text-center py-8">
          <i className="ri-error-warning-line text-red-400 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-red-400 mb-2">Failed to Load Plans</h3>
          <p className="text-gray-400">Unable to fetch available subscription plans</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800/50 backdrop-blur-xl rounded-2xl p-6 border border-gray-700/50">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Compare Plans</h2>
          <p className="text-gray-400">Choose the perfect plan for your fitness journey</p>
        </div>
      </div>

      {plans.length === 0 ? (
        <div className="text-center py-8">
          <i className="ri-file-list-line text-gray-600 text-4xl mb-4"></i>
          <h3 className="text-lg font-semibold text-gray-400 mb-2">No Plans Available</h3>
          <p className="text-gray-500">No subscription plans are currently available for this gym</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((plan: GymPlan, index: number) => {
            const isCurrent = isCurrentPlan(plan.id);
            
            // Format price display based on plan duration
            let priceLabel = `${plan.durationDays} days`;
            if (plan.durationDays <= 31) {
              priceLabel = 'month';
            } else if (plan.durationDays >= 365) {
              priceLabel = 'year';
            }

            return (
              <div 
                key={plan.id} 
                className={`relative bg-gray-700/30 rounded-xl p-6 border transition-all duration-300 hover:scale-105 ${
                  isCurrent 
                    ? 'border-red-500 bg-red-600/10' 
                    : plan.isPopular 
                      ? 'border-yellow-500 bg-yellow-600/10' 
                      : 'border-gray-600 hover:border-gray-500'
                }`}
              >
                {plan.isPopular && !isCurrent && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-yellow-500 text-black px-3 py-1 rounded-full text-xs font-bold">
                      Most Popular
                    </span>
                  </div>
                )}
                
                {isCurrent && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                      Current Plan
                    </span>
                  </div>
                )}

                <div className="text-center mb-6">
                  <h3 className="text-xl font-bold text-white mb-2">{plan.name}</h3>
                  <div className="mb-4">
                    <span className="text-3xl font-bold text-white">
                      ${plan.price}
                    </span>
                    <span className="text-gray-400 ml-1">
                      /{priceLabel}
                    </span>
                  </div>
                  
                  {plan.description && (
                    <p className="text-sm text-gray-400 mb-2">
                      {plan.description}
                    </p>
                  )}
                  
                  <p className="text-xs text-gray-500">
                    Duration: {plan.durationDays} days
                  </p>
                </div>

                <div className="space-y-3 mb-6">
                  {plan.benefits.map((benefit: string, featureIndex: number) => (
                    <div key={featureIndex} className="flex items-center gap-3">
                      <i className="ri-check-line text-green-500 flex-shrink-0"></i>
                      <span className="text-gray-300 text-sm">{benefit}</span>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={() => !isCurrent && handleSelectPlan(plan.id)}
                  className={`w-full py-3 rounded-lg font-medium transition-colors ${
                    isCurrent
                      ? 'bg-gray-600 text-gray-300 cursor-not-allowed'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                  disabled={isCurrent}
                >
                  {isCurrent ? 'Current Plan' : 'Select Plan'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 p-4 bg-gray-700/30 rounded-xl">
        <div className="flex items-center gap-3 mb-2">
          <i className="ri-information-line text-blue-500"></i>
          <p className="font-medium text-white">Plan Changes</p>
        </div>
        <p className="text-sm text-gray-400">
          You can upgrade or downgrade your plan at any time. Changes will be prorated and reflected in your next billing cycle.
        </p>
      </div>
    </div>
  );
}