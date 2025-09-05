"use client";

import { api } from "@/trpc/provider";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

// Types and utilities
import {
  getFieldDisplayName,
  getProfileCompletionStatus,
} from "@/lib/member/profile-completion";
import {
  transformApiDataToFormData,
  transformFormDataToApiData,
} from "@/lib/member/profile-utils";
import { Profile, ProfileStats } from "@/types/member/profile";

// Components
import { ProfileHeader } from "./ProfileHeader";
import { GoalsMotivationSection } from "./sections/GoalsMotivationSection";
import { HealthFitnessSection } from "./sections/HealthFitnessSection";

import { NotificationSection } from "./sections/NotificationSection";
import { PersonalInformationSection } from "./sections/PersonalInformationSection";

function ProfilePage() {
  const params = useParams();
  const gymId = params.gymId as string;

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<Profile | null>(null);

  // API hooks
  const utils = api.useContext();
  const {
    data: profileData,
    isLoading,
    error,
  } = api.memberProfile.getProfileWithStats.useQuery();
  const updateProfileMutation = api.memberProfile.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("Profile updated successfully!");
      setIsEditing(false);
      // Invalidate queries to refetch data
      utils.memberProfile.getProfileWithStats.invalidate();
      // Also invalidate profile completion check to update route protection
      utils.memberProfile.checkProfileCompletion.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update profile");
    },
  });

  // Initialize profile data when loaded
  useEffect(() => {
    if (profileData?.data?.profile) {
      const formProfile = transformApiDataToFormData(profileData.data.profile);
      setDraft(formProfile);
    }
  }, [profileData]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-500 mx-auto"></div>
          <p className="mt-4 text-lg text-white">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="p-6 bg-gradient-to-br from-red-800/50 to-red-900/50 backdrop-blur-lg border border-red-700/50 rounded-xl">
            <p className="text-red-300 text-lg">Failed to load profile</p>
            <p className="text-sm text-gray-400 mt-2">{error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  const profile =
    draft || transformApiDataToFormData(profileData?.data?.profile);
  const stats: ProfileStats = profileData?.data?.stats || {
    since: new Date(),
    checkins: 0,
    classes: 0,
  };

  const subscriptions = profileData?.data?.gymSubscriptions || [];

  // Event handlers
  const startEdit = () => {
    setIsEditing(true);
  };

  const save = async () => {
    if (!draft) return;

    // Validate required fields before saving
    const completionStatus = getProfileCompletionStatus(draft);
    if (!completionStatus.isComplete) {
      const fieldNames = completionStatus.missingFields
        .map(getFieldDisplayName)
        .join(", ");
      toast.error("Please fill in all required fields", {
        description: `Missing: ${fieldNames}`,
        duration: 5000,
      });
      return;
    }

    const apiPayload = transformFormDataToApiData(draft);
    updateProfileMutation.mutate(apiPayload);
  };

  const cancel = () => {
    if (profileData?.data?.profile) {
      setDraft(transformApiDataToFormData(profileData.data.profile));
    }
    setIsEditing(false);
  };

  const updateDraft = (updates: Partial<Profile>) => {
    if (draft) {
      setDraft({ ...draft, ...updates });
    }
  };

  // Check profile completion status
  const completionStatus = draft
    ? getProfileCompletionStatus(draft)
    : {
        isComplete: false,
        missingFields: [],
        completionPercentage: 0,
      };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950">
      <div className="container mx-auto px-4 md:px-6 py-6">
        {/* Profile Header */}
        <ProfileHeader
          profile={profile}
          stats={stats}
          subscriptions={subscriptions}
          profileUserName={profileData?.data?.profile?.user?.name ?? undefined}
          isEditing={isEditing}
          onStartEdit={startEdit}
          onSave={save}
          onCancel={cancel}
          isSaving={updateProfileMutation.isPending}
        />

        {/* Profile Completion Notice */}
        {!completionStatus.isComplete && (
          <div className="mt-6 p-4 bg-gradient-to-br from-blue-800/50 to-blue-900/50 backdrop-blur-lg border border-blue-700/50 rounded-xl">
            <h3 className="font-semibold text-blue-300 mb-2">
              Complete Your Profile
            </h3>
            <p className="text-blue-200 text-sm mb-3">
              Please fill in all required fields to access all features. Missing
              fields:
            </p>
            <div className="flex flex-wrap gap-2">
              {completionStatus.missingFields.map((field) => (
                <span
                  key={field}
                  className="px-2 py-1 bg-blue-700/50 text-blue-200 text-xs rounded-md border border-blue-600/50"
                >
                  {getFieldDisplayName(field)}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Left Column - Main Content (spans 2 columns on large screens) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile sections */}
            <PersonalInformationSection
              profile={profile}
              draft={draft}
              isEditing={isEditing}
              onUpdateDraft={updateDraft}
            />

            <HealthFitnessSection
              draft={draft}
              isEditing={isEditing}
              onUpdateDraft={updateDraft}
            />
          </div>

          {/* Right Column - Sidebar Content */}
          <div className="space-y-6">
            <GoalsMotivationSection
              draft={draft}
              isEditing={isEditing}
              onUpdateDraft={updateDraft}
            />

            <NotificationSection
              draft={draft}
              isEditing={isEditing}
              onUpdateDraft={updateDraft}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
