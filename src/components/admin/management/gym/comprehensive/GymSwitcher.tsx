"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDownIcon, CheckIcon } from "lucide-react";
import { GymStatus } from "@/types/types";
import {
  dropdownVariants,
  staggerContainer,
  staggerItem,
} from "@/lib/motion-config";

type SwitcherGym = {
  id: string;
  name: string;
  thumbnail?: string;
  status: GymStatus;
  location?: string;
  memberCount?: number;
  isCurrentlyOpen?: boolean;
};

type Props = {
  selectedGymId: string;
  onGymChange: (gymId: string) => void;
  switcherGyms: SwitcherGym[];
};

export default function GymSwitcher({
  selectedGymId,
  onGymChange,
  switcherGyms,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const items = switcherGyms ?? [];
  const selected = items.find((g) => g.id === selectedGymId);
  const filtered = items.filter(
    (g) =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      (g.location ?? "").toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setIsOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const dot = (status?: GymStatus, open?: boolean) =>
    status === GymStatus.ACTIVE
      ? open
        ? "bg-green-500"
        : "bg-yellow-500"
      : status === GymStatus.PENDING_APPROVAL
      ? "bg-amber-500"
      : status === GymStatus.SUSPENDED
      ? "bg-orange-500"
      : status === GymStatus.CLOSED
      ? "bg-red-500"
      : "bg-gray-500";

  // Lightweight skeleton if list is empty and nothing selected yet
  if (!items.length && !selected) {
    return (
      <div className="min-w-[260px] rounded-xl border border-gray-800/50 bg-gray-900/50 p-3 backdrop-blur-xl animate-pulse">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-gray-800" />
          <div className="flex-1">
            <div className="mb-1 h-4 w-28 rounded bg-gray-800" />
            <div className="h-3 w-20 rounded bg-gray-800" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative flex items-center gap-4">
      {/* Trigger pill */}
      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={() => setIsOpen((v) => !v)}
        className="max-w-[25dvw] inline-flex items-center gap-3 rounded-xl border border-white/5 bg-gray-900 px-3 py-2.5 transition-all hover:bg-white/[0.08] focus:outline-none"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="relative">
          <img
            src={selected?.thumbnail || "/placeholder-gym.jpg"}
            alt={selected?.name || "Gym"}
            className="h-9 w-9 rounded-lg object-cover"
            onError={(e) =>
              ((e.target as HTMLImageElement).src = "/placeholder-gym.jpg")
            }
          />
        </div>

        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-2">
            <span className="truncate font-semibold text-white">
              {selected?.name ?? "Select a gym"}
            </span>
            <span
              className={`h-2 w-2 rounded-full ${dot(
                selected?.status,
                selected?.isCurrentlyOpen
              )}`}
            />
          </div>
          <div className="truncate text-xs text-gray-400">
            {selected?.location ?? "Choose from your gyms"}
          </div>
        </div>

        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          className="text-gray-400"
        >
          <ChevronDownIcon className="h-4 w-4" />
        </motion.span>
      </motion.button>

      {/* Divider (optional, matches your screenshot) */}
      <span className="hidden h-8 w-px bg-white/10 sm:block" />

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={dropdownVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="absolute left-0 right-0 top-full z-50 mt-2 w-[25dvw] overflow-hidden rounded-xl border border-white/8 bg-gray-900 p-2 shadow-xl backdrop-blur-xl"
            role="listbox"
          >
            {/* Search */}
            <div className="border-b border-white/5 p-2">
              <input
                autoFocus
                className="w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-gray-200 outline-none placeholder:text-gray-500 focus:border-red-500"
                placeholder="Search gyms…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* List */}
            <div className="max-h-64 scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600 overflow-y-auto py-1">
              {filtered.length ? (
                <motion.div
                  variants={staggerContainer}
                  initial="initial"
                  animate="animate"
                >
                  {filtered.map((g) => (
                    <motion.button
                      key={g.id}
                      variants={staggerItem}
                      whileHover={{ x: 4 }}
                      onClick={() => {
                        onGymChange(g.id);
                        setIsOpen(false);
                        setSearch("");
                      }}
                      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${
                        g.id === selectedGymId
                          ? "border border-red-500/30 bg-red-500/15"
                          : "hover:bg-white/[0.06]"
                      }`}
                      role="option"
                      aria-selected={g.id === selectedGymId}
                    >
                      <div className="relative">
                        <img
                          src={g.thumbnail || "/placeholder-gym.jpg"}
                          alt={g.name}
                          className="h-8 w-8 rounded-md object-cover"
                          onError={(e) =>
                            ((e.target as HTMLImageElement).src =
                              "/placeholder-gym.jpg")
                          }
                        />
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-[#0b0f16] ${dot(
                            g.status,
                            !!g.isCurrentlyOpen
                          )}`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-white">
                          {g.name}
                        </div>
                        <div className="truncate text-xs text-gray-400">
                          {g.location}
                        </div>
                      </div>
                      {g.id === selectedGymId && (
                        <CheckIcon className="h-4 w-4 text-red-400" />
                      )}
                    </motion.button>
                  ))}
                </motion.div>
              ) : (
                <div className="px-4 py-8 text-center text-sm text-gray-400">
                  No gyms found
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
