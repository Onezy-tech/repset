'use client';

import { api } from '@/trpc';
import { toast } from 'sonner';

interface InvitationHistoryProps {
  staffId?: string;
}

export default function InvitationHistory({ staffId }: InvitationHistoryProps) {
  // Fetch current staff profile to get invitation details
  const { data: profileResponse, isLoading, error } = api.gym.enhancedStaff.getCurrentStaffProfile.useQuery(undefined, {
    onError: (error) => {
      toast.error('Failed to load invitation history', {
        description: error.message
      });
    }
  });

  const profile = profileResponse?.data;

  // Show loading state
  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-700 rounded w-48 mb-6"></div>
          <div className="space-y-4">
            <div className="h-16 bg-gray-700 rounded"></div>
            <div className="h-12 bg-gray-700 rounded"></div>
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
          <h3 className="text-white font-semibold mb-2">Failed to Load History</h3>
          <p className="text-gray-400">{error.message}</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  // Format date
  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Calculate tenure
  const calculateTenure = (startDate: string | Date) => {
    const start = new Date(startDate);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 30) {
      return `${diffDays} days`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} month${months > 1 ? 's' : ''}`;
    } else {
      const years = Math.floor(diffDays / 365);
      const remainingMonths = Math.floor((diffDays % 365) / 30);
      return `${years} year${years > 1 ? 's' : ''}${remainingMonths > 0 ? ` ${remainingMonths} month${remainingMonths > 1 ? 's' : ''}` : ''}`;
    }
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
        <i className="ri-history-line text-blue-400 mr-2"></i>
        Employment History
      </h2>

      <div className="space-y-6">
        {/* Current Employment Status */}
        <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-lg font-medium text-white mb-1">Current Position</h3>
              <p className="text-gray-300">
                {profile.roleType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Staff Member'}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              profile.status?.toLowerCase() === 'active' 
                ? 'bg-green-900/30 text-green-400 border border-green-500/20' 
                : profile.status?.toLowerCase() === 'pending'
                ? 'bg-yellow-900/30 text-yellow-400 border border-yellow-500/20'
                : 'bg-gray-700/50 text-gray-400 border border-gray-500/20'
            }`}>
              {profile.status?.charAt(0)?.toUpperCase() + profile.status?.slice(1) || 'Unknown'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-400">Department:</span>
              <p className="text-white font-medium">{profile.department || 'Not specified'}</p>
            </div>
            <div>
              <span className="text-gray-400">Started:</span>
              <p className="text-white font-medium">
                {profile.startDate ? formatDate(profile.startDate) : 'Not specified'}
              </p>
            </div>
            <div>
              <span className="text-gray-400">Tenure:</span>
              <p className="text-white font-medium">
                {profile.startDate ? calculateTenure(profile.startDate) : 'Not calculated'}
              </p>
            </div>
          </div>
        </div>

        {/* Profile Creation Timeline */}
        <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
          <h3 className="text-lg font-medium text-white mb-4 flex items-center">
            <i className="ri-timeline-view text-indigo-400 mr-2"></i>
            Profile Timeline
          </h3>
          
          <div className="space-y-3">
            {/* Profile Created */}
            {profile.createdAt && (
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <div>
                  <p className="text-white font-medium">Profile Created</p>
                  <p className="text-gray-400 text-sm">{formatDate(profile.createdAt)}</p>
                </div>
              </div>
            )}

            {/* Employment Started */}
            {profile.startDate && (
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <div>
                  <p className="text-white font-medium">Employment Started</p>
                  <p className="text-gray-400 text-sm">{formatDate(profile.startDate)}</p>
                </div>
              </div>
            )}

            {/* Profile Status Change (if different from created) */}
            {profile.status === 'ACTIVE' && profile.createdAt && profile.startDate && new Date(profile.startDate).getTime() !== new Date(profile.createdAt).getTime() && (
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                <div>
                  <p className="text-white font-medium">Status Updated to Active</p>
                  <p className="text-gray-400 text-sm">{formatDate(profile.startDate)}</p>
                </div>
              </div>
            )}

            {/* Last Updated */}
            {profile.updatedAt && (
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                <div>
                  <p className="text-white font-medium">Last Updated</p>
                  <p className="text-gray-400 text-sm">{formatDate(profile.updatedAt)}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Employment Statistics */}
        <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
          <h3 className="text-lg font-medium text-white mb-4 flex items-center">
            <i className="ri-bar-chart-box-line text-teal-400 mr-2"></i>
            Employment Statistics
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-teal-400">
                {profile.startDate ? calculateTenure(profile.startDate) : 'N/A'}
              </div>
              <div className="text-sm text-gray-400">Total Tenure</div>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">
                {profile.status?.toLowerCase() === 'active' ? 'Active' : 'Inactive'}
              </div>
              <div className="text-sm text-gray-400">Current Status</div>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400">
                {profile.employeeId ? 'Assigned' : 'Pending'}
              </div>
              <div className="text-sm text-gray-400">Employee ID Status</div>
            </div>
          </div>
        </div>

        {/* Additional Information */}
        {(profile.employmentDetails?.probationPeriod || profile.employmentDetails?.noticePeriod) && (
          <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
            <h3 className="text-lg font-medium text-white mb-4 flex items-center">
              <i className="ri-information-line text-orange-400 mr-2"></i>
              Contract Details
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile.employmentDetails.probationPeriod && (
                <div>
                  <span className="text-gray-400">Probation Period:</span>
                  <p className="text-white font-medium">{profile.employmentDetails.probationPeriod} days</p>
                  {profile.startDate && (
                    <p className="text-xs text-gray-500 mt-1">
                      Ends: {new Date(new Date(profile.startDate).getTime() + profile.employmentDetails.probationPeriod * 24 * 60 * 60 * 1000).toLocaleDateString()}
                    </p>
                  )}
                </div>
              )}

              {profile.employmentDetails.noticePeriod && (
                <div>
                  <span className="text-gray-400">Notice Period:</span>
                  <p className="text-white font-medium">{profile.employmentDetails.noticePeriod} days</p>
                  <p className="text-xs text-gray-500 mt-1">Required for resignation</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
