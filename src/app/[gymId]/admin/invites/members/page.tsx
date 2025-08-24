// app/admin/[id]/management/members/invites/page.tsx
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
import { UserPlus, Trash2, Eye, CreditCard, Calendar, User, CheckCircle, Clock, XCircle, AlertCircle } from "lucide-react";
import InlineLoader from "@/components/ui/InlineLoader";
import { format } from "date-fns";

export default function MemberInvitesPage() {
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
  } = api.gym.memberInvites.getInvites.useQuery({ gymId });

  const deleteInvite = api.gym.memberInvites.deleteInvite.useMutation({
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
    <Card className="rounded-xl shadow-lg bg-white overflow-hidden p-0 pb-4 m-4">
      <CardHeader className="bg-gray-800 text-white flex items-center justify-between p-4">
        <CardTitle className="text-lg">Member Invites</CardTitle>
        <Button asChild variant="default" size="sm">
          <Link href={`/${gymId}/admin/management/members/add`}>
            <UserPlus className="mr-2 h-4 w-4" />
            Invite Member
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {/* Summary Stats */}
        {invites.length > 0 && (
          <div className="border-b bg-gray-50 p-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {invites.length}
                </div>
                <div className="text-sm text-gray-600">Total Invites</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {invites.filter(invite => !!(invite.createdUserId || invite.createdSubscriptionId)).length}
                </div>
                <div className="text-sm text-gray-600">Pre-populated</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {invites.filter(invite => invite.inviteStatus === "ACCEPTED").length}
                </div>
                <div className="text-sm text-gray-600">Accepted</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {invites.filter(invite => invite.inviteStatus === "PENDING").length}
                </div>
                <div className="text-sm text-gray-600">Pending</div>
              </div>
            </div>
          </div>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Subscription</TableHead>
              <TableHead>Payment</TableHead>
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

              // Check if this is a pre-populated invite
              const isPrePopulated = !!(invite.createdUserId || invite.createdSubscriptionId || invite.createdPaymentId);
              
              // Get subscription info
              const subscriptionInfo = invite.createdSubscription ? {
                planName: invite.createdSubscription.plan?.name || "Unknown Plan",
                status: invite.createdSubscription.status,
                startDate: invite.createdSubscription.startDate,
                endDate: invite.createdSubscription.currentPeriodEnd,
              } : null;

              // Get payment info
              const paymentInfo = invite.createdPayment ? {
                amount: invite.createdPayment.amount,
                currency: invite.createdPayment.currency,
                status: invite.createdPayment.status,
                method: (invite.createdPayment.metadata as any)?.paymentMethod || "Unknown",
                date: invite.createdPayment.createdAt,
              } : null;

              return (
                <TableRow key={invite.id} className="text-black">
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <span>{invite.name}</span>
                      {isPrePopulated && (
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Pre-created
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{invite.email}</TableCell>
                  <TableCell>{invite.phone || "N/A"}</TableCell>
                  <TableCell>
                    <Badge className="text-black" variant="outline">
                      {invite.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-1">
                      {isPrePopulated ? (
                        <>
                          <User className="h-4 w-4 text-green-600" />
                          <span className="text-sm text-green-700">Pre-populated</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-4 w-4 text-gray-500" />
                          <span className="text-sm text-gray-600">Standard</span>
                        </>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {subscriptionInfo ? (
                      <div className="space-y-1">
                        <div className="flex items-center space-x-1">
                          <Badge 
                            variant={subscriptionInfo.status === "ACTIVE" ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {subscriptionInfo.status}
                          </Badge>
                        </div>
                        <div className="text-xs text-gray-600">
                          {subscriptionInfo.planName}
                        </div>
                        <div className="text-xs text-gray-500">
                          {subscriptionInfo.startDate && format(new Date(subscriptionInfo.startDate), "MMM dd, yyyy")}
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {paymentInfo ? (
                      <div className="space-y-1">
                        <div className="flex items-center space-x-1">
                          <CreditCard className="h-3 w-3 text-green-600" />
                          <Badge 
                            variant={paymentInfo.status === "CAPTURED" ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {paymentInfo.status}
                          </Badge>
                        </div>
                        <div className="text-xs text-gray-600">
                          {paymentInfo.currency} {paymentInfo.amount}
                        </div>
                        <div className="text-xs text-gray-500">
                          {paymentInfo.method}
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">—</span>
                    )}
                  </TableCell>
                  <TableCell>{invitedBy}</TableCell>
                  <TableCell>{sentAt}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-1">
                      {invite.inviteStatus === "ACCEPTED" && <CheckCircle className="h-4 w-4 text-green-600" />}
                      {invite.inviteStatus === "PENDING" && <Clock className="h-4 w-4 text-yellow-600" />}
                      {invite.inviteStatus === "EXPIRED" && <XCircle className="h-4 w-4 text-red-600" />}
                      <Badge variant={statusVariant}>{invite.inviteStatus}</Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {isPrePopulated && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // TODO: Implement view details modal
                            toast.info("View details functionality coming soon");
                          }}
                          title="View pre-created records"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(invite.id)}
                        disabled={deleteInvite.isLoading}
                        title="Delete invite"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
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
            <DialogTitle className="text-white">Delete Invite</DialogTitle>
            <DialogDescription>
              {(() => {
                const inviteToDeleteData = invites.find(inv => inv.id === inviteToDelete);
                const isPrePopulated = !!(inviteToDeleteData?.createdUserId || inviteToDeleteData?.createdSubscriptionId);
                
                if (isPrePopulated) {
                  return (
                    <div className="space-y-2">
                      <p>Are you sure you want to delete this pre-populated invite?</p>
                      <div className="rounded-md border border-yellow-200 bg-yellow-50 p-3">
                        <div className="flex items-start space-x-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                          <div className="text-sm text-yellow-800">
                            <p className="font-medium">Warning: Pre-created Records</p>
                            <p className="mt-1">
                              This invite has pre-created member records (user account, subscription, payment). 
                              Deleting this invite will mark these records as inactive but won't remove them completely.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                } else {
                  return "Are you sure you want to delete this invite? This action cannot be undone.";
                }
              })()}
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
