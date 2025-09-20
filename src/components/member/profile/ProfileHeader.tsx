'use client';

import { formatDate, getDisplayName } from "@/lib/member/profile-utils";
import { Profile, ProfileStats, SubscriptionStatus } from "@/types/member/profile";
import { Calendar, Camera, Edit3, Save, Share2, Trophy, X } from 'lucide-react';
import { useParams } from "next/navigation";
import React, { useState } from 'react';
import ShareProfileModal from "../modals/ShareProfileModal";
import { InlineLoadingSpinner } from "./ui";

interface ProfileHeaderProps {
  profile: Profile;
  stats: ProfileStats;
  subscriptions: any[];
  profileUserName?: string;
  userId?: string;
  isEditing: boolean;
  onStartEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving?: boolean;
  attendanceStats?: any;
  attendanceLoading?: boolean;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  stats,
  subscriptions,
  profileUserName,
  userId,
  isEditing,
  onStartEdit,
  onSave,
  onCancel,
  isSaving = false,
  attendanceStats,
  attendanceLoading = false
}) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const params = useParams();
  const gymId = params?.gymId as string;

  // Get the most recent subscription (or the active one if it exists)
  const currentSubscription = subscriptions.find(
    (sub: { status: SubscriptionStatus }) => sub.status === 'ACTIVE'
  ) || subscriptions[0];

  // Helper functions for membership display
  const getMembershipPlan = () => {
    if (!currentSubscription) return "Free Member";

    // Show the actual plan name regardless of status
    const planName = currentSubscription.plan?.name || "Basic Plan";
    return planName;
  };

  const getMembershipStatus = () => {
    if (!currentSubscription) {
      return { text: "No Subscription", className: "bg-gray-500/20 text-gray-400 border-gray-500/30" };
    }

    switch (currentSubscription.status as SubscriptionStatus) {
      case 'ACTIVE':
        return { text: "Active Member", className: "bg-green-500/20 text-green-400 border-green-500/30" };
      case 'EXPIRED':
        return { text: "Expired", className: "bg-red-500/20 text-red-400 border-red-500/30" };
      case 'CANCELLED':
        return { text: "Cancelled", className: "bg-orange-500/20 text-orange-400 border-orange-500/30" };
      case 'SUSPENDED':
        return { text: "Suspended", className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" };
      default:
        return { text: "Unknown", className: "bg-gray-500/20 text-gray-400 border-gray-500/30" };
    }
  };

  const membershipStatus = getMembershipStatus();
  const displayName = getDisplayName(profile, profileUserName);

  // Generate initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const initials = getInitials(displayName);

  return (
    <>
      <div className="bg-gradient-to-r from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-2xl p-4 sm:p-6 lg:p-8 border border-gray-700/50 transition-all duration-300 hover:border-gray-600/70 hover:shadow-lg hover:shadow-gray-900/20">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 sm:gap-6">
          {/* Avatar Section */}
          <div className="relative group flex-shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center text-white text-2xl sm:text-3xl font-bold shadow-lg">
              {initials}
            </div>
            <button className="absolute -bottom-2 -right-2 w-7 h-7 sm:w-8 sm:h-8 bg-gray-800 hover:bg-gray-700 rounded-full flex items-center justify-center text-white border-2 border-gray-600 hover:border-gray-500 transition-all duration-300 hover:scale-110 touch-manipulation">
              <Camera size={12} className="sm:w-3.5 sm:h-3.5 hover:rotate-12 transition-transform duration-300" />
            </button>
          </div>

          {/* Profile Info Section */}
          <div className="flex-1 min-w-0 w-full lg:w-auto">
            {/* Name and Status */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-white truncate">{displayName}</h1>
              <span className={`px-3 py-1 rounded-full text-xs sm:text-sm font-medium border ${membershipStatus.className} flex-shrink-0 w-fit`}>
                {membershipStatus.text}
              </span>
            </div>

            {/* Member Info */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-4 text-gray-400 mb-4 text-sm">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="flex-shrink-0" />
                <span className="truncate">Member since {formatDate(stats.since)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy size={14} className="flex-shrink-0" />
                <span className="truncate">{getMembershipPlan()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy size={14} className="flex-shrink-0" />
                <span className="truncate">{stats.classes} Classes Attended</span>
              </div>
            </div>

            {/* Check-in Status and Streak */}
            {attendanceLoading ? (
              <div className="mb-4 flex items-center gap-2 text-gray-400 text-sm">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
                <span>Loading activity...</span>
              </div>
            ) : attendanceStats ? (
              <div className="mb-4 flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-4 text-sm">
                {/* Check-in Status */}
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${attendanceStats.todayCheckIn
                  ? 'bg-green-500/10 text-green-400 border-green-500/30'
                  : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                  }`}>
                  <i className={`text-sm ${attendanceStats.todayCheckIn
                    ? 'ri-checkbox-circle-fill'
                    : 'ri-checkbox-blank-circle-line'
                    }`}></i>
                  <span className="font-medium">
                    {attendanceStats.todayCheckIn ? 'Checked In Today' : 'Not Checked In'}
                  </span>
                </div>

                {/* Current Streak */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-orange-500/10 text-orange-400 border-orange-500/30">
                  <i className="ri-fire-fill text-sm"></i>
                  <span className="font-medium">
                    {attendanceStats.currentStreak} Day{attendanceStats.currentStreak !== 1 ? 's' : ''} Streak
                  </span>
                </div>

                {/* Subscription Progress */}
                {attendanceStats.totalSubscriptionDays > 0 && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-blue-500/10 text-blue-400 border-blue-500/30">
                    <i className="ri-calendar-check-line text-sm"></i>
                    <span className="font-medium">
                      {attendanceStats.checkedInDays}/{attendanceStats.totalSubscriptionDays} Days Used
                    </span>
                  </div>
                )}
              </div>
            ) : null}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              {!isEditing ? (
                <button
                  onClick={onStartEdit}
                  className="flex items-center justify-center gap-2 px-4 py-3 sm:py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 touch-manipulation min-h-[44px] sm:min-h-[40px]"
                >
                  <Edit3 size={16} className="hover:rotate-12 transition-transform duration-300 flex-shrink-0" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <button
                    onClick={onCancel}
                    className="flex items-center justify-center gap-2 px-4 py-3 sm:py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 touch-manipulation min-h-[44px] sm:min-h-[40px]"
                  >
                    <X size={16} className="flex-shrink-0" />
                    <span>Cancel</span>
                  </button>
                  <button
                    onClick={onSave}
                    disabled={isSaving}
                    className="flex items-center justify-center gap-2 px-4 py-3 sm:py-2 bg-green-600 hover:bg-green-700 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 touch-manipulation min-h-[44px] sm:min-h-[40px] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? (
                      <InlineLoadingSpinner className="flex-shrink-0" />
                    ) : (
                      <Save size={16} className="hover:rotate-12 transition-transform duration-300 flex-shrink-0" />
                    )}
                    <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              )}
              <button
                onClick={() => setShowShareModal(true)}
                className="flex items-center justify-center gap-2 px-4 py-3 sm:py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 touch-manipulation min-h-[44px] sm:min-h-[40px]"
              >
                <Share2 size={16} className="hover:rotate-12 transition-transform duration-300 flex-shrink-0" />
                <span>Share Profile</span>
              </button>
            </div>
          </div>

          {/* Stats Section */}
          <div className="w-full lg:w-auto lg:flex-shrink-0">
            <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
              <div className="bg-gray-800/50 rounded-xl p-3 sm:p-4 border border-gray-700/50 transition-all duration-300 hover:bg-gray-800/70 hover:border-gray-600/70 hover:scale-105 cursor-pointer">
                <div className="text-xl sm:text-2xl font-bold text-white">
                  {attendanceStats?.checkedInDays ?? stats.checkins}
                </div>
                <div className="text-xs sm:text-sm text-gray-400">Check-ins</div>
              </div>
              <div className="bg-gray-800/50 rounded-xl p-3 sm:p-4 border border-gray-700/50 transition-all duration-300 hover:bg-gray-800/70 hover:border-gray-600/70 hover:scale-105 cursor-pointer">
                <div className="text-xl sm:text-2xl font-bold text-green-400">{stats.classes}</div>
                <div className="text-xs sm:text-sm text-gray-400">Classes</div>
              </div>
              <div className="bg-gray-800/50 rounded-xl p-3 sm:p-4 border border-gray-700/50 transition-all duration-300 hover:bg-gray-800/70 hover:border-gray-600/70 hover:scale-105 cursor-pointer">
                <div className="text-xl sm:text-2xl font-bold text-orange-400">
                  {attendanceStats?.currentStreak ?? 0}
                </div>
                <div className="text-xs sm:text-sm text-gray-400">Streak</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ShareProfileModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        profile={profile}
        stats={stats}
        gymId={gymId}
        userId={userId}
      />
    </>
  );
};