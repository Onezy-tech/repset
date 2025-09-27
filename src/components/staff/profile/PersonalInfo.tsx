
'use client';

import { api } from '@/trpc';
import { useState } from 'react';
import { toast } from 'sonner';

export default function PersonalInfo() {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: ''
  });

  // Fetch current staff profile
  const { data: profileResponse, isLoading, error, refetch } = api.gym.enhancedStaff.getCurrentStaffProfile.useQuery(undefined, {
    onSuccess: (data) => {
      if (data?.data) {
        const profile = data.data;
        setFormData({
          name: profile.name || '',
          email: profile.email || '',
          phone: profile.phone || '',
          address: '',
          emergencyContactName: '',
          emergencyContactPhone: ''
        });
      }
    },
    onError: (error) => {
      toast.error('Failed to load personal information', {
        description: error.message
      });
    }
  });

  const profile = profileResponse?.data;

  // Handle form field changes
  const handleFieldChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle save (placeholder for now - would need an update API)
  const handleSave = () => {
    toast.info('Personal information updates are not yet implemented');
    setIsEditing(false);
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
                <div className="h-10 bg-gray-700 rounded w-full"></div>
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
          <h3 className="text-white font-semibold mb-2">Failed to Load Personal Information</h3>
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

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Personal Information</h2>
        <button
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          className="text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
        >
          <i className={`mr-1 ${isEditing ? 'ri-save-line' : 'ri-edit-line'}`}></i>
          {isEditing ? 'Save' : 'Edit'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Full Name
          </label>
          {isEditing ? (
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your full name"
            />
          ) : (
            <p className="text-white py-2">{profile.name || 'Not provided'}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Email Address
          </label>
          <p className="text-white py-2">{profile.email || 'Not provided'}</p>
          <p className="text-xs text-gray-400 mt-1">Email cannot be changed here</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Phone Number
          </label>
          {isEditing ? (
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => handleFieldChange('phone', e.target.value)}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your phone number"
            />
          ) : (
            <p className="text-white py-2">{profile.phone || 'Not provided'}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Employee ID
          </label>
          <p className="text-white py-2">{profile.employeeId || 'Not assigned'}</p>
          <p className="text-xs text-gray-400 mt-1">Employee ID is assigned by administration</p>
        </div>

        {profile.startDate && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Start Date
            </label>
            <p className="text-white py-2">{new Date(profile.startDate).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}</p>
          </div>
        )}

        {profile.createdAt && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Profile Created
            </label>
            <p className="text-white py-2">{new Date(profile.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}</p>
          </div>
        )}

        {/* Employment Contract Details */}
        {profile.employmentDetails && (
          <>
            <div className="md:col-span-2">
              <h3 className="text-lg font-medium text-white mb-4 flex items-center border-t border-gray-700 pt-6 mt-6">
                <i className="ri-file-text-line text-indigo-400 mr-2"></i>
                Contract Information
              </h3>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Contract Type
              </label>
              <p className="text-white py-2">
                {profile.employmentDetails.contractType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Not specified'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Employment Status
              </label>
              <div className="flex items-center space-x-2 py-2">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  profile.status?.toLowerCase() === 'active' 
                    ? 'bg-green-100/10 text-green-400 border border-green-500/20' 
                    : profile.status?.toLowerCase() === 'pending'
                    ? 'bg-yellow-100/10 text-yellow-400 border border-yellow-500/20'
                    : 'bg-gray-100/10 text-gray-400 border border-gray-500/20'
                }`}>
                  <i className={`mr-1 ${profile.status?.toLowerCase() === 'active' ? 'ri-checkbox-circle-line' : 'ri-time-line'}`}></i>
                  {profile.status?.charAt(0)?.toUpperCase() + profile.status?.slice(1) || 'Unknown'}
                </span>
              </div>
            </div>

            {profile.employmentDetails.probationPeriod && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Probation Period
                </label>
                <p className="text-white py-2">{profile.employmentDetails.probationPeriod} days</p>
              </div>
            )}

            {profile.employmentDetails.noticePeriod && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Notice Period
                </label>
                <p className="text-white py-2">{profile.employmentDetails.noticePeriod} days</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
