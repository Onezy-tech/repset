"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";

interface WorkingHoursStepProps {
  data: {
    [key: string]: {
      isOpen: boolean;
      openTime: string; // "HH:MM" 24h
      closeTime: string; // "HH:MM" 24h
    };
  };
  onChange: (data: any) => void;
  errors: { [key: string]: string };
}

export default function WorkingHoursStep({
  data,
  onChange,
  errors,
}: WorkingHoursStepProps) {
  const [selectedPreset, setSelectedPreset] = useState("");

  const days = [
    { key: "monday", label: "Monday", short: "Mon" },
    { key: "tuesday", label: "Tuesday", short: "Tue" },
    { key: "wednesday", label: "Wednesday", short: "Wed" },
    { key: "thursday", label: "Thursday", short: "Thu" },
    { key: "friday", label: "Friday", short: "Fri" },
    { key: "saturday", label: "Saturday", short: "Sat" },
    { key: "sunday", label: "Sunday", short: "Sun" },
  ];

  const presets = [
    {
      id: "standard",
      name: "Standard",
      description: "Mon–Fri 06:00–22:00 • Sat–Sun 08:00–20:00",
      schedule: {
        weekdays: { isOpen: true, openTime: "06:00", closeTime: "22:00" },
        weekends: { isOpen: true, openTime: "08:00", closeTime: "20:00" },
      },
    },
    {
      id: "early-bird",
      name: "Early Bird",
      description: "Mon–Fri 05:00–23:00 • Sat–Sun 06:00–22:00",
      schedule: {
        weekdays: { isOpen: true, openTime: "05:00", closeTime: "23:00" },
        weekends: { isOpen: true, openTime: "06:00", closeTime: "22:00" },
      },
    },
    {
      id: "24-7",
      name: "24/7",
      description: "Open 24 hours daily",
      schedule: {
        all: { isOpen: true, openTime: "00:00", closeTime: "23:59" },
      },
    },
  ];

  const weekend = new Set(["saturday", "sunday"]);

  const applyPreset = (preset: (typeof presets)[number]) => {
    const next = { ...data };
    if (preset.schedule.all) {
      days.forEach((d) => (next[d.key] = { ...preset.schedule.all! }));
    } else {
      days.forEach((d) => {
        next[d.key] = weekend.has(d.key)
          ? { ...preset.schedule.weekends! }
          : { ...preset.schedule.weekdays! };
      });
    }
    onChange(next);
    setSelectedPreset(preset.id);
  };

  const updateDay = (
    day: string,
    field: keyof (typeof data)[string],
    value: any
  ) => {
    onChange({
      ...data,
      [day]: { ...data[day], [field]: value },
    });
  };

  const copyToAll = (sourceDay: string) => {
    const src = data[sourceDay];
    if (!src) return;
    const next = { ...data };
    days.forEach((d) => (next[d.key] = { ...src }));
    onChange(next);
  };

  const copyWeekdaysFrom = (sourceDay: string) => {
    const src = data[sourceDay];
    if (!src) return;
    const next = { ...data };
    days.forEach((d) => {
      if (!weekend.has(d.key)) next[d.key] = { ...src };
    });
    onChange(next);
  };

  const copyWeekendFrom = (sourceDay: string) => {
    const src = data[sourceDay];
    if (!src) return;
    const next = { ...data };
    days.forEach((d) => {
      if (weekend.has(d.key)) next[d.key] = { ...src };
    });
    onChange(next);
  };

  const setAllOpenState = (isOpen: boolean) => {
    const next = { ...data };
    days.forEach((d) => (next[d.key] = { 
      ...next[d.key], 
      isOpen,
      openTime: next[d.key]?.openTime || "09:00",
      closeTime: next[d.key]?.closeTime || "17:00"
    }));
    onChange(next);
  };

  const formatTime = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    if (h === undefined || m === undefined) return time;
    const ampm = h >= 12 ? "PM" : "AM";
    const displayH = (h % 12 || 12).toString();
    const padM = String(m).padStart(2, "0");
    return `${displayH}:${padM} ${ampm}`;
  };

  const isValidDay = (key: string) => {
    const d = data[key];
    if (!d?.isOpen) return true;
    return d.openTime < d.closeTime;
  };

  // Stats + “Today”
  const todayIdx = (new Date().getDay() + 6) % 7; // convert Sun=0 to index=6
  const today = days[todayIdx]?.key;

  const { weeklyMinutes, avgDailyMinutes, openDays } = useMemo(() => {
    let minutes = 0,
      open = 0;
    days.forEach(({ key }) => {
      const d = data[key];
      if (!d?.isOpen) return;
      const [oh, om] = d.openTime.split(":").map(Number);
      const [ch, cm] = d.closeTime.split(":").map(Number);
      if (oh === undefined || om === undefined || ch === undefined || cm === undefined) return;
      const start = oh * 60 + om;
      const end = ch * 60 + cm;
      if (end > start) {
        minutes += end - start;
        open += 1;
      }
    });
    const avg = open ? Math.round(minutes / open) : 0;
    return { weeklyMinutes: minutes, avgDailyMinutes: avg, openDays: open };
  }, [data, days]);

  const minutesToText = (min: number) => {
    const h = Math.floor(min / 60),
      m = min % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  };

  // UI
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-black text-white">
          Working Hours
        </h2>
        <p className="text-gray-400 text-sm mt-1">
          Set your gym’s operating schedule
        </p>
      </div>

      {/* Two-pane layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: Builder (spans 2 columns) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Presets */}
          <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-4 md:p-5">
            <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
              <i className="ri-magic-line text-red-400" />
              Quick presets
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {presets.map((p, i) => (
                <motion.button
                  key={p.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => applyPreset(p)}
                  className={[
                    "rounded-xl px-3 py-3 border text-left transition",
                    selectedPreset === p.id
                      ? "bg-red-500/15 border-red-500/40 text-red-300"
                      : "bg-gray-800/40 border-gray-700/50 text-gray-300 hover:border-red-500/30",
                  ].join(" ")}
                >
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs opacity-80 mt-0.5">
                    {p.description}
                  </div>
                </motion.button>
              ))}
            </div>
          </section>

          {/* Bulk actions */}
          <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-4 md:p-5">
            <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
              <i className="ri-tools-line text-red-400" />
              Quick actions
            </h3>
            <div className="space-y-3">
              {/* Open/Close all */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAllOpenState(true)}
                  className="px-4 py-2 rounded-lg bg-green-600/20 border border-green-500/40 text-green-300 hover:bg-green-600/30 transition-colors flex items-center gap-2"
                >
                  <i className="ri-door-open-line text-sm" />
                  Open All Days
                </button>
                <button
                  type="button"
                  onClick={() => setAllOpenState(false)}
                  className="px-4 py-2 rounded-lg bg-red-600/20 border border-red-500/40 text-red-300 hover:bg-red-600/30 transition-colors flex items-center gap-2"
                >
                  <i className="ri-door-close-line text-sm" />
                  Close All Days
                </button>
              </div>

              {/* Copy patterns */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyWeekdaysFrom("monday")}
                  className="px-4 py-2 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30 transition-colors flex items-center gap-2"
                  title="Apply Monday's hours to Tuesday through Friday"
                >
                  <i className="ri-calendar-check-line text-sm" />
                  Copy Mon → Tue-Fri
                </button>
                <button
                  type="button"
                  onClick={() => copyWeekendFrom("saturday")}
                  className="px-4 py-2 rounded-lg bg-purple-600/20 border border-purple-500/40 text-purple-300 hover:bg-purple-600/30 transition-colors flex items-center gap-2"
                  title="Apply Saturday's hours to Sunday"
                >
                  <i className="ri-calendar-2-line text-sm" />
                  Copy Sat → Sun
                </button>
              </div>

              {/* Copy from specific day */}
              <div className="flex items-center gap-3">
                <label
                  htmlFor="copyFrom"
                  className="text-sm text-gray-300 font-medium"
                >
                  Copy one day to all:
                </label>
                <select
                  id="copyFrom"
                  className="px-3 py-2 rounded-lg bg-gray-800/60 border border-gray-700 text-gray-200 hover:border-gray-600 transition-colors"
                  defaultValue=""
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      copyToAll(val);
                      // Show which day was copied
                      const dayLabel = days.find((d) => d.key === val)?.label;
                      console.log(`Copied ${dayLabel} hours to all days`);
                    }
                    e.currentTarget.value = "";
                  }}
                >
                  <option value="" disabled>
                    Select day to copy...
                  </option>
                  {days.map((d) => (
                    <option key={d.key} value={d.key} className="bg-gray-900">
                      {d.label}{" "}
                      {data[d.key]?.isOpen
                        ? `(${formatTime(data[d.key]?.openTime || "09:00")} - ${formatTime(
                            data[d.key]?.closeTime || "17:00"
                          )})`
                        : "(Closed)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Weekly builder – 2-column compact cards */}
          <section className="space-y-3">
            <h3 className="text-white font-semibold text-sm flex items-center gap-2">
              <i className="ri-calendar-line text-red-400" />
              Weekly schedule
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {days.map((day, idx) => {
                const open = data[day.key]?.isOpen;
                const openTime = data[day.key]?.openTime ?? "06:00";
                const closeTime = data[day.key]?.closeTime ?? "22:00";
                const valid = isValidDay(day.key);

                return (
                  <motion.div
                    key={day.key}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className={[
                      "rounded-2xl p-4 border bg-gray-900/40",
                      valid ? "border-gray-800" : "border-red-500/40",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {/* Toggle */}
                        <button
                          type="button"
                          onClick={() => updateDay(day.key, "isOpen", !open)}
                          aria-pressed={open}
                          className={[
                            "w-11 h-6 rounded-full relative transition",
                            open ? "bg-red-500" : "bg-gray-600",
                          ].join(" ")}
                        >
                          <span
                            className={[
                              "absolute top-0.5 w-5 h-5 rounded-full bg-white transition",
                              open ? "left-5" : "left-0.5",
                            ].join(" ")}
                          />
                        </button>
                        <div className="text-white font-medium">
                          {day.label}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => copyToAll(day.key)}
                        className="text-xs px-2 py-1 rounded-lg bg-gray-800/60 border border-gray-700 text-gray-200 hover:bg-gray-700"
                        title="Copy this day's hours to all days"
                      >
                        Copy to all
                      </button>
                    </div>

                    {open ? (
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-gray-400 mb-1">
                            Open
                          </label>
                          <input
                            type="time"
                            value={openTime}
                            onChange={(e) =>
                              updateDay(day.key, "openTime", e.target.value)
                            }
                            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
                            aria-label={`${day.label} open time`}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-400 mb-1">
                            Close
                          </label>
                          <input
                            type="time"
                            value={closeTime}
                            onChange={(e) =>
                              updateDay(day.key, "closeTime", e.target.value)
                            }
                            className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm outline-none focus:border-red-500"
                            aria-label={`${day.label} close time`}
                          />
                        </div>
                        {!valid && (
                          <div className="col-span-2">
                            <p className="text-[12px] text-red-400 flex items-center gap-1">
                              <i className="ri-error-warning-line"></i>
                              Close time must be after open time
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-red-300 flex items-center gap-1">
                        <i className="ri-close-circle-line"></i>
                        Closed
                      </p>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Global validation (if any) */}
          {errors.workingHours && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <p className="text-red-400 text-sm flex items-center gap-2">
                <i className="ri-error-warning-line" />
                {errors.workingHours}
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: Sticky Preview */}
        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-6 space-y-4">
            {/* Today card */}
            <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4">
              <h4 className="text-white font-semibold text-sm mb-2 flex items-center gap-2">
                <i className="ri-sun-line text-amber-400" />
                Today
              </h4>
              {today && data[today]?.isOpen ? (
                <p className="text-gray-200">
                  {formatTime(data[today].openTime)} –{" "}
                  {formatTime(data[today].closeTime)}
                </p>
              ) : (
                <p className="text-red-400">Closed</p>
              )}
              <p className="text-xs text-gray-500 mt-2">
                Based on your current day of week
              </p>
            </div>

            {/* Summary grid */}
            <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4">
              <h4 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                <i className="ri-eye-line text-red-400" />
                Schedule summary
              </h4>

              <div className="grid grid-cols-2 gap-2 mb-4">
                {days.map((d) => (
                  <div
                    key={d.key}
                    className="rounded-xl border border-gray-800 bg-gray-900/30 p-3"
                  >
                    <div className="text-white text-sm font-medium">
                      {d.short}
                    </div>
                    {data[d.key]?.isOpen ? (
                      <div className="text-[12px] text-gray-300 mt-0.5">
                        {formatTime(data[d.key]?.openTime || "09:00")} –{" "}
                        {formatTime(data[d.key]?.closeTime || "17:00")}
                      </div>
                    ) : (
                      <div className="text-[12px] text-red-400 mt-0.5">
                        Closed
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-800">
                <div className="text-center">
                  <div className="text-lg font-black text-green-400">
                    {openDays}
                  </div>
                  <div className="text-gray-400 text-xs">Open days</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-black text-blue-400">
                    {minutesToText(avgDailyMinutes)}
                  </div>
                  <div className="text-gray-400 text-xs">Avg daily</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-black text-purple-400">
                    {minutesToText(weeklyMinutes)}
                  </div>
                  <div className="text-gray-400 text-xs">Weekly</div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
