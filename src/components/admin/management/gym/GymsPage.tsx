// src/app/gym/page.tsx
"use client";

import React, { useState, useEffect } from "react";

import Link from "next/link";

import InlineLoader from "@/components/ui/InlineLoader";
import { ErrorBoundary } from "./ErrorBoundary";
import { ErrorDisplay } from "./ErrorDisplay";
import { GymHeader } from "./GymHeader";
import { GymSelector } from "./GymSelector";
import { GymBasicInfo } from "./GymBasicInfo";
import { GymContactInfo } from "./GymContactInfo";
import { GymAmenities } from "./GymAmenities";
import { GymPlans } from "./GymPlans";
import { GymQuickStats } from "./GymQuickStats";
import { GymGallery } from "./GymGallery";
import { GymQuickActions } from "./GymQuickActions";
import { GymCreationInfo } from "./GymCreationInfo";
import { api } from "@/trpc";
import { GymStatus } from "@/types/types";

const WrappedGymsPage: React.FC = () => (
  <ErrorBoundary>
    <GymsPage />
  </ErrorBoundary>
);

const GymsPage: React.FC = () => {
  const [selectedGymId, setSelectedGymId] = useState<string>();
  const [mounted, setMounted] = useState(false);

  // 1) Fetch my gyms
  const {
    data: myGymsResp,
    isLoading: loadingGyms,
    error: errGyms,
  } = api.gym.my.getMyGyms.useQuery();
  const gyms = myGymsResp?.data ?? [];

  // 2) Fetch selected gym details
  const {
    data: gymResp,
    isLoading: loadingGym,
    error: errGym,
  } = api.gym.byId.getGymById.useQuery(
    { id: selectedGymId! },
    { enabled: Boolean(selectedGymId) }
  );
  const gym = gymResp?.data;

  // 3) Auto-select first gym on mount
  useEffect(() => {
    if (gyms.length && !selectedGymId) {
      setSelectedGymId(gyms[0].id);
    }
    setMounted(true);
  }, [gyms, selectedGymId]);

  // --- Loading & Errors ---
  if (loadingGyms) return <InlineLoader />;
  if (errGyms || !myGymsResp?.success) {
    return (
      <ErrorDisplay
        error={errGyms ?? "Failed to load gyms"}
        onRetry={() => window.location.reload()}
      />
    );
  }

  // --- No gyms yet ---
  if (gyms.length === 0) {
    return (
      <div className="bg-gray-50 border-dashed border-2 border-gray-200 rounded-lg p-12 text-center">
        <p className="text-gray-600 mb-6">You have no gyms yet.</p>
        <Link
          href="/gym/register"
          className="bg-red-600 text-white px-6 py-2 rounded-lg"
        >
          Create Your First Gym
        </Link>
      </div>
    );
  }

  // --- Selected gym loading & error ---
  if (loadingGym) return <InlineLoader />;
  if (errGym || !gym) {
    return (
      <ErrorDisplay
        error={errGym ?? "Failed to load gym"}
        onRetry={() => setSelectedGymId(gyms[0].id)}
      />
    );
  }

  // --- Render page ---
  return (
    <div
      className={`space-y-6 transition-opacity duration-500 ${
        mounted ? "opacity-100" : "opacity-0"
      }`}
    >
      <GymHeader
        gyms={gyms}
        selectedGymId={selectedGymId}
        setSelectedGymId={setSelectedGymId}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          <GymBasicInfo
            name={gym.name}
            status={gym.status as GymStatus}
            description={gym.description ?? undefined}
          />

          <GymContactInfo
            address={gym.address}
            phone={gym.phone ?? undefined}
            email={gym.email ?? undefined}
            website={gym.website ?? undefined}
            workingHours={gym.workingHours ?? []}
          />

          <GymAmenities amenities={gym.amenities ?? []} />

          {/* renamed from GymPlan → plans */}
          <GymPlans plans={gym.plans ?? []} />
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          <GymQuickStats
            members={gym.userRoles?.length ?? 0}
            classes={gym._count?.classes ?? 0}
            plans={gym.plans?.length ?? 0}
          />

          {/* only if there are images */}
          {gym.images?.length > 0 && (
            <GymGallery
              images={gym.images.map(
                ({
                  id,
                  url,
                  caption,
                }: {
                  id: string;
                  url: string;
                  caption?: string;
                }) => ({
                  id,
                  url,
                  caption: caption ?? undefined,
                })
              )}
            />
          )}

          <GymQuickActions gymId={gym.id} />

          <GymCreationInfo
            createdAt={gym.createdAt.toISOString()}
            updatedAt={gym.updatedAt.toISOString()}
            slug={gym.slug}
          />
        </div>
      </div>
    </div>
  );
};

export default WrappedGymsPage;
