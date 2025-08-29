"use client";

import React, { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { GymStatus } from "@prisma/client";

type Gym = {
  id: string;
  name: string;
  status?: GymStatus;
  // Optional richer fields if present on your selectedGym object:
  createdAt?: string | Date;
  updatedAt?: string | Date;
  images?: { url: string }[];
  userRoles?: { role: "ADMIN" | "STAFF" | "MEMBER" | string }[];
  _count?: { userRoles?: number; classes?: number };
  monthlyRevenue?: number; // in INR
  rating?: number; // 0-5
  activeSubscriptionsCount?: number;
};

type Props = {
  gyms: Gym[];
  selectedGym?: Gym;
  selectedGymId?: string;
  setSelectedGymId: (id: string) => void;
};

const getStatusClasses = (status?: GymStatus) => {
  switch (status) {
    case GymStatus.ACTIVE:
      return "bg-green-500/20 text-green-400 border-green-500/30";
    case GymStatus.PENDING_APPROVAL:
      return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
    case GymStatus.SUSPENDED:
      return "bg-orange-500/20 text-orange-400 border-orange-500/30";
    case GymStatus.CLOSED:
      return "bg-red-500/20 text-red-400 border-red-500/30";
    default:
      return "bg-gray-500/20 text-gray-400 border-gray-500/30";
  }
};

export const GymHeader: React.FC<Props> = ({
  gyms,
  selectedGym,
  selectedGymId,
  setSelectedGymId,
}) => {
  const [isClient, setIsClient] = useState(false);
  useEffect(() => setIsClient(true), []);

  const coverImage =
    selectedGym?.images?.[0]?.url ??
    "https://readdy.ai/api/search-image?query=Modern%20luxury%20fitness%20center%20interior%2C%20premium%20equipment%2C%20spacious%20workout%20area&width=1200&height=400&seq=gym-cover-fallback&orientation=landscape";

  const name = selectedGym?.name ?? "Gym";
  const status = selectedGym?.status;

  const createdAt = selectedGym?.createdAt
    ? new Date(selectedGym.createdAt)
    : undefined;
  const updatedAt = selectedGym?.updatedAt
    ? new Date(selectedGym.updatedAt)
    : undefined;

  const formatDate = (d?: Date) =>
    !isClient || !d
      ? "—"
      : d.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });

  // Derive metrics safely
  const totalMembers = useMemo(() => {
    const fromCount = selectedGym?._count?.userRoles;
    if (typeof fromCount === "number") return fromCount;
    const fromRoles = selectedGym?.userRoles?.filter(
      (r) => r.role === "MEMBER"
    ).length;
    return fromRoles ?? 0;
  }, [selectedGym]);

  const classesCount = selectedGym?._count?.classes ?? undefined;
  const staffCount = selectedGym?.userRoles?.filter(
    (r) => r.role === "STAFF"
  ).length;
  const activeSubs = selectedGym?.activeSubscriptionsCount;
  const monthlyRevenue = selectedGym?.monthlyRevenue; // show only if provided
  const rating = selectedGym?.rating; // show only if provided

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="overflow-hidden rounded-2xl border border-gray-800/50 bg-gray-900/50 backdrop-blur-xl"
    >
      {/* Cover */}
      <div className="relative h-48 sm:h-64">
        <img
          src={coverImage}
          alt={name}
          className="h-full w-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/85 via-transparent to-transparent" />

        {/* Status badge */}
        <div className="absolute right-4 top-4">
          <div
            className={`backdrop-blur-xl rounded-full border px-3 py-1 ${getStatusClasses(
              status
            )}`}
          >
            <span className="text-sm font-medium capitalize">
              {status?.toLowerCase().replace("_", " ") || "unknown"}
            </span>
          </div>
        </div>

        {/* Quick stats */}
        <div className="absolute bottom-4 left-4 right-4">
          <div className="flex flex-wrap gap-3">
            <div className="rounded-lg border border-gray-800/50 bg-gray-900/80 px-3 py-2 backdrop-blur-xl">
              <div className="flex items-center gap-2">
                <i className="ri-group-line text-blue-400" />
                <span className="font-bold text-white">
                  {totalMembers.toLocaleString()}
                </span>
                <span className="text-sm text-gray-400">Members</span>
              </div>
            </div>

            {typeof monthlyRevenue === "number" && monthlyRevenue >= 0 && (
              <div className="rounded-lg border border-gray-800/50 bg-gray-900/80 px-3 py-2 backdrop-blur-xl">
                <div className="flex items-center gap-2">
                  <i className="ri-wallet-3-line text-green-400" />
                  <span className="font-bold text-white">
                    ₹
                    {monthlyRevenue >= 1000
                      ? `${(monthlyRevenue / 1000).toFixed(0)}K`
                      : monthlyRevenue.toFixed(0)}
                  </span>
                  <span className="text-sm text-gray-400">Monthly</span>
                </div>
              </div>
            )}

            {typeof rating === "number" && rating > 0 && (
              <div className="rounded-lg border border-gray-800/50 bg-gray-900/80 px-3 py-2 backdrop-blur-xl">
                <div className="flex items-center gap-2">
                  <i className="ri-star-fill text-yellow-400" />
                  <span className="font-bold text-white">{rating}</span>
                  <span className="text-sm text-gray-400">Rating</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Header content */}
      <div className="p-4 sm:p-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h1 className="mb-2 text-2xl font-black text-white sm:text-3xl">
              {name}
            </h1>
            <div className="flex flex-col gap-2 text-sm text-gray-400 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex items-center gap-2" suppressHydrationWarning>
                <i className="ri-calendar-line" />
                <span>Created: {formatDate(createdAt)}</span>
              </div>
              <div className="flex items-center gap-2" suppressHydrationWarning>
                <i className="ri-refresh-line" />
                <span>Updated: {formatDate(updatedAt)}</span>
              </div>
            </div>
          </div>

          {/* Gym switcher */}
          <div className="w-full sm:w-auto">
            <div className="relative">
              <select
                value={selectedGymId || ""}
                onChange={(e) => setSelectedGymId(e.target.value)}
                className="w-full appearance-none rounded-lg border border-gray-700 bg-gray-800 px-4 py-2.5 pr-10 text-sm text-gray-200 outline-none transition-all hover:border-gray-600 focus:border-red-500"
              >
                <option value="" disabled className="text-gray-500">
                  Choose a gym…
                </option>
                {gyms.map((g) => (
                  <option key={g.id} value={g.id} className="text-gray-900">
                    {g.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        </div>

        {/* Key metrics grid (renders only if data exists) */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {typeof activeSubs === "number" && (
            <div className="rounded-xl bg-gray-800/30 p-3 sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/20">
                  <i className="ri-user-check-line text-base text-blue-400 sm:text-lg" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white sm:text-base">
                    {activeSubs}
                  </div>
                  <div className="text-xs text-gray-400 sm:text-sm">
                    Active Subs
                  </div>
                </div>
              </div>
            </div>
          )}

          {typeof classesCount === "number" && (
            <div className="rounded-xl bg-gray-800/30 p-3 sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/20">
                  <i className="ri-calendar-event-line text-base text-purple-400 sm:text-lg" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white sm:text-base">
                    {classesCount}
                  </div>
                  <div className="text-xs text-gray-400 sm:text-sm">
                    Classes
                  </div>
                </div>
              </div>
            </div>
          )}

          {typeof staffCount === "number" && (
            <div className="rounded-xl bg-gray-800/30 p-3 sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/20">
                  <i className="ri-team-line text-base text-orange-400 sm:text-lg" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white sm:text-base">
                    {staffCount}
                  </div>
                  <div className="text-xs text-gray-400 sm:text-sm">Staff</div>
                </div>
              </div>
            </div>
          )}

          {/* Example “growth” tile only if you compute it upstream */}
          {/* {typeof growthPct === "number" && (
            <div className="rounded-xl bg-gray-800/30 p-3 sm:p-4">
              ...
            </div>
          )} */}
        </div>
      </div>
    </motion.div>
  );
};
