import { WorkingHour } from "@/types/types";

/**
 * Utility function to parse working hours from various formats
 * Handles both the old array format and new JSON string format
 */
export function parseWorkingHours(
  workingHours: WorkingHour[] | string | null | undefined
): WorkingHour[] {
  if (!workingHours) return [];

  // If it's already an array, return as-is
  if (Array.isArray(workingHours)) {
    return workingHours;
  }

  // If it's a string, try to parse it as JSON
  if (typeof workingHours === "string") {
    try {
      const parsed = JSON.parse(workingHours);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn("Failed to parse working hours JSON:", error);
      return [];
    }
  }

  // If it's an object (from Prisma JSON field), return as array
  if (typeof workingHours === "object" && workingHours !== null) {
    return Array.isArray(workingHours) ? workingHours : [workingHours];
  }

  return [];
}

/**
 * Utility function to format working hours for database storage
 * Converts WorkingHourInput[] to the format expected by the database
 * Handles both formats: {open, close} and {openTime, closeTime}
 */
export function formatWorkingHoursForStorage(
  workingHours: Array<{
    day: string;
    open?: string;
    close?: string;
    openTime?: string;
    closeTime?: string;
    isOpen: boolean;
  }>
): Array<{
  day: string;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
}> {
  return workingHours.map((wh) => ({
    day: wh.day,
    openTime: wh.open || wh.openTime || "",
    closeTime: wh.close || wh.closeTime || "",
    isOpen: wh.isOpen,
  }));
}

/**
 * Get the day order for sorting working hours
 */
export const DAY_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/**
 * Sort working hours by day of week
 */
export function sortWorkingHours(workingHours: WorkingHour[]): WorkingHour[] {
  return [...workingHours].sort(
    (a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day)
  );
}
