"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";

interface BasicInfoStepProps {
  data: {
    gymName: string;
    description: string;
    timezone: string;
  };
  onChange: (patch: Partial<BasicInfoStepProps["data"]>) => void;
  errors: { [key: string]: string };
}

const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Mumbai",
  "Asia/Delhi",
  "Asia/Calcutta",
  "Asia/Chennai",
  "Asia/Bangalore",
  "Asia/Hyderabad",
  "Asia/Pune",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Anchorage",
  "Pacific/Honolulu",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Rome",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Australia/Sydney",
];

function toSlug(v: string) {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function BasicInfoStep({
  data,
  onChange,
  errors,
}: BasicInfoStepProps) {
  const [allowEditSlug, setAllowEditSlug] = useState(false);
  const [slug, setSlug] = useState<string>(toSlug(data.gymName));
  const [tzQuery, setTzQuery] = useState("");

  // keep slug auto-synced with name until user opts to edit
  useEffect(() => {
    if (!allowEditSlug) setSlug(toSlug(data.gymName));
  }, [data.gymName, allowEditSlug]);

  const filteredTimezones = useMemo(() => {
    if (!tzQuery.trim()) return TIMEZONES;
    const q = tzQuery.toLowerCase();
    return TIMEZONES.filter((t) => t.toLowerCase().includes(q));
  }, [tzQuery]);

  const descLen = data.description?.length ?? 0;
  const descLimit = 500;
  const descPct = Math.min(100, Math.round((descLen / descLimit) * 100));

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Sticky mini header */}
      <div className="sticky top-0 z-10 -mx-6 px-6 py-3 bg-[#0b0b0f]/70 backdrop-blur supports-[backdrop-filter]:backdrop-blur-md border-b border-gray-800 rounded-t-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg md:text-xl lg:text-2xl font-extrabold text-white tracking-tight">
              Basic Information
            </h2>
            <p className="text-xs md:text-sm text-gray-400">
              Start with your gym’s core details
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-gray-400 text-xs">
            <span className="inline-flex h-2 w-2 rounded-full bg-red-500/80" />
            <span>Required</span>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6">
        {/* LEFT COLUMN */}
        <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-4 md:p-5 lg:p-6 space-y-4 md:space-y-5">
          {/* Gym Name */}
          <div>
            <label
              htmlFor="gymName"
              className="flex items-center gap-2 text-white font-semibold"
            >
              Gym Name <span className="text-red-400">*</span>
            </label>
            <p className="text-xs text-gray-500 mb-2">
              This is how your gym appears across Repset.
            </p>
            <input
              id="gymName"
              type="text"
              value={data.gymName}
              onChange={(e) => onChange({ gymName: e.target.value })}
              placeholder="e.g., Fitness First Mumbai"
              className={[
                "w-full px-3 md:px-4 py-2.5 md:py-3 rounded-xl bg-gray-800/60 border outline-none transition text-sm md:text-base",
                errors.gymName
                  ? "border-red-500 focus:ring-2 focus:ring-red-500/20"
                  : "border-gray-700 focus:border-red-500 focus:ring-2 focus:ring-red-500/15",
                "text-white placeholder:text-gray-400",
              ].join(" ")}
              aria-invalid={Boolean(errors.gymName)}
              aria-describedby={errors.gymName ? "gymName-error" : undefined}
            />
            {errors.gymName && (
              <p
                id="gymName-error"
                className="mt-2 text-sm text-red-400 flex items-center gap-2"
              >
                <i className="ri-error-warning-line"></i>
                {errors.gymName}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="flex items-center gap-2 text-white font-semibold"
            >
              Short Description <span className="text-red-400">*</span>
            </label>
            <p className="text-xs text-gray-500 mb-2">
              A crisp summary (max {descLimit} characters).
            </p>

            <textarea
              id="description"
              value={data.description}
              onChange={(e) => onChange({ description: e.target.value })}
              placeholder="Complete fitness center with modern equipment, personal training, group classes, and yoga. Located in the heart of the city with experienced trainers."
              rows={5}
              maxLength={descLimit}
              className={[
                "w-full px-3 md:px-4 py-2.5 md:py-3 rounded-xl bg-gray-800/60 border resize-none outline-none transition text-sm md:text-base",
                errors.description
                  ? "border-red-500 focus:ring-2 focus:ring-red-500/20"
                  : "border-gray-700 focus:border-red-500 focus:ring-2 focus:ring-red-500/15",
                "text-white placeholder:text-gray-400",
              ].join(" ")}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "description-error" : "description-help"
              }
            />
            {errors.description ? (
              <p
                id="description-error"
                className="mt-2 text-sm text-red-400 flex items-center gap-2"
              >
                <i className="ri-error-warning-line"></i>
                {errors.description}
              </p>
            ) : (
              <div
                id="description-help"
                className="mt-2 flex items-center justify-between"
              >
                <div className="h-1 w-1/2 rounded bg-gray-800">
                  <div
                    className="h-1 rounded bg-gradient-to-r from-red-500 to-orange-500 transition-[width]"
                    style={{ width: `${descPct}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500">
                  {descLen}/{descLimit}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-4 md:p-5 lg:p-6 space-y-4 md:space-y-5">
          {/* Timezone with filter */}
          <div>
            <label className="flex items-center gap-2 text-white font-semibold">
              Timezone <span className="text-red-400">*</span>
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Used to display class schedules, working hours, and billing times
              correctly.
            </p>

            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                value={tzQuery}
                onChange={(e) => setTzQuery(e.target.value)}
                placeholder="Search timezone (e.g., Kolkata, Mumbai, Delhi)"
                className="w-full px-3 py-2 rounded-lg bg-gray-800/60 border border-gray-700 text-gray-200 placeholder:text-gray-400 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 text-sm md:text-base"
                aria-label="Filter timezones"
              />
            </div>

            <div className="relative">
              <select
                value={data.timezone}
                onChange={(e) => onChange({ timezone: e.target.value })}
                className={[
                  "w-full px-3 md:px-4 py-2.5 md:py-3 rounded-xl bg-gray-800/60 border outline-none appearance-none pr-8 md:pr-10 text-sm md:text-base",
                  errors.timezone
                    ? "border-red-500 focus:ring-2 focus:ring-red-500/20"
                    : "border-gray-700 focus:border-red-500 focus:ring-2 focus:ring-red-500/15",
                  "text-white",
                ].join(" ")}
                aria-invalid={Boolean(errors.timezone)}
                aria-describedby={
                  errors.timezone ? "timezone-error" : undefined
                }
              >
                <option value="" className="bg-gray-900">
                  Select timezone
                </option>
                {filteredTimezones.map((tz) => (
                  <option key={tz} value={tz} className="bg-gray-900">
                    {tz.replace("_", " ")}
                  </option>
                ))}
              </select>
              <i className="ri-arrow-down-s-line pointer-events-none absolute right-2 md:right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>

            {errors.timezone && (
              <p
                id="timezone-error"
                className="mt-2 text-sm text-red-400 flex items-center gap-2"
              >
                <i className="ri-error-warning-line"></i>
                {errors.timezone}
              </p>
            )}
          </div>

          {/* Real-time preview card */}
          <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
              <i className="ri-eye-line text-red-400" />
              Live Preview
            </h3>
            <div className="flex items-start gap-3 md:gap-4">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl flex items-center justify-center flex-shrink-0">
                <span className="text-white font-black text-lg md:text-xl">
                  {data.gymName ? data.gymName.charAt(0).toUpperCase() : "G"}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-white font-bold text-base md:text-lg truncate">
                  {data.gymName || "Your Gym Name"}
                </h4>
                <p className="text-red-400 text-xs md:text-sm mb-2 break-all">
                  repset.com/gym/{slug || "your-slug"}
                </p>
                <p className="text-gray-400 text-xs md:text-sm overflow-hidden" style={{
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical'
                }}>
                  {data.description ||
                    "Your gym description will appear here..."}
                </p>
                {data.timezone && (
                  <div className="flex items-center gap-2 mt-2">
                    <i className="ri-global-line text-gray-500 text-sm" />
                    <span className="text-gray-500 text-xs">
                      {data.timezone}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tips */}
          <ul className="text-xs text-gray-500 space-y-2 hidden md:block">
            <li className="flex gap-2">
              <span className="text-gray-400">•</span>
              Keep names short and unique to avoid URL collisions.
            </li>
            <li className="flex gap-2">
              <span className="text-gray-400">•</span>
              Use a clear, benefit-led description (who you help + how).
            </li>
            <li className="flex gap-2">
              <span className="text-gray-400">•</span>
              Choose the timezone where your gym physically operates.
            </li>
          </ul>
        </section>
      </div>
    </motion.div>
  );
}
