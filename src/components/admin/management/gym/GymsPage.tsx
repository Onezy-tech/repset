// src/app/gym/page.tsx
"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";

import InlineLoader from "@/components/ui/InlineLoader";
import { isOpenNow } from "@/lib/time-utils";
import { ErrorBoundary } from "./ErrorBoundary";
import { ErrorDisplay } from "./ErrorDisplay";

// Reuse existing content cards

// New admin-shell UI from the second snippet

import BridgeManagement from "@/components/gym/BridgeManagement";
import { api } from "@/trpc";
import { useParams } from "next/navigation";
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
  GymQuickActions,
  GymStaff,
  GymSwitcher,
  GymWorkingHours,
  ProfileCompletionDashboard
} from "./comprehensive";
import { Button } from "../../../ui/button";
import { calculateOverallCompletion } from "../../../../lib/gym-completion-utils";

const sections = [
  { id: "overview", label: "Overview", icon: "ri-dashboard-line" },
  { id: "info", label: "Basic Info", icon: "ri-information-line", hasCompletion: true },
  { id: "gallery", label: "Gallery", icon: "ri-image-line", hasCompletion: true },
  { id: "schedule", label: "Schedule", icon: "ri-calendar-line", hasCompletion: true },
  { id: "staff", label: "Staff", icon: "ri-team-line" },
  { id: "plans", label: "Plans", icon: "ri-vip-crown-line" },
  { id: "members", label: "Members", icon: "ri-group-line" },
  { id: "analytics", label: "Analytics", icon: "ri-bar-chart-line" },
];

function GymsPageInner() {
  const params = useParams();
  const gymIdFromParams = params?.gymId;
  const [selectedGymId, setSelectedGymId] = useState<string>();
  const [activeSection, setActiveSection] = useState<string>("overview");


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

  // Default selection
  useEffect(() => {
    if (gymIdFromParams) {
      // Convert possible array to string
      const gymId = Array.isArray(gymIdFromParams) ? gymIdFromParams[0] : gymIdFromParams;
      setSelectedGymId(gymId);
    }
  }, [gymIdFromParams]);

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

  // Map your gyms into the switcher’s expected shape (fallbacks are safe)
  const switcherGyms = gyms.map((g: any) => ({
    id: g.id,
    name: g.name,
    thumbnail: g.logoUrl || undefined,
    status: g.status,
    location: g.address || "Location not set",
    memberCount: g._count?.userRoles || 0,
    isCurrentlyOpen: isOpenNow(g.workingHours),
  }));

  // Calculate completion data for the selected gym
  const completionData = gym ? calculateOverallCompletion(gym) : null;
  
  // Map sections to their completion status
  const getSectionCompletion = (sectionId: string) => {
    if (!completionData) return null;
    
    const sectionMap: Record<string, string> = {
      info: "Basic Information",
      schedule: "Working Hours", 
      gallery: "Branding"
    };
    
    const sectionName = sectionMap[sectionId];
    if (!sectionName) return null;
    
    return completionData.sections.find(s => s.name === sectionName);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top bar with gym switcher + quick actions */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center"
      >
        <div className="flex items-center gap-4">
          <GymSwitcher
            switcherGyms={switcherGyms}
            selectedGymId={selectedGymId}
            onGymChange={setSelectedGymId}
          />
          <div className="hidden h-8 w-px bg-gray-700 sm:block" />
          <GymQuickActions gymId={selectedGymId} />
        </div>
      </motion.div>

      {/* Branded admin header for the selected gym */}
      <GymHeader gymId={selectedGymId} />

      {/* Profile completion status banner */}
      {completionData && completionData.overallPercentage < 100 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-500/20 p-2">
                <i className="ri-information-line text-blue-400" />
              </div>
              <div>
                <h3 className="font-medium text-blue-400">
                  Complete Your Profile ({completionData.overallPercentage}%)
                </h3>
                <p className="text-sm text-gray-300">
                  {completionData.totalSections - completionData.completedSections} sections remaining to maximize your gym's visibility
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => setActiveSection("overview")}
              className="bg-blue-600 hover:bg-blue-700"
            >
              View Progress
            </Button>
          </div>
        </motion.div>
      )}

      {/* Section navigation */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="rounded-xl border border-gray-800/50 bg-gray-900 p-2 backdrop-blur-xl"
      >
        <div className="flex justify-between gap-2">
          {sections.map((s) => (
            <motion.button
              key={s.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveSection(s.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                activeSection === s.id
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
                    <div className={`ml-1 h-2 w-2 rounded-full ${
                      completion.isCompleted ? 'bg-green-400' : 'bg-yellow-400'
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
              <ProfileCompletionDashboard 
                gymId={selectedGymId} 
                onSectionNavigate={(sectionId) => {
                  // Map completion sections to actual navigation sections
                  const sectionMap: Record<string, string> = {
                    description: "info",
                    hours: "schedule", 
                    amenities: "info",
                    branding: "gallery"
                  };
                  const targetSection = sectionMap[sectionId] || sectionId;
                  setActiveSection(targetSection);
                }}
              />
              <BridgeManagement gymId={selectedGymId} />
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
            <GymAmenities gymId={selectedGymId} showCompletionIndicator />
          </div>
        )}
        {activeSection === "gallery" && (
          <GymImageGallery gymId={selectedGymId} showCompletionIndicator />
        )}
        {activeSection === "schedule" && (
          <GymWorkingHours gymId={selectedGymId} expanded showCompletionIndicator />
        )}
        {activeSection === "staff" && <GymStaff gymId={selectedGymId} />}
        {activeSection === "plans" && <GymPlans gymId={selectedGymId} />}
        {activeSection === "members" && <GymMembers gymId={selectedGymId} />}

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

function GymsPage() {
  return (
    <ErrorBoundary>
      <GymsPageInner />
    </ErrorBoundary>
  );
}

export default GymsPage;
