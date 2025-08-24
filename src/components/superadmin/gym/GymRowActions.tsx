"use client";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CheckCircle, Pause, MoreHorizontal } from "lucide-react";
import { Gym } from "@/types/types";
import { GymStatus } from "@prisma/client";

export function GymRowActions({
  gym,
  onChangeStatus,
  className,
}: {
  gym: Gym;
  onChangeStatus: (gym: Gym, next: GymStatus) => void;
  className?: string;
}) {
  const actions: Array<{
    key: string;
    label: string;
    next: GymStatus;
    icon: any;
    cls: string;
  }> = [];

  if (gym.status === GymStatus.PENDING_APPROVAL) {
    actions.push({
      key: "approve",
      label: "Approve",
      next: GymStatus.ACTIVE,
      icon: CheckCircle,
      cls: "text-green-400 border-green-400/40 hover:bg-green-400/10",
    });
  }
  if (gym.status === GymStatus.ACTIVE) {
    actions.push({
      key: "suspend",
      label: "Suspend",
      next: GymStatus.SUSPENDED,
      icon: Pause,
      cls: "text-red-400 border-red-400/40 hover:bg-red-400/10",
    });
  }
  if (gym.status === GymStatus.SUSPENDED) {
    actions.push({
      key: "activate",
      label: "Activate",
      next: GymStatus.ACTIVE,
      icon: CheckCircle,
      cls: "text-green-400 border-green-400/40 hover:bg-green-400/10",
    });
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" className={className}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-44 p-2" align="end">
        <div className="space-y-2">
          {actions.map(({ key, label, next, icon: Icon, cls }) => (
            <Button
              key={key}
              size="sm"
              variant="outline"
              className={cls + " w-full justify-start"}
              onClick={() => onChangeStatus(gym, next)}
            >
              <Icon className="h-4 w-4 mr-2" />
              {label}
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
