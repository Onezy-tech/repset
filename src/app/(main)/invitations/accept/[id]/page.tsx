"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { api } from "@/trpc";
import { UserButton, useAuth } from "@clerk/nextjs";
import {
  Building2,
  CheckCircle2,
  Clipboard,
  Loader2,
  UserPlus,
  XCircle,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useMemo } from "react";
import { toast } from "sonner";

type InviteStatus = "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";

const statusConfig: Record<
  InviteStatus,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
  }
> = {
  PENDING: { label: "Pending", variant: "secondary" },
  ACCEPTED: { label: "Accepted", variant: "default" },
  DECLINED: { label: "Declined", variant: "destructive" },
  EXPIRED: { label: "Expired", variant: "outline" },
};

function formatDate(d?: string | Date) {
  if (!d) return "Unknown date";
  const dt = typeof d === "string" ? new Date(d) : d;
  return dt.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Kolkata", // IST timezone
  });
}
function relativeTime(d?: string | Date) {
  if (!d) return "";
  const dt = typeof d === "string" ? new Date(d) : d;
  const diffDays = Math.floor(
    (Date.now() - dt.getTime()) / (24 * 60 * 60 * 1000)
  );
  if (diffDays <= 0) return "today";
  if (diffDays === 1) return "yesterday";
  return `${diffDays} days ago`;
}

export default function InvitationAcceptPage() {
  // ⬇️ All hooks are called every render, in the same order
  const { id: inviteId } = useParams() as { id: string };
  const router = useRouter();
  const { isSignedIn, isLoaded } = useAuth();

  const {
    data: invitationData,
    isLoading: isLoadingDetails,
    error: detailsError,
    refetch,
  } = api.email.invitations.getDetails.useQuery(
    { inviteId },
    { enabled: !!inviteId }
  );

  const acceptMutation = api.email.invitations.accept.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        const successMessage = isStaffInvitation
          ? `Welcome to the team! You've successfully joined ${invite?.gym?.name} as ${role}.`
          : result.message || "Invitation accepted";
        toast.success(successMessage);
        router.push(result.data?.redirectUrl || "/dashboard");
      } else {
        toast.error(result.message || "Failed to accept invitation");
      }
    },
    onError: (error: any) => {
      // Extract user-friendly message from error shape
      const userMessage = error?.shape?.data?.userMessage || error?.data?.userMessage;
      const errorMessage = error?.message || error?.toString();

      // Use the user-friendly message if available, otherwise fall back to pattern matching
      if (userMessage) {
        toast.error(userMessage, { duration: 6000 });
        // Refetch if it's a status-related error
        if (errorMessage?.includes("already been accepted") ||
          errorMessage?.includes("expired") ||
          errorMessage?.includes("cancelled")) {
          refetch();
        }
      } else if (errorMessage?.includes("already been accepted")) {
        const message = isStaffInvitation
          ? "This staff invitation has already been accepted"
          : "This invitation has already been accepted";
        toast.error(message);
        refetch();
      } else if (errorMessage?.includes("expired")) {
        const message = isStaffInvitation
          ? "This staff invitation has expired. Please contact the gym administrator for a new invitation."
          : "This invitation has expired";
        toast.error(message);
        refetch();
      } else if (errorMessage?.includes("cancelled")) {
        const message = isStaffInvitation
          ? "This staff invitation has been cancelled"
          : "This invitation has been cancelled";
        toast.error(message);
        refetch();
      } else if (errorMessage?.includes("different email") || errorMessage?.includes("Email mismatch")) {
        toast.error("This invitation was sent to a different email address. Please sign out and sign in with the correct account.", { duration: 6000 });
      } else if (errorMessage?.includes("linked to a different") || errorMessage?.includes("already in use")) {
        toast.error("You are signed in with the wrong account. Please sign out and sign in with the account that received this invitation.", { duration: 6000 });
      } else {
        const message = isStaffInvitation
          ? "Failed to accept staff invitation. Please try again or contact the gym administrator."
          : "Failed to accept invitation. Please try again.";
        toast.error(errorMessage || message, { duration: 5000 });
      }
    },
  });

  // Don't auto-redirect to sign-in, let users see invitation details first
  // Authentication will be required when they try to accept

  // ⬇️ Plain values derived from data (not hooks)
  const invite = invitationData?.data;
  const status = "PENDING" as InviteStatus; // Default to PENDING since this is an active invitation page
  const canAccept = status === "PENDING";
  const inviter = invite?.inviterName || "Admin";
  const role = (invite?.role || "").toLowerCase();
  const inviteType = invite?.inviteType || "member";
  const isStaffInvitation = inviteType === "staff";

  const createdAtLabel = useMemo(
    () =>
      invite?.createdAt
        ? `${formatDate(invite.createdAt)} • ${relativeTime(invite.createdAt)}`
        : "Unknown date",
    [invite?.createdAt]
  );

  const handleAccept = () => {
    if (!isSignedIn) {
      const message = isStaffInvitation
        ? "Please sign in to join the team"
        : "Please sign in to accept this invitation";
      toast.error(message);
      router.push(
        `/sign-in?redirect_url=${encodeURIComponent(window.location.pathname)}`
      );
      return;
    }
    acceptMutation.mutate({ inviteId });
  };

  const handleDecline = () => {
    if (!isSignedIn) {
      toast.error("Please sign in first");
      router.push(
        `/sign-in?redirect_url=${encodeURIComponent(window.location.pathname)}`
      );
      return;
    }
    const confirmMessage = isStaffInvitation
      ? "Are you sure you want to decline this staff invitation? You won't be able to join the team."
      : "Are you sure you want to decline this invitation?";
    if (window.confirm(confirmMessage)) {
      router.push("/"); // replace with decline mutation when available
    }
  };

  const copyAddress = async () => {
    if (!invite?.gym?.address) return;
    await navigator.clipboard.writeText(invite.gym.address);
    toast.success("Address copied");
  };

  // ⬇️ Single return. Branch inside the JSX (no hook call order changes).
  const isAuthLoading = !isLoaded;
  const isNotFound = !!detailsError || !invitationData?.success || !invite;

  return (
    <div
      className={cn(
        "min-h-screen flex items-center justify-center p-4 bg-background"
      )}
    >
      <Card className="w-full max-w-lg">
        {isAuthLoading || isLoadingDetails ? (
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-6 w-1/3 bg-muted rounded" />
              <div className="h-4 w-1/2 bg-muted rounded" />
              <div className="h-24 w-full bg-muted rounded" />
              <div className="flex gap-3">
                <div className="h-10 w-full bg-muted rounded" />
                <div className="h-10 w-full bg-muted rounded" />
              </div>
            </div>
          </CardContent>
        ) : isNotFound ? (
          <CardContent className="p-8 text-center">
            {detailsError?.message?.includes("already been accepted") ? (
              <>
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Invitation Already Accepted</h2>
                <p className="text-muted-foreground mb-6">
                  This invitation has already been accepted. If you're the invited user, you should already have access to the gym.
                </p>
                <div className="flex justify-center gap-3">
                  <Button onClick={() => router.push("/")}>
                    Go to Dashboard
                  </Button>
                  <Button variant="outline" onClick={() => router.push("/")}>
                    Return Home
                  </Button>
                </div>
              </>
            ) : detailsError?.message?.includes("expired") ? (
              <>
                <XCircle className="h-12 w-12 text-orange-500 mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Invitation Expired</h2>
                <p className="text-muted-foreground mb-6">
                  This invitation has expired. Please contact the gym administrator for a new invitation.
                </p>
                <div className="flex justify-center gap-3">
                  <Button variant="outline" onClick={() => router.push("/")}>
                    Return Home
                  </Button>
                </div>
              </>
            ) : detailsError?.message?.includes("cancelled") ? (
              <>
                <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Invitation Cancelled</h2>
                <p className="text-muted-foreground mb-6">
                  This invitation has been cancelled by the gym administrator.
                </p>
                <div className="flex justify-center gap-3">
                  <Button variant="outline" onClick={() => router.push("/")}>
                    Return Home
                  </Button>
                </div>
              </>
            ) : (
              <>
                <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Invitation Not Found</h2>
                <p className="text-muted-foreground mb-6">
                  {detailsError?.message || invitationData?.message ||
                    "This invitation may have expired, been withdrawn, or is no longer valid."}
                </p>
                <div className="flex justify-center gap-3">
                  <Button onClick={() => refetch()}>
                    <Loader2 className="h-4 w-4 mr-2" />
                    Try again
                  </Button>
                  <Button variant="outline" onClick={() => router.push("/")}>
                    Return Home
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        ) : (
          <>
            <CardHeader className="text-center pb-2">
              <div className="mx-auto mb-4 p-3 rounded-full bg-primary/10 ring-1 ring-primary/20">
                <UserPlus className="h-7 w-7 text-primary" />
              </div>
              <CardTitle className="text-2xl tracking-tight">
                You’re invited
              </CardTitle>
              <div className="mt-2 flex items-center justify-center gap-2">
                <Badge
                  variant={statusConfig[status].variant}
                  className="uppercase"
                >
                  {statusConfig[status].label}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {createdAtLabel}
                </span>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="rounded-xl border bg-card/60 p-4">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 rounded-md p-2 bg-muted">
                    <Building2 className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium leading-6 truncate">
                      {invite?.gym?.name}
                    </p>
                    {invite?.gym?.address ? (
                      <div className="mt-1 flex items-center gap-2">
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {invite.gym.address}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label="Copy address"
                          onClick={copyAddress}
                        >
                          <Clipboard className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Role</p>
                    <p className="font-medium capitalize">{role || (isStaffInvitation ? "staff member" : "member")}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Invited by</p>
                    <p className="font-medium">{inviter}</p>
                  </div>
                </div>
              </div>

              <div className="text-center">
                <p className="text-foreground/90">
                  {isStaffInvitation ? (
                    <>
                      Join the team at{" "}
                      <strong>{invite?.gym?.name}</strong> as a{" "}
                      <strong className="capitalize">{role || "staff member"}</strong>.
                    </>
                  ) : (
                    <>
                      Join{" "}
                      <strong>{invite?.gym?.name}</strong> as a{" "}
                      <strong className="capitalize">{role || "member"}</strong>.
                    </>
                  )}
                </p>
                {isStaffInvitation && (
                  <p className="text-sm text-muted-foreground mt-2">
                    You'll have access to staff features and can help manage gym operations.
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                {!isLoaded ? (
                  // Loading auth state
                  <Button className="flex-1" disabled>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Loading...
                  </Button>
                ) : !isSignedIn ? (
                  // Not signed in - show sign in button
                  <Button
                    onClick={() => router.push(
                      `/sign-in?redirect_url=${encodeURIComponent(window.location.pathname)}`
                    )}
                    className="flex-1"
                    aria-label="Sign in to accept invitation"
                  >
                    {isStaffInvitation ? "Sign in to join team" : "Sign in to accept"}
                  </Button>
                ) : canAccept ? (
                  // Signed in and can accept
                  <Button
                    onClick={handleAccept}
                    disabled={acceptMutation.isPending}
                    className="flex-1"
                    aria-label="Accept invitation"
                  >
                    {acceptMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Accepting…
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Accept invitation
                      </>
                    )}
                  </Button>
                ) : (
                  // Signed in but can't accept (already processed)
                  <Button className="flex-1" disabled>
                    {status === "ACCEPTED" ? "Already accepted" : "Unavailable"}
                  </Button>
                )}

                {isSignedIn && (
                  <Button
                    onClick={handleDecline}
                    variant="outline"
                    className="flex-1"
                    disabled={acceptMutation.isPending}
                    aria-label="Decline invitation"
                  >
                    Decline
                  </Button>
                )}
              </div>

              {isSignedIn && (
                <div className="flex justify-end">
                  <UserButton afterSignOutUrl="/" />
                </div>
              )}
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}
