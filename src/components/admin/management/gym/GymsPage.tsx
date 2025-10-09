// src/app/gym/page.tsx
"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

import InlineLoader from "@/components/ui/InlineLoader";
import { useCommonPermissions, FeatureGate } from "@/hooks/usePermissions";
import { ErrorBoundary } from "./ErrorBoundary";
import { ErrorDisplay } from "./ErrorDisplay";

// Reuse existing content cards

// New admin-shell UI from the second snippet

import { api } from "@/trpc";
import { calculateOverallCompletion } from "../../../../lib/gym-completion-utils";
import {
  GymAmenities,
  GymAttendance,
  GymBasicInfo,
  GymClasses,
  GymHeader,
  GymImageGallery,
  GymInvites,
  GymLocation,
  GymMembers,
  GymPayments,
  GymPlans,
  GymStaff,
  GymWorkingHours,
  ProfileCompletionDashboard
} from "./comprehensive";

const sections = [
  { id: "overview", label: "Overview", icon: "ri-dashboard-line" },
  { id: "info", label: "Basic Info", icon: "ri-information-line", hasCompletion: true },
  { id: "amenities", label: "Amenities", icon: "ri-settings-line", hasCompletion: true },
  { id: "gallery", label: "Gallery", icon: "ri-image-line", hasCompletion: true },
  { id: "schedule", label: "Schedule", icon: "ri-calendar-line", hasCompletion: true },
  { id: "staff", label: "Staff", icon: "ri-team-line" },
  { id: "plans", label: "Plans", icon: "ri-vip-crown-line" },
  { id: "members", label: "Members", icon: "ri-group-line" },
  { id: "analytics", label: "Analytics", icon: "ri-bar-chart-line" },
];

interface GymsPageInnerProps {
  gymId: string;
}

function GymsPageInner({ gymId }: GymsPageInnerProps) {
  const [selectedGymId, setSelectedGymId] = useState<string>(gymId);
  const [activeSection, setActiveSection] = useState<string>("overview");
  
  // Check common permissions
  const {
    canManageMembers,
    canCreatePlans,
    hasAdvancedAnalytics,
    canManageMultipleGyms,
    isLoading: permissionsLoading
  } = useCommonPermissions();

  const {
    data: myGymsResp,
    isLoading: loadingGyms,
    error: errGyms,
  } = api.gym.my.getMyGyms.useQuery();
  const gyms = myGymsResp?.data ?? [];

  const {
    data: gymResp,
    isLoading: loadingGym,
    error: errGym,
  } = api.gym.byId.getGymById.useQuery(
    { id: selectedGymId! },
    { enabled: Boolean(selectedGymId) }
  );
  const gym = gymResp?.data;

  // Set the selected gym ID from the prop
  useEffect(() => {
    if (gymId) {
      setSelectedGymId(gymId);
    }
  }, [gymId]);

  if (loadingGyms) return <InlineLoader />;
  if (errGyms || !myGymsResp?.success) {
    return (
      <ErrorDisplay
        error={errGyms ?? "Failed to load gyms"}
        onRetry={() => window.location.reload()}
      />
    );
  }
  if (!gyms.length) {
    return (
      <div className="rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 p-12 text-center">
        <p className="mb-6 text-gray-600">You have no gyms yet.</p>
        <Link
          href="/gym/register"
          className="rounded-lg bg-red-600 px-6 py-2 text-white"
        >
          Create Your First Gym
        </Link>
      </div>
    );
  }
  if (loadingGym || !selectedGymId) return <InlineLoader />;
  if (errGym || !gym) {
    return (
      <ErrorDisplay
        error={errGym ?? "Failed to load gym"}
        onRetry={() => setSelectedGymId(gyms[0].id)}
      />
    );
  }


  // Calculate completion data for the selected gym
  const completionData = gym ? calculateOverallCompletion(gym) : null;
  
  // Filter sections based on permissions
  const availableSections = sections.filter(section => {
    switch (section.id) {
      case "members":
        return canManageMembers;
      case "plans":
        return canCreatePlans;
      case "analytics":
        return hasAdvancedAnalytics;
      case "staff":
        return canManageMembers; // Basic staff management tied to member management
      default:
        return true; // Core sections always available
    }
  });

  // Map sections to their completion status
  const getSectionCompletion = (sectionId: string) => {
    if (!completionData) return null;

    const sectionMap: Record<string, string> = {
      info: "Basic Information",
      schedule: "Working Hours",
      gallery: "Branding",
      amenities: "Amenities"
    };

    const sectionName = sectionMap[sectionId];
    if (!sectionName) return null;

    return completionData.sections.find(s => s.name === sectionName);
  };

  return (
    <div className="space-y-6 sm:space-y-8">

      {/* Branded admin header for the selected gym */}
      <GymHeader gymId={selectedGymId} />



      {/* Section navigation */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="rounded-xl border border-gray-800/50 bg-gray-900 p-2 backdrop-blur-xl"
      >
        <div className="flex justify-between gap-2">
          {availableSections.map((s) => (
            <motion.button
              key={s.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveSection(s.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${activeSection === s.id
                ? "border border-red-500/30 bg-red-500/20 text-red-400"
                : "text-gray-400 hover:bg-gray-800/50 hover:text-white"
                }`}
            >
              <i className={`${s.icon} text-sm`} />
              {s.label}
              {s.hasCompletion && (() => {
                const completion = getSectionCompletion(s.id);
                if (completion) {
                  return (
                    <div className={`ml-1 h-2 w-2 rounded-full ${completion.isCompleted ? 'bg-green-400' : 'bg-yellow-400'
                      }`} />
                  );
                }
                return null;
              })()}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Dynamic content */}
      <motion.div
        key={activeSection}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        {activeSection === "overview" && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 sm:gap-8">
            <div className="xl:col-span-2 space-y-6">
              {/* Only show ProfileCompletionDashboard if completion is less than 100% */}
              {completionData && completionData.overallPercentage < 100 && (
                <ProfileCompletionDashboard
                  gymId={selectedGymId}
                  onSectionNavigate={(sectionId) => {
                    // Map completion sections to actual navigation sections
                    const sectionMap: Record<string, string> = {
                      description: "info",
                      hours: "schedule",
                      amenities: "amenities",
                      branding: "gallery"
                    };
                    const targetSection = sectionMap[sectionId] || sectionId;
                    setActiveSection(targetSection);
                  }}
                />
              )}
              <GymBasicInfo gymId={selectedGymId} />
              <GymWorkingHours gymId={selectedGymId} />
              <GymAmenities gymId={selectedGymId} />
            </div>
            <div className="xl:col-span-1 space-y-6">
              <GymLocation gymId={selectedGymId} />
              <GymAttendance gymId={selectedGymId} />
              <GymInvites gymId={selectedGymId} />
            </div>
          </div>
        )}

        {activeSection === "info" && (
          <div className="space-y-6">
            <GymBasicInfo gymId={selectedGymId} expanded showCompletionIndicator />
          </div>
        )}
        {activeSection === "amenities" && (
          <div className="space-y-6">
            <GymAmenities gymId={selectedGymId} showCompletionIndicator />
          </div>
        )}
        {activeSection === "gallery" && (
          <GymImageGallery gymId={selectedGymId} showCompletionIndicator />
        )}
        {activeSection === "schedule" && (
          <GymWorkingHours gymId={selectedGymId} expanded showCompletionIndicator />
        )}
        {activeSection === "staff" && (
          <FeatureGate featureCode="STAFF_BASIC" fallback={
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-8 text-center">
              <i className="ri-lock-line text-gray-400 text-4xl mb-4"></i>
              <h3 className="text-white text-xl font-semibold mb-2">Staff Management Locked</h3>
              <p className="text-gray-400">Upgrade your plan to manage staff members.</p>
            </div>
          }>
            <GymStaff gymId={selectedGymId} />
          </FeatureGate>
        )}
        {activeSection === "plans" && (
          <FeatureGate featureCode="CORE_PLAN_MANAGEMENT" fallback={
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-8 text-center">
              <i className="ri-lock-line text-gray-400 text-4xl mb-4"></i>
              <h3 className="text-white text-xl font-semibold mb-2">Plan Management Locked</h3>
              <p className="text-gray-400">Upgrade your plan to create and manage membership plans.</p>
            </div>
          }>
            <GymPlans gymId={selectedGymId} />
          </FeatureGate>
        )}
        {activeSection === "members" && (
          <FeatureGate featureCode="CORE_MEMBER_MANAGEMENT" fallback={
            <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-8 text-center">
              <i className="ri-lock-line text-gray-400 text-4xl mb-4"></i>
              <h3 className="text-white text-xl font-semibold mb-2">Member Management Locked</h3>
              <p className="text-gray-400">Upgrade your plan to manage gym members.</p>
            </div>
          }>
            <GymMembers gymId={selectedGymId} />
          </FeatureGate>
        )}

        {activeSection === "analytics" && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 sm:gap-8">
            <GymAttendance gymId={selectedGymId} expanded />
            <GymPayments gymId={selectedGymId} />
            <div className="xl:col-span-2">
              <GymClasses gymId={selectedGymId} />
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

interface GymsPageProps {
  gymId: string;
}

function GymsPage({ gymId }: GymsPageProps) {
  return (
    <ErrorBoundary>
      <GymsPageInner gymId={gymId} />
    </ErrorBoundary>
  );
}

export default GymsPage;
