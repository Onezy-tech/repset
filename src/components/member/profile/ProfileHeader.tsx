'use client';

import { formatDate, getDisplayName } from "@/lib/member/profile-utils";
import { Profile, ProfileStats, SubscriptionStatus } from "@/types/member/profile";
import { Calendar, Camera, Edit3, Loader2, Save, Share2, Trophy, X } from 'lucide-react';
import React, { useState } from 'react';
import ShareProfileModal from "../temp-profile-comp/ShareProfileModal";

interface ProfileHeaderProps {
  profile: Profile;
  stats: ProfileStats;
  subscriptions: any[];
  profileUserName?: string;
  isEditing: boolean;
  onStartEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving?: boolean;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  stats,
  subscriptions,
  profileUserName,
  isEditing,
  onStartEdit,
  onSave,
  onCancel,
  isSaving = false
}) => {
  const [showShareModal, setShowShareModal] = useState(false);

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
      <div className="bg-gradient-to-r from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-2xl p-8 border border-gray-700/50">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="relative group">
            <div className="w-24 h-24 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg">
              {initials}
            </div>
            <button className="absolute -bottom-2 -right-2 w-8 h-8 bg-gray-800 hover:bg-gray-700 rounded-full flex items-center justify-center text-white border-2 border-gray-600 hover:border-gray-500 transition-all duration-300 hover:scale-110">
              <Camera size={14} />
            </button>
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-4 mb-3">
              <h1 className="text-3xl font-bold text-white">{displayName}</h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${membershipStatus.className}`}>
                {membershipStatus.text}
              </span>
            </div>
            
            <div className="flex flex-wrap gap-4 text-gray-400 mb-4">
              <div className="flex items-center gap-2">
                <Calendar size={16} />
                <span>Member since {formatDate(stats.since)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy size={16} />
                <span>{getMembershipPlan()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy size={16} />
                <span>{stats.classes} Classes Attended</span>
              </div>
            </div>

            <div className="flex gap-3">
              {!isEditing ? (
                <button 
                  onClick={onStartEdit}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap"
                >
                  <Edit3 size={16} className="hover:rotate-12 transition-transform duration-300" />
                  Edit Profile
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    onClick={onCancel}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap"
                  >
                    <X size={16} />
                    Cancel
                  </button>
                  <button
                    onClick={onSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} className="hover:rotate-12 transition-transform duration-300" />
                    )}
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
              <button 
                onClick={() => setShowShareModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap"
              >
                <Share2 size={16} className="hover:rotate-12 transition-transform duration-300" />
                Share Profile
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
              <div className="text-2xl font-bold text-white">{stats.checkins}</div>
              <div className="text-sm text-gray-400">Check-ins</div>
            </div>
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
              <div className="text-2xl font-bold text-green-400">{stats.classes}</div>
              <div className="text-sm text-gray-400">Classes</div>
            </div>
            <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
              <div className="text-2xl font-bold text-blue-400">
                {Math.floor((Date.now() - stats.since.getTime()) / (1000 * 60 * 60 * 24))}
              </div>
              <div className="text-sm text-gray-400">Days</div>
            </div>
          </div>
        </div>
      </div>

      <ShareProfileModal 
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </>
  );
};