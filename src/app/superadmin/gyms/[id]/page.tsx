"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { AmenityObject } from "@/server/utils/amenities-parser";
import { api } from "@/trpc/provider";
import { GymStatus } from "@prisma/client";
import {
  AlertCircle,
  AlertCircleIcon,
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle,
  Clock,
  Globe,
  Mail,
  MapPin,
  Pause,
  Phone,
  Star,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import React, { useState } from "react";
import { toast } from "sonner";
// import { parseWorkingHours } from "@/lib/working-hours-utils"; // optional

type StatusConfig = Record<
  GymStatus,
  {
    label: string;
    color: string;
    icon: React.ComponentType<{ className?: string }>;
  }
>;

const statusConfig: StatusConfig = {
  [GymStatus.PENDING_APPROVAL]: {
    label: "Pending Approval",
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    icon: AlertTriangle,
  },
  [GymStatus.ON_TRIAL]: {
    label: "On Trial",
    color: "bg-blue-100 text-blue-800 border-blue-200",
    icon: Clock,
  },
  [GymStatus.ACTIVE]: {
    label: "Active",
    color: "bg-green-100 text-green-800 border-green-200",
    icon: CheckCircle,
  },
  [GymStatus.SUSPENDED]: {
    label: "Suspended",
    color: "bg-red-100 text-red-800 border-red-200",
    icon: Pause,
  },
  [GymStatus.EXPIRED]: {
    label: "Expired",
    color: "bg-orange-100 text-orange-800 border-orange-200",
    icon: AlertCircleIcon,
  },
  [GymStatus.CLOSED]: {
    label: "Closed",
    color: "bg-gray-100 text-gray-800 border-gray-200",
    icon: XCircle,
  },
};

export default function SuperAdminGymDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const gymId = (params?.id as string) ?? "";

  const [statusChangeDialog, setStatusChangeDialog] = useState<{
    open: boolean;
    newStatus: GymStatus | null;
  }>({ open: false, newStatus: null });

  // Get gym details
  const {
    data: gymResponse,
    isLoading: loadingGym,
    error: errorGym,
    refetch: refetchGym,
  } = api.superAdmin.gyms.getGymDetails.useQuery(
    { gymId },
    { enabled: Boolean(gymId) }
  );

  // Update gym status mutation
  const updateGymStatusMutation =
    api.superAdmin.gyms.updateGymStatus.useMutation({
      onSuccess: () => {
        toast.success("Gym status updated successfully");
        refetchGym();
        setStatusChangeDialog({ open: false, newStatus: null });
      },
      onError: (error) => {
        toast.error(`Failed to update gym status: ${error.message}`);
      },
    });

  const gym = gymResponse?.data;

  const handleStatusChange = (newStatus: GymStatus) => {
    setStatusChangeDialog({
      open: true,
      newStatus,
    });
  };

  const confirmStatusChange = () => {
    if (!statusChangeDialog.newStatus) return;
    updateGymStatusMutation.mutate({
      gymId,
      status: statusChangeDialog.newStatus,
    });
  };

  const getStatusActions = () => {
    if (!gym) return [];
    const actions: React.ReactNode[] = [];

    if (gym.gym.status === GymStatus.PENDING_APPROVAL) {
      actions.push(
        <Button
          key="approve"
          onClick={() => handleStatusChange(GymStatus.ACTIVE)}
          className="bg-green-600 hover:bg-green-700"
        >
          <CheckCircle className="h-4 w-4 mr-2" />
          Approve Gym
        </Button>
      );
      actions.push(
        <Button
          key="reject"
          variant="destructive"
          onClick={() => handleStatusChange(GymStatus.CLOSED)}
        >
          <XCircle className="h-4 w-4 mr-2" />
          Reject
        </Button>
      );
    }

    if (gym.gym.status === GymStatus.ACTIVE) {
      actions.push(
        <Button
          key="suspend"
          variant="destructive"
          onClick={() => handleStatusChange(GymStatus.SUSPENDED)}
        >
          <Pause className="h-4 w-4 mr-2" />
          Suspend Gym
        </Button>
      );
    }

    if (gym.gym.status === GymStatus.SUSPENDED) {
      actions.push(
        <Button
          key="activate"
          onClick={() => handleStatusChange(GymStatus.ACTIVE)}
          className="bg-green-600 hover:bg-green-700"
        >
          <CheckCircle className="h-4 w-4 mr-2" />
          Reactivate
        </Button>
      );
    }

    return actions;
  };

  if (loadingGym) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-[300px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-[400px]" />
          <Skeleton className="h-[400px]" />
        </div>
      </div>
    );
  }

  if (errorGym || !gym) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-red-800 font-medium">Error Loading Gym</h3>
          <p className="text-red-600 text-sm mt-1">
            {errorGym?.message || "Gym not found"}
          </p>
          <div className="flex gap-2 mt-4">
            <Button onClick={() => refetchGym()} variant="outline" size="sm">
              Try Again
            </Button>
            <Button onClick={() => router.back()} variant="outline" size="sm">
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const statusInfo = statusConfig[gym.gym.status];
  const StatusIcon = statusInfo.icon;

  // Safely parse working hours if string/JSON
  const parsedHours: Array<{
    day: string;
    isOpen: boolean;
    openTime?: string;
    closeTime?: string;
  }> = (() => {
    const raw = gym.gym.workingHours;
    try {
      if (!raw) return [];
      if (typeof raw === "string") return JSON.parse(raw);
      if (Array.isArray(raw)) return raw as any[];
      // if it's Prisma Json object form
      return (raw as unknown as any[]) ?? [];
    } catch {
      return [];
    }
  })();

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4 shadow-xl p-4 rounded-lg bg-white">
        <Button variant="outline" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">
              {gym.gym.name}
            </h1>
            <Badge
              variant="outline"
              className={`${statusInfo.color} border text-sm`}
            >
              <StatusIcon className="h-3 w-3 mr-1" />
              {statusInfo.label}
            </Badge>
          </div>
          <p className="mt-1 text-black">Gym ID: {gym.gym.id}</p>
        </div>
        <div className="flex gap-2">{getStatusActions()}</div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Basic Information */}
        <Card className="shadow-lg bg-white rounded-lg text-black">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 mt-1" />
                <div>
                  <p className="font-medium">Address</p>
                  <p className="text-sm">{gym.gym.address}</p>
                </div>
              </div>

              {gym.gym.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 mt-1" />
                  <div>
                    <p className="font-medium">Phone</p>
                    <p className="text-sm">{gym.gym.phone}</p>
                  </div>
                </div>
              )}

              {gym.gym.email && (
                <div className="flex items-start gap-3">
                  <Mail className="h-4 w-4 mt-1 text-black" />
                  <div>
                    <p className="font-medium">Email</p>
                    <p className="text-sm text-black">{gym.gym.email}</p>
                  </div>
                </div>
              )}

              {gym.gym.website && (
                <div className="flex items-start gap-3">
                  <Globe className="h-4 w-4 mt-1 text-black" />
                  <div>
                    <p className="font-medium">Website</p>
                    <a
                      href={gym.gym.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      {gym.gym.website}
                    </a>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <Calendar className="h-4 w-4 mt-1 text-black" />
                <div>
                  <p className="font-medium">Created</p>
                  <p className="text-sm text-black">
                    {new Date(gym.gym.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>
            </div>

            {gym.gym.description && (
              <>
                <Separator />
                <div>
                  <p className="font-medium mb-2">Description</p>
                  <p className="text-sm text-black">{gym.gym.description}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Owner & Admin Information */}
        <Card className="shadow-lg bg-white rounded-lg text-black">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-medium mb-2 flex items-center gap-2">
                <UserCheck className="h-4 w-4" />
                Owner/Creator
              </p>
              <div className="bg-muted/50 p-3 rounded-lg">
                <p className="font-medium">
                  {gym.gym.creator?.user?.name || "No Name"}
                </p>
                <p className="text-sm text-black">
                  {gym.gym.creator?.user?.email}
                </p>
              </div>
            </div>

            {gym.gym.admins && gym.gym.admins.length > 0 && (
              <div>
                <p className="font-medium mb-2 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Administrators ({gym.gym.admins.length})
                </p>
                <div className="space-y-2">
                  {gym.gym.admins.map((admin: any, index: number) => (
                    <div key={index} className="bg-muted/50 p-3 rounded-lg">
                      <p className="font-medium">
                        {admin.user?.name || "No Name"}
                      </p>
                      <p className="text-sm text-black">{admin.user?.email}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold">
                  {gym.gym._count?.userRoles || 0}
                </p>
                <p className="text-sm text-black">Total Members</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">
                  {gym.gym._count?.classes || 0}
                </p>
                <p className="text-sm text-black">Active Classes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Working Hours */}
        {parsedHours.length > 0 && (
          <Card className="lg:col-span-2 shadow-xl bg-white rounded-lg text-black">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Working Hours
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
                {parsedHours.map((hours) => (
                  <div
                    key={hours.day}
                    className="flex flex-col p-3 border rounded-lg"
                  >
                    <p className="font-medium text-sm">{hours.day}</p>
                    {hours.isOpen ? (
                      <p className="text-sm text-black">
                        {hours.openTime} - {hours.closeTime}
                      </p>
                    ) : (
                      <p className="text-sm text-red-600">Closed</p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Amenities */}
        {gym.gym.amenities &&
          gym.gym.amenities.length > 0 && (
            <Card className="lg:col-span-2 shadow-xl bg-white rounded-lg text-black">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5" />
                  Amenities (
                  {gym.gym.amenities.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                  {gym.gym.amenities.map(
                    (amenity: string | AmenityObject, index: number) => (
                      <div
                        key={`amenity-${index}`}
                        className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg"
                      >
                        <Star className="h-4 w-4 text-yellow-500" />
                        <span className="text-sm">
                          {typeof amenity === 'string' ? amenity : amenity.name}
                        </span>
                      </div>
                    )
                  )}
                </div>
              </CardContent>
            </Card>
          )}
      </div>

      {/* Status Change Confirmation Dialog */}
      <Dialog
        open={statusChangeDialog.open}
        onOpenChange={(open) =>
          !open && setStatusChangeDialog({ open: false, newStatus: null })
        }
      >
        {/* use default dialog text colors to avoid white-on-white */}
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Status Change</DialogTitle>
            <DialogDescription>
              Are you sure you want to change the status of "{gym.gym.name}" to{" "}
              <span className="font-medium">
                {statusChangeDialog.newStatus &&
                  statusConfig[statusChangeDialog.newStatus]?.label}
              </span>
              ?
              {statusChangeDialog.newStatus === GymStatus.SUSPENDED && (
                <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-900">
                  This will temporarily disable the gym and prevent new
                  registrations.
                </div>
              )}
              {statusChangeDialog.newStatus === GymStatus.CLOSED && (
                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-900">
                  This will permanently close the gym and cancel all active
                  subscriptions.
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                setStatusChangeDialog({ open: false, newStatus: null })
              }
            >
              Cancel
            </Button>
            <Button
              onClick={confirmStatusChange}
              disabled={updateGymStatusMutation.isPending}
              variant={
                statusChangeDialog.newStatus === GymStatus.ACTIVE
                  ? "default"
                  : "destructive"
              }
            >
              {updateGymStatusMutation.isPending ? "Updating..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
