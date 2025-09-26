'use client';

import { useStaffRealtimeSalary } from '@/hooks/useRealtimeSalary';
import { api } from '@/trpc';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { SalaryErrorWrapper } from './SalaryErrorWrapper';

interface BenefitItem {
  name: string;
  value: string;
  status: string;
  coverage: string;
}

interface BenefitCategory {
  category: string;
  items: BenefitItem[];
  icon: string;
  color: string;
}

export default function BenefitsOverview() {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  // Real-time salary updates
  const realtimeSalary = useStaffRealtimeSalary(gymId);

  // Fetch benefits data
  const {
    data: benefitsResponse,
    isLoading,
    error,
    isRefetching
  } = api.gym.staffSalary.getBenefits.useQuery(
    { gymId },
    {
      enabled: !!gymId && !!user,
      retry: (failureCount: number, error: any) => {
        return failureCount < 2 && error.data?.code !== 'FORBIDDEN';
      },
      refetchInterval: realtimeSalary.isConnected ? false : 30000, // Only poll if WebSocket is not connected
      staleTime: 10000, // Consider data stale after 10 seconds
      onError: (error: any) => {
        toast.error('Failed to load benefits', {
          description: error.message
        });
      }
    }
  );

  // Show real-time connection status
  useEffect(() => {
    if (realtimeSalary.connectionError) {
      toast.error('Real-time connection failed', {
        description: 'Falling back to periodic updates'
      });
    }
  }, [realtimeSalary.connectionError]);

  const benefitsData = benefitsResponse?.data;

  // Transform benefits data into display format
  const benefits: BenefitCategory[] = benefitsData ? [
    {
      category: 'Time Off',
      items: [
        {
          name: 'Annual Leave',
          value: `${benefitsData.employmentBenefits.annualLeave} days`,
          status: 'Available',
          coverage: 'Full entitlement'
        },
        {
          name: 'Sick Leave',
          value: `${benefitsData.employmentBenefits.sickLeave} days`,
          status: 'Available',
          coverage: 'Full entitlement'
        },
        ...(benefitsData.employmentBenefits.personalLeave ? [{
          name: 'Personal Leave',
          value: `${benefitsData.employmentBenefits.personalLeave} days`,
          status: 'Available',
          coverage: 'Full entitlement'
        }] : [])
      ],
      icon: 'ri-calendar-check-line',
      color: 'purple'
    },
    ...(benefitsData.employmentBenefits.paidHolidays.length > 0 ? [{
      category: 'Paid Holidays',
      items: benefitsData.employmentBenefits.paidHolidays.map((holiday: string) => ({
        name: holiday,
        value: 'Paid Day Off',
        status: 'Active',
        coverage: 'Company holiday'
      })),
      icon: 'ri-calendar-event-line',
      color: 'green'
    }] : []),
    ...(benefitsData.benefitTags.length > 0 ? [{
      category: 'Additional Benefits',
      items: benefitsData.benefitTags.map((tag: string) => ({
        name: tag,
        value: 'Included',
        status: 'Active',
        coverage: 'Employment benefit'
      })),
      icon: 'ri-gift-line',
      color: 'orange'
    }] : []),
    ...(benefitsData.deductionPolicies.length > 0 ? [{
      category: 'Deductions',
      items: benefitsData.deductionPolicies.map((policy: any) => ({
        name: policy.name,
        value: policy.type === 'PERCENTAGE' ? `${policy.amount}%` : `$${policy.amount}`,
        status: 'Active',
        coverage: policy.calculationBasis || policy.description || 'Applied to payroll'
      })),
      icon: 'ri-subtract-line',
      color: 'blue'
    }] : [])
  ].filter(category => category.items.length > 0) : [];

  const getColorClasses = (color: string) => {
    const colors = {
      green: 'bg-green-500/20 text-green-400',
      blue: 'bg-blue-500/20 text-blue-400',
      purple: 'bg-purple-500/20 text-purple-400',
      orange: 'bg-orange-500/20 text-orange-400'
    };
    return colors[color as keyof typeof colors];
  };

  // Loading state
  if (isLoading || isRefetching) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-3">
              <div className="w-6 h-6 flex items-center justify-center">
                <i className="ri-shield-star-line text-red-500"></i>
              </div>
              Benefits Overview
            </h2>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2].map((index) => (
              <div key={index} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gray-700 rounded-lg animate-pulse"></div>
                  <div className="h-4 bg-gray-700 rounded animate-pulse w-32"></div>
                </div>
                <div className="space-y-3">
                  {[1, 2, 3].map((itemIndex) => (
                    <div key={itemIndex} className="bg-gray-900/30 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-3 bg-gray-700 rounded animate-pulse w-24"></div>
                        <div className="h-5 bg-gray-700 rounded-full animate-pulse w-16"></div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="h-3 bg-gray-700 rounded animate-pulse w-20"></div>
                        <div className="h-3 bg-gray-700 rounded animate-pulse w-28"></div>
                      </div>
                    </div>
                  ))}
                </div>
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
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-3">
              <div className="w-6 h-6 flex items-center justify-center">
                <i className="ri-shield-star-line text-red-500"></i>
              </div>
              Benefits Overview
            </h2>
          </div>
        </div>

        <div className="p-6">
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-red-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
              <i className="ri-error-warning-line text-red-500 text-2xl"></i>
            </div>
            <h3 className="text-white font-medium mb-2">Failed to Load Benefits</h3>
            <p className="text-gray-400 text-sm mb-4">
              {error.message || 'Unable to retrieve benefits information'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (!benefitsData || benefits.length === 0) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-3">
              <div className="w-6 h-6 flex items-center justify-center">
                <i className="ri-shield-star-line text-red-500"></i>
              </div>
              Benefits Overview
            </h2>
          </div>
        </div>

        <div className="p-6">
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-700/50 rounded-lg flex items-center justify-center mx-auto mb-4">
              <i className="ri-gift-line text-gray-500 text-2xl"></i>
            </div>
            <h3 className="text-white font-medium mb-2">No Benefits Configured</h3>
            <p className="text-gray-400 text-sm">
              No employment benefits have been configured for your profile yet.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SalaryErrorWrapper
      context={{
        operation: 'getBenefits',
        component: 'BenefitsOverview',
        gymId
      }}
      isLoading={isLoading || isRefetching}
      error={error}
      isEmpty={!benefitsData || benefits.length === 0}
      emptyState={{
        title: 'No Benefits Configured',
        description: 'No employment benefits have been configured for your profile yet.',
        icon: 'ri-gift-line'
      }}
      loadingState={{
        message: 'Loading benefits information...',
        rows: 2
      }}
      onRetry={() => window.location.reload()}
      onReset={() => window.location.reload()}
    >
      <BenefitsOverviewContent
        benefits={benefits}
        benefitsData={benefitsData}
        getColorClasses={getColorClasses}
      />
    </SalaryErrorWrapper>
  );
}

// Separate component for the actual content
function BenefitsOverviewContent({
  benefits,
  benefitsData,
  getColorClasses
}: {
  benefits: BenefitCategory[];
  benefitsData: any;
  getColorClasses: (color: string) => string;
}) {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center">
              <i className="ri-shield-star-line text-red-500"></i>
            </div>
            Benefits Overview
          </h2>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {benefits.map((benefit, index) => (
            <div key={index} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getColorClasses(benefit.color)}`}>
                  <i className={`${benefit.icon} text-lg`}></i>
                </div>
                <h3 className="font-medium text-white">{benefit.category}</h3>
              </div>

              <div className="space-y-3">
                {benefit.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="bg-gray-900/30 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-white text-sm font-medium">{item.name}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs ${item.status === 'Active'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-blue-500/20 text-blue-400'
                        }`}>
                        {item.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-300">{item.value}</span>
                      <span className="text-gray-400">{item.coverage}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-center">
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <i className="ri-calendar-check-line text-blue-400 text-xl"></i>
            </div>
            <h4 className="text-white font-medium">Leave Entitlements</h4>
            <p className="text-2xl font-bold text-blue-400 mt-1">
              {benefitsData?.employmentBenefits.annualLeave || 0}
            </p>
            <p className="text-gray-400 text-sm">Annual leave days</p>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-center">
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <i className="ri-shield-check-line text-green-400 text-xl"></i>
            </div>
            <h4 className="text-white font-medium">Active Benefits</h4>
            <p className="text-2xl font-bold text-green-400 mt-1">
              {benefitsData?.benefitTags.length || 0}
            </p>
            <p className="text-gray-400 text-sm">Benefit packages</p>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-center">
            <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
              <i className="ri-subtract-line text-orange-400 text-xl"></i>
            </div>
            <h4 className="text-white font-medium">Deduction Policies</h4>
            <p className="text-2xl font-bold text-orange-400 mt-1">
              {benefitsData?.deductionPolicies.length || 0}
            </p>
            <p className="text-gray-400 text-sm">Applied deductions</p>
          </div>
        </div>
      </div>
    </div>
  );
}