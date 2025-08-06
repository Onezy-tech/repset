// src/server/schemas/gymSchemas.ts
import { GymRole, GymStatus } from "@/types/types";
import { z } from "zod";

// Schema that matches the WorkingHourInput type from types.ts
export const workingHoursSchema = z.object({
  day: z.string().min(1), // Day of the week
  open: z.string().min(1), // Opening time (e.g., "06:00")
  close: z.string().min(1), // Closing time (e.g., "22:00")
  isOpen: z.boolean().default(true), // Whether the gym is open on this day
});

export const createGymInput = z.object({
  name: z.string().min(1).max(100),
  address: z.string().min(1),
  description: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  website: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().url().optional()
  ),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  timezone: z.string().default("UTC"),
  workingHours: z.array(workingHoursSchema).optional(),
  amenities: z.array(z.string()).optional(),
  images: z
    .array(
      z.object({
        url: z.string().url(),
        caption: z.string().optional(),
        order: z.number().default(0),
      })
    )
    .optional(),
});

export const paginationInput = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  search: z.string().optional(),
  status: z.nativeEnum(GymStatus).optional(),
  sortBy: z.enum(["name", "createdAt", "updatedAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const idInput = z.object({ id: z.string() });
export const slugInput = z.object({ slug: z.string() });

export const updateGymInput = idInput.merge(
  z.object({
    name: z.string().min(1).max(100).optional(),
    address: z.string().min(1).optional(),
    description: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    website: z.string().url().optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    timezone: z.string().optional(),
    workingHours: z.array(workingHoursSchema).optional(),
    status: z.nativeEnum(GymStatus).optional(),
  })
);

export const GymPlanInput = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(100),
  price: z.number().min(0),
  durationDays: z.number().min(1),
  description: z.string().optional(),
  gymId: z.string(),
});

// Member invite schemas
export const createMemberInviteInput = z.object({
  gymId: z.string(),
  name: z.string().min(1, "Name is required"),
  email: z.string().email(),
  phone: z.string(),
  role: z.nativeEnum(GymRole),
  planId: z.string(),
  invitedByAdminProfileId: z.string(),
});

export const createStaffInviteInput = z.object({
  gymId: z.string(),
  name: z.string().min(1, "Name is required"),
  email: z.string().email(),
  phone: z.string(),
  startDate: z.string(),
  salary: z.number(),
  role: z.nativeEnum(GymRole),
  invitedByAdminProfileId: z.string(),
});

export const getStaffInvitesInput = z.object({
  gymId: z.string(),
});
export const deleteStaffInviteInput = z.object({
  inviteId: z.string(),
});

export const getMemberInvitesInput = z.object({
  gymId: z.string(),
});

export const deleteMemberInviteInput = z.object({
  inviteId: z.string(),
});
