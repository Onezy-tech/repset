import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { GymStatus } from "@prisma/client";
import { statusConfig } from "./statusConfig";

export function StatusBadge({ status }: { status: GymStatus }) {
  const cfg = statusConfig[status];
  const Icon = cfg.icon;
  return (
    <Badge variant="outline" className={cn("gap-1.5 border", cfg.badgeClass)}>
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </Badge>
  );
}
