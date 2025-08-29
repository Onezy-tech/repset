"use client";

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { api } from "@/trpc";
import { toast } from "sonner";
import InviteMemberModal from "@/components/admin/dashboard/modals/InviteMemberModal";

type Invite = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  type: "member" | "staff";
  status: "pending" | "accepted" | "expired" | "declined";
  plan?: string;
  role?: string;
  invitedBy: string;
  invitedAt: string;
  expiresAt: string;
  lastReminder?: string;
  inviteStatus: string;
  createdAt: string;
  updatedAt: string;
};

interface GymInvitesProps {
  gymId: string;
}

export default function GymInvites({ gymId }: GymInvitesProps) {
  const [typeFilter, setTypeFilter] = useState<"all" | "member" | "staff">(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "accepted" | "expired" | "declined"
  >("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInvites, setSelectedInvites] = useState<string[]>([]);
  const [showNewInviteModal, setShowNewInviteModal] = useState(false);

  // Auto-compact when the card is narrow (good for sidebar)
  const containerRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setCompact(entry.contentRect.width < 420);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const {
    data: invitesResponse,
    isLoading,
    error,
    refetch,
  } = api.gym.invites.getAll.useQuery({
    gymId,
    type: typeFilter,
    status: statusFilter,
    search: searchTerm || undefined,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  console.log("inviteData", invitesResponse)

  const resendMutation = api.gym.invites.resend.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      refetch();
    },
    onError: (e) => toast.error(e.message || "Failed to resend invite"),
  });
  const cancelMutation = api.gym.invites.cancel.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      refetch();
    },
    onError: (e) => toast.error(e.message || "Failed to cancel invite"),
  });
  const bulkResendMutation = api.gym.invites.bulkResend.useMutation({
    onSuccess: (d) => {
      toast.success(d.message);
      refetch();
      setSelectedInvites([]);
    },
    onError: (e) => toast.error(e.message || "Failed to resend invites"),
  });
  const bulkCancelMutation = api.gym.invites.bulkCancel.useMutation({
    onSuccess: (d) => {
      toast.success(d.message);
      refetch();
      setSelectedInvites([]);
    },
    onError: (e) => toast.error(e.message || "Failed to cancel invites"),
  });

  const invites = invitesResponse?.data || [];
  const filteredInvites = invites;

  const getInviteStatus = (invite: Invite) =>
    (invite.inviteStatus?.toLowerCase() ||
      invite.status?.toLowerCase() ||
      "pending") as Invite["status"];

  const stats = useMemo(
    () => ({
      pending: invites.filter((i) => getInviteStatus(i) === "pending").length,
      accepted: invites.filter((i) => getInviteStatus(i) === "accepted").length,
      expired: invites.filter((i) =>
        ["expired", "declined"].includes(getInviteStatus(i))
      ).length,
      members: invites.filter((i) => i.type === "member").length,
      staff: invites.filter((i) => i.type === "staff").length,
    }),
    [invites]
  );

  const handleResendInvite = useCallback(
    (inviteId: string, inviteType: "member" | "staff") =>
      resendMutation.mutate({ inviteId, type: inviteType }),
    [resendMutation]
  );

  const handleCancelInvite = useCallback(
    (inviteId: string, inviteType: "member" | "staff") =>
      cancelMutation.mutate({ inviteId, type: inviteType }),
    [cancelMutation]
  );

  const handleReInvite = useCallback(
    (inviteId: string, inviteType: "member" | "staff") =>
      resendMutation.mutate({ inviteId, type: inviteType }),
    [resendMutation]
  );

  const handleBulkResend = useCallback(
    () => bulkResendMutation.mutate({ gymId, inviteIds: selectedInvites }),
    [bulkResendMutation, gymId, selectedInvites]
  );

  const handleBulkCancel = useCallback(
    () => bulkCancelMutation.mutate({ gymId, inviteIds: selectedInvites }),
    [bulkCancelMutation, gymId, selectedInvites]
  );

  const handleSelectAll = useCallback(() => {
    setSelectedInvites((prev) =>
      prev.length === filteredInvites.length
        ? []
        : filteredInvites.map((i) => i.id)
    );
  }, [filteredInvites]);

  const handleSelectInvite = useCallback((inviteId: string) => {
    setSelectedInvites((prev) =>
      prev.includes(inviteId)
        ? prev.filter((id) => id !== inviteId)
        : [...prev, inviteId]
    );
  }, []);

  const getStatusChip = (status: string) => {
    const s = status.toLowerCase();
    const base = "px-2 py-0.5 rounded-full border text-[11px] font-medium";
    if (s === "pending")
      return `${base} bg-yellow-500/20 text-yellow-400 border-yellow-500/30`;
    if (s === "accepted")
      return `${base} bg-green-500/20 text-green-400 border-green-500/30`;
    if (s === "expired")
      return `${base} bg-red-500/20 text-red-400 border-red-500/30`;
    if (s === "declined")
      return `${base} bg-gray-500/20 text-gray-400 border-gray-500/30`;
    return `${base} bg-gray-500/20 text-gray-400 border-gray-500/30`;
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  const isExpired = (expiresAt: string) => new Date(expiresAt) < new Date();

  // base paddings and sizes derived from compact toggle
  const cardPad = compact ? "p-4" : "p-4 sm:p-6";
  const titleSize = compact ? "text-[15px]" : "text-xl";
  const subtitleSize = compact ? "text-[12px]" : "text-sm";
  const rowPad = compact ? "p-3" : "p-4 sm:p-5";
  const rowText = compact ? "text-[12px]" : "text-sm";
  const listGap = compact ? "space-y-3" : "space-y-4";

  if (isLoading) {
    return (
      <div
        ref={containerRef}
        className={`rounded-2xl border border-gray-800/50 bg-gray-900/50 ${cardPad} backdrop-blur-xl`}
      >
        <div className="flex items-center justify-center py-10">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-orange-400" />
          <span className="ml-3 text-gray-400">Loading invitations…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        ref={containerRef}
        className={`rounded-2xl border border-gray-800/50 bg-gray-900/50 ${cardPad} backdrop-blur-xl`}
      >
        <div className="py-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20">
            <i className="ri-error-warning-line text-xl text-red-400" />
          </div>
          <h4 className="mb-1 font-medium text-white">
            Failed to load invitations
          </h4>
          <p className={`${subtitleSize} mb-4 text-gray-400`}>
            {error.message}
          </p>
          <button
            onClick={() => refetch()}
            className="rounded-lg border border-orange-500/30 bg-orange-500/20 px-3 py-1.5 text-sm font-medium text-orange-400 transition hover:bg-orange-500/30"
          >
            <i className="ri-refresh-line mr-1" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <motion.div
        ref={containerRef}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className={`rounded-2xl border border-gray-800/50 bg-gray-900/50 ${cardPad} backdrop-blur-xl ${
          compact ? "overflow-hidden" : ""
        }`}
      >
        {/* Header */}
        <div
          className={`mb-4 flex ${
            compact
              ? "gap-3 justify-between"
              : "lg:flex-row lg:items-center gap-4"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/20">
              <i className="ri-mail-send-line text-orange-400" />
            </div>
            <div className="min-w-0">
              <h3 className={`${titleSize} font-bold text-white`}>
                Invitations
              </h3>
              <p className={`${subtitleSize} text-gray-400`}>
                {filteredInvites.length} of {invites.length} invites
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowNewInviteModal(true)}
              className="rounded-lg bg-orange-500/20 px-3 py-1.5 text-sm font-medium text-orange-400 transition hover:bg-orange-500/30 whitespace-nowrap"
            >
              <i className="ri-add-line mr-1" />
              New Invite
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div
          className={`mb-4 ${
            compact ? "space-y-2" : "flex flex-col sm:flex-row gap-3"
          }`}
        >
          <div className="relative flex-1">
            <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or email…"
              className="w-full rounded-lg border border-gray-700 bg-gray-800/50 pl-9 pr-3 py-2 text-sm text-white placeholder-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
          <div className={`flex ${compact ? "gap-2" : "gap-3"}`}>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="rounded-lg border border-gray-700 bg-gray-800/50 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="all">All Types</option>
              <option value="member">Members</option>
              <option value="staff">Staff</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="rounded-lg border border-gray-700 bg-gray-800/50 px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="expired">Expired</option>
              <option value="declined">Declined</option>
            </select>
          </div>
        </div>

        {/* Stats */}
        <div
          className={`mb-5 grid ${
            compact
              ? "grid-cols-2"
              : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
          } gap-3`}
        >
          {[
            {
              label: "Pending",
              val: stats.pending,
              icon: "ri-time-line",
              bg: "bg-yellow-500/20",
              color: "text-yellow-400",
            },
            {
              label: "Accepted",
              val: stats.accepted,
              icon: "ri-check-line",
              bg: "bg-green-500/20",
              color: "text-green-400",
            },
            {
              label: "Expired",
              val: stats.expired,
              icon: "ri-close-line",
              bg: "bg-red-500/20",
              color: "text-red-400",
            },
            {
              label: "Members",
              val: stats.members,
              icon: "ri-user-add-line",
              bg: "bg-blue-500/20",
              color: "text-blue-400",
            },
            {
              label: "Staff",
              val: stats.staff,
              icon: "ri-user-star-line",
              bg: "bg-purple-500/20",
              color: "text-purple-400",
            },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-gray-800/30 p-3">
              <div className="flex items-center gap-2">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${s.bg}`}
                >
                  <i className={`${s.icon} ${s.color} text-xs`} />
                </div>
                <div className="min-w-0 flex items-center gap-3">
                  <div className="text-white font-bold text-sm">{s.val}</div>
                  <div className="text-xs text-gray-400">{s.label}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Select All */}
        {filteredInvites.length > 0 && (
          <div className="mb-3 flex items-center gap-3">
            <input
              type="checkbox"
              checked={
                selectedInvites.length === filteredInvites.length &&
                filteredInvites.length > 0
              }
              onChange={handleSelectAll}
              className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-orange-500 focus:ring-2 focus:ring-orange-500"
            />
            <span className={`${subtitleSize} text-gray-400`}>
              Select all {filteredInvites.length} invites
            </span>
          </div>
        )}

        {/* List */}
        <div
          className={`${listGap} ${
            compact ? "max-h-[44vh] overflow-y-auto pr-1" : ""
          }`}
        >
          {filteredInvites.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-800/30">
                <i className="ri-mail-line text-2xl text-gray-500" />
              </div>
              <h4 className="mb-1 font-medium text-white">No invites found</h4>
              <p className={`${subtitleSize} mb-3 text-gray-400`}>
                {searchTerm || typeFilter !== "all" || statusFilter !== "all"
                  ? "Try adjusting your search or filters"
                  : "Start by sending your first invitation"}
              </p>
              {!searchTerm &&
                typeFilter === "all" &&
                statusFilter === "all" && (
                  <button
                    onClick={() => setShowNewInviteModal(true)}
                    className="rounded-lg bg-orange-500/20 px-3 py-1.5 text-sm font-medium text-orange-400 transition hover:bg-orange-500/30"
                  >
                    <i className="ri-add-line mr-1" />
                    Send First Invite
                  </button>
                )}
            </div>
          ) : (
            filteredInvites.map((invite) => {
              const status = getInviteStatus(invite);
              const typeColor =
                invite.type === "staff" ? "text-purple-400" : "text-blue-400";
              return (
                <div
                  key={invite.id}
                  className={`group rounded-xl border border-gray-700/50 bg-gray-800/30 ${rowPad} transition hover:border-gray-600/50`}
                >
                  {/* Row – compact friendly, no fixed columns, no overlap */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedInvites.includes(invite.id)}
                        onChange={() => handleSelectInvite(invite.id)}
                        className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-800 text-orange-500 focus:ring-2 focus:ring-orange-500"
                      />
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-700/50 ${typeColor}`}
                      >
                        <i
                          className={
                            invite.type === "staff"
                              ? "ri-user-star-line"
                              : "ri-user-add-line"
                          }
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="truncate font-semibold text-white">
                            {invite.name}
                          </h4>
                          <span className={getStatusChip(status)}>
                            {status}
                          </span>
                          <span
                            className={`rounded-full bg-gray-700/50 px-2 py-0.5 text-[11px] font-medium ${typeColor}`}
                          >
                            {invite.type}
                          </span>
                        </div>
                        <div
                          className={`mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 ${rowText} text-gray-400`}
                        >
                          <span className="truncate">{invite.email}</span>
                          {invite.phone && (
                            <span className="truncate">{invite.phone}</span>
                          )}
                          <span className="hidden sm:inline">•</span>
                          <span className="truncate">
                            {invite.type === "staff"
                              ? invite.role || "Role N/A"
                              : invite.plan || "Plan N/A"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className={`${rowText} text-gray-400`}>
                        Invited{" "}
                        {formatDate(invite.createdAt || invite.invitedAt)} •{" "}
                        {status === "pending"
                          ? `Expires ${
                              invite.expiresAt
                                ? formatDate(invite.expiresAt)
                                : "N/A"
                            }`
                          : invite.expiresAt
                          ? isExpired(invite.expiresAt)
                            ? "Expired"
                            : `Expired ${formatDate(invite.expiresAt)}`
                          : "N/A"}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {status === "pending" && (
                          <>
                            <button
                              onClick={() =>
                                handleResendInvite(invite.id, invite.type)
                              }
                              disabled={resendMutation.isLoading}
                              className="whitespace-nowrap rounded-lg bg-blue-500/20 px-3 py-1.5 text-xs text-blue-400 transition hover:bg-blue-500/30 disabled:opacity-50"
                            >
                              <i className="ri-refresh-line mr-1" />
                              {resendMutation.isLoading ? "Sending…" : "Resend"}
                            </button>
                            <button
                              onClick={() =>
                                handleCancelInvite(invite.id, invite.type)
                              }
                              disabled={cancelMutation.isLoading}
                              className="whitespace-nowrap rounded-lg bg-red-500/20 px-3 py-1.5 text-xs text-red-400 transition hover:bg-red-500/30 disabled:opacity-50"
                            >
                              <i className="ri-close-line mr-1" />
                              {cancelMutation.isLoading
                                ? "Canceling…"
                                : "Cancel"}
                            </button>
                          </>
                        )}
                        {status === "expired" && (
                          <button
                            onClick={() =>
                              handleReInvite(invite.id, invite.type)
                            }
                            disabled={resendMutation.isLoading}
                            className="whitespace-nowrap rounded-lg bg-green-500/20 px-3 py-1.5 text-xs text-green-400 transition hover:bg-green-500/30 disabled:opacity-50"
                          >
                            <i className="ri-restart-line mr-1" />
                            {resendMutation.isLoading
                              ? "Sending…"
                              : "Re-invite"}
                          </button>
                        )}
                        {status === "accepted" && (
                          <div className="whitespace-nowrap rounded-lg bg-gray-700/30 px-3 py-1.5 text-xs text-gray-400">
                            <i className="ri-check-line mr-1" />
                            Completed
                          </div>
                        )}
                        {status === "declined" && (
                          <div className="whitespace-nowrap rounded-lg bg-gray-700/30 px-3 py-1.5 text-xs text-gray-400">
                            <i className="ri-close-line mr-1" />
                            Declined
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bulk actions */}
        {selectedInvites.length > 0 && (
          <div className="mt-4 rounded-lg border border-orange-500/20 bg-orange-500/10 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-orange-400">
                {selectedInvites.length} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={handleBulkResend}
                  disabled={bulkResendMutation.isLoading}
                  className="rounded-lg bg-blue-500/20 px-3 py-1.5 text-xs text-blue-400 transition hover:bg-blue-500/30 disabled:opacity-50"
                >
                  <i className="ri-refresh-line mr-1" />
                  {bulkResendMutation.isLoading ? "Sending…" : "Resend All"}
                </button>
                <button
                  onClick={handleBulkCancel}
                  disabled={bulkCancelMutation.isLoading}
                  className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs text-red-400 transition hover:bg-red-500/30 disabled:opacity-50"
                >
                  <i className="ri-close-line mr-1" />
                  {bulkCancelMutation.isLoading ? "Canceling…" : "Cancel All"}
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      <InviteMemberModal
        isOpen={showNewInviteModal}
        onClose={() => setShowNewInviteModal(false)}
      />
    </>
  );
}
