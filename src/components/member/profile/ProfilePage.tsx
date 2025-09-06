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
import { ProfileCompletionStatus } from "./ProfileCompletionStatus";
import { ProfileHeader } from "./ProfileHeader";
import { GoalsMotivationSection } from "./sections/GoalsMotivationSection";
import { HealthFitnessSection } from "./sections/HealthFitnessSection";
import { NotificationSection } from "./sections/NotificationSection";
import { PersonalInformationSection } from "./sections/PersonalInformationSection";
import { ErrorState, LoadingSpinner } from "./ui";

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
        <LoadingSpinner size="lg" text="Loading your profile..." />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950 flex items-center justify-center p-4">
        <ErrorState
          title="Failed to load profile"
          message={error.message || "An error occurred while loading your profile data."}
          onRetry={() => window.location.reload()}
          size="lg"
          className="max-w-md w-full"
        />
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
      <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 max-w-7xl">
        {/* Profile Header */}
        <ProfileHeader
          profile={profile}
          stats={stats}
          subscriptions={subscriptions}
          profileUserName={profileData?.data?.profile?.user?.name ?? undefined}
          userId={profileData?.data?.profile?.user?.id ?? undefined}
          isEditing={isEditing}
          onStartEdit={startEdit}
          onSave={save}
          onCancel={cancel}
          isSaving={updateProfileMutation.isPending}
        />

        {/* Profile Completion Status */}
        <div className="mt-4 sm:mt-6">
          <ProfileCompletionStatus completionStatus={completionStatus} />
        </div>

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6 mt-4 sm:mt-6">
          {/* Left Column - Main Content (spans 2 columns on extra large screens) */}
          <div className="xl:col-span-2 space-y-4 sm:space-y-6">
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
              memberProfileId={profileData?.data?.profile?.id}
            />
          </div>

          {/* Right Column - Sidebar Content */}
          <div className="space-y-4 sm:space-y-6">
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
