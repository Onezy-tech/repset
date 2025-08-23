"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { api } from "@/trpc/provider";
import { toast } from "sonner";

// Types and utilities
import { Profile, ProfileStats } from "@/types/member/profile";
import {
  transformApiDataToFormData,
  transformFormDataToApiData,
} from "@/lib/member/profile-utils";
import {
  getProfileCompletionStatus,
  getFieldDisplayName,
} from "@/lib/member/profile-completion";

// Components
import { ProfileSidebar } from "./ProfileSidebar";
import { ProfileActionBar } from "./ProfileActionBar";
import { PersonalInformationSection } from "./sections/PersonalInformationSection";
import { HealthFitnessSection } from "./sections/HealthFitnessSection";
import { LifestyleScheduleSection } from "./sections/LifestyleScheduleSection";
import { GoalsMotivationSection } from "./sections/GoalsMotivationSection";
import { NotificationSection } from "./sections/NotificationSection";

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
      <div className="min-h-screen px-4 md:px-6 py-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-rose-600 mx-auto"></div>
          <p className="mt-4 text-lg">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen px-4 md:px-6 py-6 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg">Failed to load profile</p>
          <p className="text-sm text-gray-500 mt-2">{error.message}</p>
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
    <div className="min-h-screen px-4 md:px-6 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Profile Settings</h1>
        {!completionStatus.isComplete && (
          <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
            <span className="text-sm font-medium text-amber-700">
              Profile Incomplete ({completionStatus.missingFields.length} fields
              missing)
            </span>
          </div>
        )}
        {completionStatus.isComplete && (
          <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium text-green-700">
              Profile Complete ({completionStatus.completionPercentage}%)
            </span>
          </div>
        )}
      </div>

      {!completionStatus.isComplete && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">
            Complete Your Profile
          </h3>
          <p className="text-blue-700 text-sm mb-3">
            Please fill in all required fields to access all features. Missing
            fields:
          </p>
          <div className="flex flex-wrap gap-2">
            {completionStatus.missingFields.map((field) => (
              <span
                key={field}
                className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-md"
              >
                {getFieldDisplayName(field)}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[320px,1fr] gap-6">
        {/* Left sidebar */}
        <ProfileSidebar
          profile={profile}
          stats={stats}
          subscriptions={subscriptions}
          profileUserName={profileData?.data?.profile?.user?.name ?? undefined}
        />

        {/* Right content */}
        <main className="space-y-6">
          {/* Action bar */}
          <ProfileActionBar
            isEditing={isEditing}
            onStartEdit={startEdit}
            onSave={save}
            onCancel={cancel}
            isSaving={updateProfileMutation.isPending}
          />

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

          <LifestyleScheduleSection
            draft={draft}
            isEditing={isEditing}
            onUpdateDraft={updateDraft}
          />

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
        </main>
      </div>
    </div>
  );
}

export default ProfilePage;
