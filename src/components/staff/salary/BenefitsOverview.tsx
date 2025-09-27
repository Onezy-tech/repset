'use client';

import { api } from '@/trpc';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';

function LoadingState() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-shield-star-line text-red-500"></i>
          </div>
          Benefits Overview
        </h2>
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

function ErrorState({ error, onRetry }: { error: any; onRetry: () => void }) {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-shield-star-line text-red-500"></i>
          </div>
          Benefits Overview
        </h2>
      </div>
      <div className="p-6">
        <div className="bg-red-900/20 border border-red-800 rounded-lg p-6 text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
            <i className="ri-error-warning-line text-2xl text-red-400"></i>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Unable to load benefits</h3>
          <p className="text-gray-400 mb-6">
            {error?.data?.code === 'FORBIDDEN' 
              ? 'You do not have permission to view benefits information.'
              : 'Something went wrong while loading your benefits. Please try again.'}
          </p>
          {error?.data?.code !== 'FORBIDDEN' && (
            <button
              onClick={onRetry}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-shield-star-line text-red-500"></i>
          </div>
          Benefits Overview
        </h2>
      </div>
      <div className="p-6">
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-8 text-center">
          <div className="w-16 h-16 bg-gray-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
            <i className="ri-gift-line text-2xl text-gray-500"></i>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">No Benefits Configured</h3>
          <p className="text-gray-400">
            No employment benefits have been configured for your profile yet.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function BenefitsOverview() {
  const params = useParams();
  const { user } = useUser();
  const gymId = params?.gymId as string;

  // Fetch benefits data
  const {
    data: benefitsResponse,
    isLoading,
    error,
    refetch
  } = api.gym.staffSalary.getBenefits.useQuery(
    { gymId },
    {
      enabled: !!gymId && !!user,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={() => refetch()} />;
  }

  const benefitsData = benefitsResponse?.data;

  if (!benefitsData) {
    return <EmptyState />;
  }

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-lg">
      <div className="p-6 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white flex items-center gap-3">
          <div className="w-6 h-6 flex items-center justify-center">
            <i className="ri-shield-star-line text-red-500"></i>
          </div>
          Benefits Overview
        </h2>
      </div>

      <div className="p-6">
        {/* Time Off Section */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-calendar-check-line text-purple-400 text-lg"></i>
            </div>
            <h3 className="font-medium text-white">Time Off</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-900/30 rounded-lg p-3 text-center">
              <h4 className="text-white font-medium">Annual Leave</h4>
              <p className="text-2xl font-bold text-purple-400 mt-1">
                {benefitsData.employmentBenefits.annualLeave || 0}
              </p>
              <p className="text-gray-400 text-sm">days available</p>
            </div>
            
            <div className="bg-gray-900/30 rounded-lg p-3 text-center">
              <h4 className="text-white font-medium">Sick Leave</h4>
              <p className="text-2xl font-bold text-green-400 mt-1">
                {benefitsData.employmentBenefits.sickLeave || 0}
              </p>
              <p className="text-gray-400 text-sm">days available</p>
            </div>
            
            {benefitsData.employmentBenefits.personalLeave && (
              <div className="bg-gray-900/30 rounded-lg p-3 text-center">
                <h4 className="text-white font-medium">Personal Leave</h4>
                <p className="text-2xl font-bold text-blue-400 mt-1">
                  {benefitsData.employmentBenefits.personalLeave}
                </p>
                <p className="text-gray-400 text-sm">days available</p>
              </div>
            )}
          </div>
        </div>

        {/* Additional Benefits */}
        {benefitsData.benefitTags.length > 0 && (
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
                <i className="ri-gift-line text-orange-400 text-lg"></i>
              </div>
              <h3 className="font-medium text-white">Additional Benefits</h3>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {benefitsData.benefitTags.map((tag: string, index: number) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-orange-500/20 text-orange-400 rounded-full text-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Paid Holidays */}
        {benefitsData.employmentBenefits.paidHolidays.length > 0 && (
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="ri-calendar-event-line text-green-400 text-lg"></i>
              </div>
              <h3 className="font-medium text-white">Paid Holidays</h3>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {benefitsData.employmentBenefits.paidHolidays.map((holiday: string, index: number) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm"
                >
                  {holiday}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
