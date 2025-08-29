// src/app/gym/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";

import InlineLoader from "@/components/ui/InlineLoader";
import { ErrorBoundary } from "./ErrorBoundary";
import { ErrorDisplay } from "./ErrorDisplay";
import { isOpenNow } from "@/lib/time-utils";

// Reuse existing content cards

// New admin-shell UI from the second snippet

import { api } from "@/trpc";
import {
  GymAmenities,
  GymAttendance,
  GymBasicInfo,
  GymClasses,
  GymHeader,
  GymImageGallery,
  GymInvites,
  GymLocation,
  GymPayments,
  GymPlans,
  GymQuickActions,
  GymSwitcher,
  GymWorkingHours,
} from "./comprehensive";
import { GymDetailsCard } from "./GymDetailsCard";
import { GymAdmins } from "./GymAdmins";
import { GymTrainers } from "./GymTrainers";
import { GymMembersOverview } from "./GymMembersOverview";

const sections = [
  { id: "overview", label: "Overview", icon: "ri-dashboard-line" },
  { id: "info", label: "Basic Info", icon: "ri-information-line" },
  { id: "gallery", label: "Gallery", icon: "ri-image-line" },
  { id: "schedule", label: "Schedule", icon: "ri-calendar-line" },
  { id: "staff", label: "Staff", icon: "ri-team-line" },
  { id: "plans", label: "Plans", icon: "ri-vip-crown-line" },
  { id: "members", label: "Members", icon: "ri-group-line" },
  { id: "analytics", label: "Analytics", icon: "ri-bar-chart-line" },
];

function GymsPageInner() {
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
    if (gyms.length && !selectedGymId) setSelectedGymId(gyms[0].id);
  }, [gyms, selectedGymId]);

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
    thumbnail: g.images?.[0]?.url || "/placeholder-gym.jpg",
    status: g.status,
    location: g.address || "Location not set",
    memberCount: g._count?.userRoles || 0,
    isCurrentlyOpen: isOpenNow(g.workingHours),
  }));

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

      {/* Section navigation */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="rounded-xl border border-gray-800/50 bg-gray-900 p-2 backdrop-blur-xl"
      >
        <div className="flex flex-wrap gap-2">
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
          <div className="grid gap-6 lg:grid-cols-2">
            <GymDetailsCard gym={gym} />
            <GymAmenities gymId={selectedGymId} />
          </div>
        )}

        {activeSection === "gallery" && (
          <div>
            {gym.images?.length ? (
              <GymImageGallery gymId={selectedGymId} />
            ) : (
              <p className="text-sm text-gray-400">No images uploaded yet.</p>
            )}
          </div>
        )}

        {activeSection === "schedule" && <GymWorkingHours gymId={selectedGymId} />}

        {activeSection === "staff" && (
          <div className="space-y-6">
            <GymAdmins creator={gym.creator} admins={gym.admins} />
            <GymTrainers userRoles={gym.userRoles ?? []} />
          </div>
        )}

        {activeSection === "plans" && <GymPlans gymId={selectedGymId} />}

        {activeSection === "members" && (
          <GymMembersOverview
          gymId={selectedGymId}
            userRoles={gym.userRoles ?? []}
            totalCount={gym._count?.userRoles ?? 0}
          />
        )}

        {activeSection === "analytics" && (
          <div className="grid grid-cols-1 gap-6 sm:gap-8 xl:grid-cols-2">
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
