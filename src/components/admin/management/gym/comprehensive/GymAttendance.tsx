"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { api } from "@/trpc";
import InlineLoader from "@/components/ui/InlineLoader";

interface GymAttendanceProps {
  gymId: string;
  expanded?: boolean; // keeps compatibility
}

export default function GymAttendance({
  gymId,
  expanded = false,
}: GymAttendanceProps) {
  const {
    data: resp,
    isLoading,
    error,
  } = api.gym.attendanceStats.useQuery({ gymId }, { enabled: Boolean(gymId) });

  // Always call hooks in the same order - use fallback data when not available
  const data = resp?.success ? resp.data : null;

  const maxHour = useMemo(
    () =>
      data?.hourlyData
        ? Math.max(1, ...data.hourlyData.map((d) => d.count))
        : 1,
    [data?.hourlyData]
  );

  const maxWeek = useMemo(
    () =>
      data?.weeklyStats
        ? Math.max(1, ...data.weeklyStats.map((d) => d.count))
        : 1,
    [data?.weeklyStats]
  );

  // Build a simple sparkline path for weekly trend
  const spark = useMemo(() => {
    if (!data?.weeklyStats) {
      return { W: 140, H: 36, d: "0,36" };
    }

    const W = 140;
    const H = 36;
    const n = data.weeklyStats.length || 1;
    const step = n > 1 ? W / (n - 1) : 0;
    const points = data.weeklyStats.map((d, i) => {
      const x = i * step;
      const y = H - (d.count / maxWeek) * H;
      return `${x},${y}`;
    });
    return { W, H, d: points.join(" ") };
  }, [data?.weeklyStats, maxWeek]);

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-gray-800/50 bg-gray-900/50 p-4 backdrop-blur-xl">
        <InlineLoader />
      </div>
    );
  }

  if (error || !resp?.success || !data) {
    return (
      <div className="rounded-2xl border border-gray-800/50 bg-gray-900/50 p-4 backdrop-blur-xl">
        <div className="text-center text-gray-400">
          <i className="ri-error-warning-line mb-2 text-2xl" />
          <p>Attendance unavailable</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl border border-gray-800/50 bg-gray-900/50 p-4 backdrop-blur-xl"
    >
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/20">
            <i className="ri-user-check-line text-cyan-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xl truncate font-semibold text-white">
              Attendance
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Live usage</span>
              <span
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400"
                aria-hidden
              />
            </div>
          </div>
        </div>
        {/* Tiny CTA for full report (icon-only on sidebar) */}
        <button
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-700 bg-gray-800/60 text-gray-300 transition hover:bg-gray-700"
          title="View full report"
          aria-label="View full report"
        >
          <i className="ri-bar-chart-line text-sm" />
        </button>
      </div>

      {/* Key Metrics (compact) */}
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-gray-800/30 p-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-green-500/20">
              <i className="ri-user-location-line text-xs text-green-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">
                {data.currentlyInside}
              </div>
              <div className="text-[11px] text-gray-400">Inside now</div>
            </div>
          </div>
        </div>
        <div className="rounded-xl bg-gray-800/30 p-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-500/20">
              <i className="ri-door-open-line text-xs text-blue-400" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">
                {data.todayCheckins}
              </div>
              <div className="text-[11px] text-gray-400">Today</div>
            </div>
          </div>
        </div>
      </div>

      {/* Hourly bars (scrollable, tighter) */}
      <div className="mb-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-gray-300">
          <i className="ri-time-line text-gray-400" />
          Today by hour
          <span className="ml-auto rounded bg-gray-800/80 px-1.5 py-0.5 text-[10px] text-gray-400">
            Peak {data.peakHour}
          </span>
        </div>
        <div className="rounded-xl bg-gray-800/30 p-3">
          <div className="flex h-24 items-end gap-1 overflow-x-auto">
            {data.hourlyData.map((h, idx) => (
              <div key={idx} className="flex min-w-[8px] flex-1">
                <div
                  className="relative w-full cursor-pointer rounded-t-sm bg-gradient-to-t from-cyan-500/50 to-cyan-400/50"
                  style={{ height: `${(h.count / maxHour) * 100}%` }}
                  title={`${h.hour}: ${h.count}`}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-gray-500">
            <span>6a</span>
            <span>12p</span>
            <span>6p</span>
            <span>10p</span>
          </div>
        </div>
      </div>

      {/* Weekly trend sparkline */}
      <div className="mb-2">
        <div className="mb-1 flex items-center gap-2 text-xs font-medium text-gray-300">
          <i className="ri-calendar-week-line text-gray-400" />
          Weekly trend
          <span className="ml-auto text-[11px] text-gray-400">
            {data.monthlyGrowth} MoM
          </span>
        </div>
        <div className="rounded-xl bg-gray-800/30 p-3">
          <svg
            width={spark.W}
            height={spark.H}
            viewBox={`0 0 ${spark.W} ${spark.H}`}
          >
            <polyline
              points={spark.d}
              fill="none"
              stroke="rgb(59,130,246)" /* blue-500 */
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[10px] text-gray-500">
            {data.weeklyStats.map((d) => (
              <span key={d.day} className="truncate">
                {d.day.slice(0, 2)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Extra stats only when expanded (keeps your original props/UX) */}
      {expanded && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-gray-800/30 p-3">
            <div className="mb-1 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-500/20">
                <i className="ri-user-heart-line text-xs text-indigo-400" />
              </div>
              <span className="text-sm font-semibold text-white">
                Member retention
              </span>
            </div>
            <div className="text-xl font-extrabold text-white">
              {data.memberRetention}%
            </div>
            <div className="text-xs text-green-400">Monthly rate</div>
          </div>

          <div className="rounded-xl bg-gray-800/30 p-3">
            <div className="mb-1 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-yellow-500/20">
                <i className="ri-time-fill text-xs text-yellow-400" />
              </div>
              <span className="text-sm font-semibold text-white">
                Avg. session
              </span>
            </div>
            <div className="text-xl font-extrabold text-white">
              {data.avgSessionDuration}h
            </div>
            <div className="text-xs text-gray-400">Per visit</div>
          </div>

          <div className="rounded-xl bg-gray-800/30 p-3 sm:col-span-2">
            <div className="mb-1 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-green-500/20">
                <i className="ri-trophy-line text-xs text-green-400" />
              </div>
              <span className="text-sm font-semibold text-white">
                Capacity usage
              </span>
            </div>
            <div className="text-xl font-extrabold text-white">
              {data.capacityUsage}%
            </div>
            <div className="text-xs text-blue-400">Current capacity</div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
