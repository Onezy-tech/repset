
'use client';

import { api } from '@/trpc';
import { useState } from 'react';
import { toast } from 'sonner';

export default function ProfileHeader() {
  const [isEditing, setIsEditing] = useState(false);
  
  // Fetch current staff profile
  const { data: profileResponse, isLoading, error, refetch } = api.gym.enhancedStaff.getCurrentStaffProfile.useQuery(undefined, {
    onError: (error) => {
      toast.error('Failed to load profile data', {
        description: error.message
      });
    }
  });

  const profile = profileResponse?.data;

  // Show loading state
  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 mb-8">
        <div className="animate-pulse">
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-20 h-20 bg-gray-700 rounded-full"></div>
            <div className="space-y-2">
              <div className="h-8 bg-gray-700 rounded w-48"></div>
              <div className="h-4 bg-gray-700 rounded w-32"></div>
              <div className="h-4 bg-gray-700 rounded w-24"></div>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-gray-800/50 rounded-lg p-4">
                <div className="h-6 bg-gray-700 rounded mb-2"></div>
                <div className="h-8 bg-gray-700 rounded"></div>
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
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 mb-8">
        <div className="text-center py-8">
          <i className="ri-error-warning-line text-4xl text-red-400 mb-4"></i>
          <h3 className="text-white font-semibold mb-2">Failed to Load Profile</h3>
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

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'bg-green-100/10 text-green-400 border border-green-500/20';
      case 'pending':
        return 'bg-yellow-100/10 text-yellow-400 border border-yellow-500/20';
      case 'inactive':
        return 'bg-gray-100/10 text-gray-400 border border-gray-500/20';
      default:
        return 'bg-gray-100/10 text-gray-400 border border-gray-500/20';
    }
  };

  // Format role type display
  const formatRoleType = (roleType: string) => {
    return roleType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Staff Member';
  };

  // Format contract type
  const formatContractType = (contractType: string) => {
    if (!contractType) return 'Not specified';
    return contractType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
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

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <div className="w-20 h-20 rounded-full overflow-hidden">
            {profile.imageUrl ? (
              <img
                src={profile.imageUrl}
                alt={profile.name || 'Staff member'}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <span className="text-white text-2xl font-bold">
                  {profile.name?.charAt(0)?.toUpperCase() || 'S'}
                </span>
              </div>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{profile.name || 'Staff Member'}</h1>
            <p className="text-gray-400">{formatRoleType(profile.roleType)}</p>
            <div className="flex items-center space-x-4 mt-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(profile.status)}`}>
                <i className={`mr-1 ${profile.status?.toLowerCase() === 'active' ? 'ri-checkbox-circle-line' : 'ri-time-line'}`}></i>
                {profile.status?.charAt(0)?.toUpperCase() + profile.status?.slice(1) || 'Unknown'}
              </span>
              {profile.employeeId && (
                <span className="text-sm text-gray-400">Employee ID: {profile.employeeId}</span>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-edit-line mr-2"></i>
            {isEditing ? 'Save Changes' : 'Edit Profile'}
          </button>
          <button className="inline-flex items-center px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer">
            <i className="ri-camera-line mr-2"></i>
            Change Photo
          </button>
        </div>
      </div>

      {/* Enhanced Staff Info Cards - with employment details */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Employment Status</p>
              <p className="text-white text-xl font-semibold">{profile.status?.charAt(0)?.toUpperCase() + profile.status?.slice(1) || 'Unknown'}</p>
            </div>
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-user-check-line text-green-400"></i>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Contract Type</p>
              <p className="text-white text-xl font-semibold">{formatContractType(profile.employmentDetails?.contractType)}</p>
            </div>
            <div className="w-10 h-10 bg-indigo-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-file-text-line text-indigo-400"></i>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Monthly Salary</p>
              <p className="text-white text-xl font-semibold">
                {profile.employmentDetails?.baseSalary 
                  ? formatCurrency(profile.employmentDetails.baseSalary, profile.employmentDetails.currency)
                  : 'Not set'
                }
              </p>
            </div>
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-money-dollar-circle-line text-green-400"></i>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Work Hours/Week</p>
              <p className="text-white text-xl font-semibold">
                {profile.employmentDetails?.workingHours?.regularHoursPerWeek 
                  ? `${profile.employmentDetails.workingHours.regularHoursPerWeek}h`
                  : 'Not set'
                }
              </p>
            </div>
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-time-line text-blue-400"></i>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
