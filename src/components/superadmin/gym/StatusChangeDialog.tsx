import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { statusConfig } from "./statusConfig";
import { Gym } from "@/types/types";
import { GymStatus } from "@prisma/client";

export function StatusChangeDialog({
  open,
  gym,
  newStatus,
  onClose,
  onConfirm,
  loading,
}: {
  open: boolean;
  gym: Gym | null;
  newStatus: GymStatus | null;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
}) {
  const label = newStatus ? statusConfig[newStatus].label : "";
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="text-white">
        <DialogHeader>
          <DialogTitle>Confirm Status Change</DialogTitle>
          <DialogDescription>
            Are you sure you want to change the status of “{gym?.name}” to{" "}
            <span className="font-medium">{label}</span>?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={loading}>
            {loading ? "Updating..." : "Confirm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
