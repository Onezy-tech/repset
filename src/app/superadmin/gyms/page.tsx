"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useGyms } from "@/hooks/useGyms";
import { api } from "@/trpc/provider";
import { Gym } from "@/types/types";
import { GymStatus } from "@prisma/client";
import { Building2 } from "lucide-react";
import { Filters, FiltersBar } from "@/components/superadmin/gym/FiltersBar";
import { StatsGrid } from "@/components/superadmin/gym/StatsGrid";
import { GymTable } from "@/components/superadmin/gym/GymTable";
import { PaginationBar } from "@/components/superadmin/gym/PaginationBar";
import { StatusChangeDialog } from "@/components/superadmin/gym/StatusChangeDialog";

export default function GymsPage() {
  const router = useRouter();

  const [filters, setFilters] = useState<Filters>({
    search: "",
    status: "all",
  });
  const [page, setPage] = useState(1);
  const limit = 10;

  const { gyms, pagination, stats, isLoading, error, refetch } = useGyms({
    page,
    limit,
    search: filters.search,
    status: filters.status,
  });

  // dialog state
  const [statusDialog, setStatusDialog] = useState<{
    open: boolean;
    gym: Gym | null;
    newStatus: GymStatus | null;
  }>({ open: false, gym: null, newStatus: null });

  // status mutation
  const updateStatus = api.superAdmin.gyms.updateGymStatus.useMutation({
    onSuccess: () => {
      toast.success("Gym status updated successfully");
      refetch();
      setStatusDialog({ open: false, gym: null, newStatus: null });
    },
    onError: (e) => toast.error(`Failed to update gym status: ${e.message}`),
  });

  const openStatusDialog = (gym: Gym) => {
    // we pass gym with next status from RowActions; just read it
    setStatusDialog({ open: true, gym, newStatus: gym.status as GymStatus });
  };

  const confirmStatusChange = () => {
    if (!statusDialog.gym || !statusDialog.newStatus) return;
    updateStatus.mutate({
      gymId: statusDialog.gym.id,
      status: statusDialog.newStatus,
    });
  };

  if (error) {
    return (
      <div className="p-6">
        <div
          className="rounded-lg p-4"
          style={{
            backgroundColor: "#3b0d0d",
            border: "1px solid #7f1d1d",
            color: "#fff",
          }}
        >
          <h3 className="font-medium">Error Loading Gyms</h3>
          <p className="text-sm mt-1 opacity-90">
            {error.message || "Failed to load gyms"}
          </p>
          <button
            onClick={() => refetch()}
            className="mt-2 rounded border px-3 py-1 text-sm"
            style={{ borderColor: "var(--border)" }}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between p-4 rounded-lg shadow-lg bg-white">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gym Management</h1>
          <p style={{ color: "var(--primary)" }}>
            Manage and monitor all registered gyms on the platform
          </p>
        </div>
      </div>

      {/* Stats */}
      <StatsGrid stats={stats} />

      {/* Filters */}
      <Card className="shadow-lg bg-white rounded-lg">
        <CardHeader>
          <FiltersBar
            value={filters}
            onChange={(v) => {
              setFilters(v);
              setPage(1);
            }}
          />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-12 w-12 rounded" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-[250px]" />
                    <Skeleton className="h-4 w-[200px]" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : gyms.length > 0 ? (
            <>
              <GymTable
                gyms={gyms}
                onView={(id) => router.push(`/superadmin/gyms/${id}`)}
                onChangeStatus={(gym) => openStatusDialog(gym)}
              />

              {pagination && pagination.totalPages > 1 && (
                <PaginationBar
                  page={pagination.page}
                  limit={pagination.limit}
                  total={pagination.total}
                  totalPages={pagination.totalPages}
                  hasPrev={pagination.hasPrev}
                  hasNext={pagination.hasNext}
                  onPrev={() => setPage((p) => Math.max(1, p - 1))}
                  onNext={() => setPage((p) => p + 1)}
                />
              )}
            </>
          ) : (
            <div className="text-center py-8">
              <Building2 className="h-12 w-12 opacity-60 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No gyms found</h3>
              <p className="opacity-80">
                {filters.search || filters.status !== "all"
                  ? "Try adjusting your search or filters"
                  : "No gyms have been registered yet"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status dialog */}
      <StatusChangeDialog
        open={statusDialog.open}
        gym={statusDialog.gym}
        newStatus={statusDialog.newStatus}
        onClose={() =>
          setStatusDialog({ open: false, gym: null, newStatus: null })
        }
        onConfirm={confirmStatusChange}
        loading={updateStatus.isPending}
      />
    </div>
  );
}
