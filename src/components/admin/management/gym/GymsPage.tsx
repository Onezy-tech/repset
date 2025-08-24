// src/app/gym/page.tsx
"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import InlineLoader from "@/components/ui/InlineLoader";
import { ErrorBoundary } from "./ErrorBoundary";
import { ErrorDisplay } from "./ErrorDisplay";
import { GymHeader } from "./GymHeader";
import { GymQuickStats } from "./GymQuickStats";
import { GymQuickActions } from "./GymQuickActions";
import { GymDetailsCard } from "./GymDetailsCard";
import { GymWorkingHours } from "./GymWorkingHours";
import { GymAmenities } from "./GymAmenities";
import { GymPlans } from "./GymPlans";
import { GymGallery } from "./GymGallery";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { api } from "@/trpc";
import { GymRole } from "@/types/types";
import { GymStatus } from "@prisma/client";
import { GymAdmins } from "./GymAdmins";
import { GymTrainers } from "./GymTrainers";
import { GymMembersOverview } from "./GymMembersOverview";
import { GymClasses } from "./GymClasses";
import { ContactSupport } from "./ContactSupport";

const WrappedGymsPage: React.FC = () => (
  <ErrorBoundary>
    <GymsPage />
  </ErrorBoundary>
);

const GymsPage: React.FC = () => {
  const [selectedGymId, setSelectedGymId] = useState<string>();
  const [mounted, setMounted] = useState(false);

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

  const members =
    gym?.userRoles?.filter((userRole: any) => userRole.role === "MEMBER") ?? [];
  const staff =
    gym?.userRoles?.filter((userRole: any) => userRole.role === "STAFF") ?? [];
  const admins =
    gym?.userRoles?.filter((userRole: any) => userRole.role === "ADMIN") ?? [];

  useEffect(() => {
    if (gyms.length && !selectedGymId) setSelectedGymId(gyms[0].id);
    setMounted(true);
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
      <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg p-12 text-center">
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
  if (loadingGym) return <InlineLoader />;
  if (errGym || !gym) {
    return (
      <ErrorDisplay
        error={errGym ?? "Failed to load gym"}
        onRetry={() => setSelectedGymId(gyms[0].id)}
      />
    );
  }

  return (
    <div
      className={`min-h-screen transition-opacity duration-500 ${
        mounted ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="p-6 space-y-8 mx-auto">
        <GymHeader
          gyms={gyms}
          selectedGym={gym}
          selectedGymId={selectedGymId}
          setSelectedGymId={setSelectedGymId}
        />

        <div className="grid lg:grid-cols-4 gap-8 mt-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            <Tabs defaultValue="overview">
              <TabsList className="grid grid-cols-4 w-full">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="management">Management</TabsTrigger>
                <TabsTrigger value="members">Members</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6 mt-6">
                <div className="grid gap-6 lg:grid-cols-2">
                  <GymDetailsCard gym={gym} />
                  <GymPlans plans={gym.GymPlan ?? []} />
                </div>
                <div className="space-y-6">
                  <GymAmenities amenities={gym.amenities ?? []} />
                  <GymWorkingHours workingHours={gym.workingHours ?? []} />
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
                </div>
              </TabsContent>

              <TabsContent value="management" className="space-y-6 mt-6">
                <GymAdmins creator={gym.creator} admins={gym.admins} />
                <GymTrainers userRoles={gym.userRoles ?? []} />
              </TabsContent>

              <TabsContent value="members" className="space-y-6 mt-6">
                <GymMembersOverview
                  gymId={gym.id}
                  userRoles={gym.userRoles ?? []}
                  totalCount={gym._count.userRoles}
                />
              </TabsContent>

              <TabsContent value="activity" className="space-y-6 mt-6">
                <GymClasses classes={gym.classes} />
              </TabsContent>
            </Tabs>
          </div>
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <GymQuickStats
              members={members.length}
              activeMembers={members.length}
              staff={staff.length}
              admins={admins.length}
              classes={gym._count?.classes ?? 0}
              plans={gym.GymPlan?.length ?? 0}
            />
            <GymQuickActions gymId={gym.id} />
            <ContactSupport />
          </div>
        </div>
      </div>
    </div>
  );
};

export default WrappedGymsPage;
