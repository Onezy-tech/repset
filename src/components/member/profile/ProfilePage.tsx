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
  const gymId = params?.gymId as string;

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<Profile | null>(null);

  // API hooks
  const utils = api.useContext();
  const {
    data: profileData,
    isLoading,
    error,
  } = api.memberProfile.getProfileWithStats.useQuery();

  // Fetch attendance stats for check-in and streak data
  const { data: attendanceData, isLoading: attendanceLoading } = api.memberProfile.dashboard.getAttendanceStats.useQuery(
    { gymId },
    { enabled: !!gymId }
  );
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

  // Extract attendance data for check-in and streak info
  const attendanceStats = attendanceData?.success ? attendanceData.data : null;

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
          attendanceStats={attendanceStats}
          attendanceLoading={attendanceLoading}
        />

        {/* Profile Completion Status */}
        <div className="mt-4 sm:mt-6">
          <ProfileCompletionStatus completionStatus={completionStatus} />
        </div>

        {/* Activity Overview Section */}
        {attendanceStats && (
          <div className="mt-4 sm:mt-6">
            <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-white">Activity Overview</h2>
                <i className="ri-flashlight-line text-red-400 text-lg sm:text-xl"></i>
              </div>

              {/* Activity Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {/* Check-in Status Card */}
                <div className={`rounded-lg p-4 border transition-all duration-200 ${attendanceStats.todayCheckIn
                  ? 'bg-green-500/10 border-green-500/30 hover:border-green-500/50'
                  : 'bg-gray-800/30 border-gray-700/50 hover:border-gray-600/50'
                  }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${attendanceStats.todayCheckIn
                        ? 'bg-green-500/10 border-green-500/20'
                        : 'bg-gray-500/10 border-gray-500/20'
                        }`}>
                        <i className={`text-lg ${attendanceStats.todayCheckIn
                          ? 'ri-calendar-check-fill text-green-400'
                          : 'ri-calendar-line text-gray-400'
                          }`}></i>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-white">
                          {attendanceStats.todayCheckIn ? 'Checked In' : 'Not Checked'}
                        </div>
                        <div className="text-sm text-gray-400">Today's Status</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Current Streak Card */}
                <div className="bg-orange-500/10 rounded-lg p-4 border border-orange-500/30 hover:border-orange-500/50 transition-all duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-orange-500/10 rounded-lg flex items-center justify-center border border-orange-500/20">
                        <i className="ri-fire-fill text-orange-400 text-lg"></i>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-white">{attendanceStats.currentStreak}</div>
                        <div className="text-sm text-gray-400">Day Streak</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Total Check-ins Card */}
                <div className="bg-blue-500/10 rounded-lg p-4 border border-blue-500/30 hover:border-blue-500/50 transition-all duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center border border-blue-500/20">
                        <i className="ri-calendar-check-line text-blue-400 text-lg"></i>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-white">{attendanceStats.checkedInDays}</div>
                        <div className="text-sm text-gray-400">Total Check-ins</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subscription Progress Card */}
                {/* {attendanceStats.totalSubscriptionDays > 0 && (
                  <div className="bg-purple-500/10 rounded-lg p-4 border border-purple-500/30 hover:border-purple-500/50 transition-all duration-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center border border-purple-500/20">
                          <i className="ri-progress-3-line text-purple-400 text-lg"></i>
                        </div>
                        <div>
                          <div className="text-lg font-bold text-white">
                            {Math.round(attendanceStats.subscriptionProgress)}%
                          </div>
                          <div className="text-sm text-gray-400">Plan Usage</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )} */}
              </div>
            </div>
          </div>
        )}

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

            {/* <NotificationSection
              draft={draft}
              isEditing={isEditing}
              onUpdateDraft={updateDraft}
            /> */}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
