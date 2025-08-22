"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { api } from "@/trpc/provider";
import { toast } from "sonner";

// Types and utilities
import { Profile, ProfileStats } from "@/types/member/profile";
import { transformApiDataToFormData, transformFormDataToApiData } from "@/lib/member/profile-utils";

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
  const { data: profileData, isLoading, error } = api.memberProfile.getProfileWithStats.useQuery();
  const updateProfileMutation = api.memberProfile.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("Profile updated successfully!");
      setIsEditing(false);
      // Invalidate queries to refetch data
      utils.memberProfile.getProfileWithStats.invalidate();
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

  const profile = draft || transformApiDataToFormData(profileData?.data?.profile);
  const stats: ProfileStats = profileData?.data?.stats || {
    since: new Date(),
    checkins: 0,
    classes: 0
  };

  const subscriptions = profileData?.data?.gymSubscriptions || [];

  // Event handlers
  const startEdit = () => {
    setIsEditing(true);
  };

  const save = async () => {
    if (!draft) return;
    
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

  return (
    <div className="min-h-screen px-4 md:px-6 py-6">
      <h1 className="text-3xl font-bold mb-6">Profile Settings</h1>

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
