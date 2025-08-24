import { CheckCircle, XCircle, Pause, AlertTriangle } from "lucide-react";
import { GymStatus } from "@prisma/client";

export const statusConfig = {
  [GymStatus.PENDING_APPROVAL]: {
    label: "Pending",
    badgeClass: "border-yellow-300 text-yellow-300",
    icon: AlertTriangle,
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
  [GymStatus.CLOSED]: {
    label: "Closed",
    badgeClass: "border-zinc-400 text-zinc-400",
    icon: XCircle,
  },
} as const;

export type StatusKey = keyof typeof statusConfig;
