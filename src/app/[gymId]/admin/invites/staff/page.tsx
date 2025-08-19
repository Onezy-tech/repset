// app/admin/[id]/management/staffs/invites/page.tsx
"use client";

import React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { UserPlus, Trash2 } from "lucide-react";
import InlineLoader from "@/components/ui/InlineLoader";

export default function StaffInvitePage() {
  const { gymId } = useParams() as { gymId: string };
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [inviteToDelete, setInviteToDelete] = React.useState<string | null>(
    null
  );

  const {
    data: invitesResp,
    isLoading,
    error,
    refetch,
  } = api.gym.staffInvites.getInvites.useQuery({ gymId });

  const deleteInvite = api.gym.staffInvites.deleteInvite.useMutation({
    onSuccess: () => {
      toast.success("Invite deleted successfully");
      refetch();
      setDeleteDialogOpen(false);
      setInviteToDelete(null);
    },
    onError: (err) => {
      toast.error(`Failed to delete invite: ${err.message}`);
    },
  });

  const handleDelete = (inviteId: string) => {
    setInviteToDelete(inviteId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (inviteToDelete) {
      deleteInvite.mutate({ inviteId: inviteToDelete });
    }
  };

  const cancelDelete = () => {
    setDeleteDialogOpen(false);
    setInviteToDelete(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <InlineLoader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 text-center p-8">
        Error loading invites: {error.message}
      </div>
    );
  }

  const invites = invitesResp?.data ?? [];

  return (
    <Card className="rounded-xl shadow-lg bg-white overflow-hidden p-0 pb-4">
      <CardHeader className="bg-gray-800 text-white flex items-center justify-between p-4">
        <CardTitle className="text-lg">Staff Invites</CardTitle>
        <Button asChild variant="default" size="sm">
          <Link href={`/admin/${gymId}/management/staff/add`}>
            <UserPlus className="mr-2 h-4 w-4" />
            Invite Staff
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>Salary</TableHead>
              <TableHead>Invited By</TableHead>
              <TableHead>Sent At</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invites.map((invite) => {
              // Format date with built-in APIs
              const sentAt = invite.createdAt
                ? new Date(invite.createdAt).toLocaleString()
                : "—";

              const startDate = invite.startDate
                ? new Date(invite.startDate).toLocaleDateString()
                : "—";

              const invitedBy =
                invite.invitedByAdminProfile?.user.name ||
                invite.invitedByAdminProfile?.user.email ||
                "—";

              // Choose badge variant
              let statusVariant: "secondary" | "default" | "destructive" =
                "secondary";
              if (invite.inviteStatus === "ACCEPTED") statusVariant = "default";
              else if (invite.inviteStatus !== "PENDING")
                statusVariant = "destructive";

              return (
                <TableRow key={invite.id} className="text-black">
                  <TableCell>{invite.name}</TableCell>
                  <TableCell>{invite.email}</TableCell>
                  <TableCell>{invite.phone || "N/A"}</TableCell>
                  <TableCell>
                    <Badge className="text-black" variant="outline">
                      {invite.role}
                    </Badge>
                  </TableCell>

                  <TableCell>{startDate}</TableCell>
                  <TableCell>
                    {invite.salary ? `₹${invite.salary.toLocaleString()}` : "—"}
                  </TableCell>
                  <TableCell>{invitedBy}</TableCell>
                  <TableCell>{sentAt}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant}>{invite.inviteStatus}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(invite.id)}
                      disabled={deleteInvite.isLoading}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {invites.length === 0 && (
          <div className="text-center p-8 text-gray-500">No invites found.</div>
        )}
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Invite</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this staff invite? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={cancelDelete}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteInvite.isLoading}
            >
              {deleteInvite.isLoading ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
