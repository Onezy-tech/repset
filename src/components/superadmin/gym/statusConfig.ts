import { GymStatus } from "@prisma/client";
import { AlertCircle, AlertTriangle, CheckCircle, Clock, Pause, XCircle } from "lucide-react";

export const statusConfig = {
  [GymStatus.PENDING_APPROVAL]: {
    label: "Pending",
    badgeClass: "border-yellow-300 text-yellow-300",
    icon: AlertTriangle,
  },
  [GymStatus.ON_TRIAL]: {
    label: "On Trial",
    badgeClass: "border-blue-400 text-blue-400",
    icon: Clock,
  },
  [GymStatus.ACTIVE]: {
    label: "Active",
    badgeClass: "border-green-400 text-green-400",
    icon: CheckCircle,
  },
  [GymStatus.SUSPENDED]: {
    label: "Suspended",
    badgeClass: "border-red-400 text-red-400",
    icon: Pause,
  },
  [GymStatus.EXPIRED]: {
    label: "Expired",
    badgeClass: "border-orange-400 text-orange-400",
    icon: AlertCircle,
  },
  [GymStatus.CLOSED]: {
    label: "Closed",
    badgeClass: "border-zinc-400 text-zinc-400",
    icon: XCircle,
  },
} as const;

export type StatusKey = keyof typeof statusConfig;
