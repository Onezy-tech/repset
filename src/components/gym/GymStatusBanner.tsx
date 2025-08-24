"use client";

import { AlertCircle, CheckCircle, XCircle, Shield } from "lucide-react";
import { GymStatus } from "@prisma/client";
import { Alert, AlertDescription } from "../ui/alert";

interface GymStatusBannerProps {
  status: GymStatus;
  gymName?: string;
  className?: string;
}

export function GymStatusBanner({ status, gymName, className }: GymStatusBannerProps) {
  const getStatusConfig = (status: GymStatus) => {
    switch (status) {
      case GymStatus.ACTIVE:
        return {
          icon: CheckCircle,
          variant: "default" as const,
          title: "Active Gym",
          description: "This gym is fully operational and accessible.",
          className: "border-green-200 bg-green-50 text-green-800",
        };
      case GymStatus.PENDING_APPROVAL:
        return {
          icon: AlertCircle,
          variant: "destructive" as const,
          title: "Pending Approval",
          description: "This gym is awaiting approval and is not yet accessible.",
          className: "border-yellow-200 bg-yellow-50 text-yellow-800",
        };
      case GymStatus.SUSPENDED:
        return {
          icon: Shield,
          variant: "destructive" as const,
          title: "Temporarily Suspended",
          description: "This gym is temporarily suspended and not accessible.",
          className: "border-orange-200 bg-orange-50 text-orange-800",
        };
      case GymStatus.CLOSED:
        return {
          icon: XCircle,
          variant: "destructive" as const,
          title: "Permanently Closed",
          description: "This gym is permanently closed and no longer operating.",
          className: "border-red-200 bg-red-50 text-red-800",
        };
      default:
        return {
          icon: AlertCircle,
          variant: "destructive" as const,
          title: "Unknown Status",
          description: "The gym status is unknown.",
          className: "border-gray-200 bg-gray-50 text-gray-800",
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  // Don't show banner for active gyms unless explicitly requested
  if (status === GymStatus.ACTIVE) {
    return null;
  }

  return (
    <Alert className={`${config.className} ${className}`}>
      <Icon className="h-4 w-4" />
      <AlertDescription>
        <div className="font-medium">{config.title}</div>
        <div className="text-sm mt-1">
          {gymName && (
            <span className="font-medium">{gymName}: </span>
          )}
          {config.description}
        </div>
      </AlertDescription>
    </Alert>
  );
}