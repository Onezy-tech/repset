
'use client';

import { api } from '@/trpc';
import { toast } from 'sonner';

export default function WorkInfo() {
  // Fetch current staff profile
  const { data: profileResponse, isLoading, error, refetch } = api.gym.enhancedStaff.getCurrentStaffProfile.useQuery(undefined, {
    onError: (error) => {
      toast.error('Failed to load work information', {
        description: error.message
      });
    }
  });

  const profile = profileResponse?.data;

  // Format role type display
  const formatRoleType = (roleType: string) => {
    return roleType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Staff Member';
  };

  // Format currency
  const formatCurrency = (amount: number, currency: string = 'INR') => {
    if (!amount) return 'Not specified';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Format working hours
  const formatWorkingHours = (details: any) => {
    if (!details?.workingHours) return 'Not specified';
    const { workDays, startTime, endTime } = details.workingHours;
    if (!workDays || !startTime || !endTime) return 'Not specified';
    return `${workDays.join(', ')} ${startTime} - ${endTime}`;
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-700 rounded w-48 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i}>
                <div className="h-4 bg-gray-700 rounded w-24 mb-2"></div>
                <div className="h-6 bg-gray-700 rounded w-full"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error && !profile) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="text-center py-8">
          <i className="ri-error-warning-line text-4xl text-red-400 mb-4"></i>
          <h3 className="text-white font-semibold mb-2">Failed to Load Work Information</h3>
          <p className="text-gray-400 mb-4">{error.message}</p>
          <button 
            onClick={() => refetch()} 
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }
  const employmentDetails = profile.employmentDetails;

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <h2 className="text-xl font-semibold text-white mb-6">Work Information</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Employee ID
          </label>
          <p className="text-white py-2">{profile.employeeId || 'Not assigned'}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Role
          </label>
          <p className="text-white py-2">{formatRoleType(profile.roleType)}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Department
          </label>
          <p className="text-white py-2">{profile.department || 'Not specified'}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Start Date
          </label>
          <p className="text-white py-2">{profile.startDate ? new Date(profile.startDate).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }) : 'Not specified'}</p>
        </div>

        {employmentDetails?.contractType && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Employment Type
            </label>
            <p className="text-white py-2">{employmentDetails.contractType.replace(/_/g, ' ')}</p>
          </div>
        )}

        {employmentDetails?.baseSalary && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Salary
            </label>
            <p className="text-white py-2">{formatCurrency(employmentDetails.baseSalary, employmentDetails.currency)} / {employmentDetails.salaryType?.toLowerCase() || 'month'}</p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Work Schedule
          </label>
          <p className="text-white py-2">{formatWorkingHours(employmentDetails)}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Status
          </label>
          <p className="text-white py-2">{profile.status?.charAt(0)?.toUpperCase() + profile.status?.slice(1) || 'Unknown'}</p>
        </div>

        {employmentDetails && (
          <>
            {employmentDetails.annualLeaveEntitlement && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Annual Leave Entitlement
                </label>
                <p className="text-white py-2">{employmentDetails.annualLeaveEntitlement} days</p>
              </div>
            )}

            {employmentDetails.probationPeriod && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Probation Period
                </label>
                <p className="text-white py-2">{employmentDetails.probationPeriod} days</p>
              </div>
            )}
          </>
        )}

        {/* Additional Employment Information - only show if data exists */}
        {(employmentDetails?.workingHours?.regularHoursPerWeek || employmentDetails?.workingHours?.regularHoursPerDay) && (
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-300 mb-4">
              Work Schedule Details
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {employmentDetails?.workingHours?.regularHoursPerWeek && (
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-400">{employmentDetails.workingHours.regularHoursPerWeek}h</div>
                    <div className="text-sm text-gray-400">Hours/Week</div>
                  </div>
                </div>
              )}
              {employmentDetails?.workingHours?.regularHoursPerDay && (
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-400">{employmentDetails.workingHours.regularHoursPerDay}h</div>
                    <div className="text-sm text-gray-400">Hours/Day</div>
                  </div>
                </div>
              )}
              {employmentDetails?.workingHours?.workDays && (
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-400">{employmentDetails.workingHours.workDays.length}</div>
                    <div className="text-sm text-gray-400">Work Days</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
