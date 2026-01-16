// src/server/schemas/gymSchemas.ts
import { GymRole, GymStatus, PaymentType } from "@/lib/prisma/generated/client";
import {
  ContractType,
  DeductionType,
  SalaryType,
  ShiftType,
  StaffRoleType
} from "@/types/staff-roles";
import { z } from "zod";

// Schema that matches the WorkingHourInput type from types.ts
export const workingHoursSchema = z.object({
  day: z.string().min(1), // Day of the week
  open: z.string().min(1), // Opening time (e.g., "06:00")
  close: z.string().min(1), // Closing time (e.g., "22:00")
  isOpen: z.boolean().default(true), // Whether the gym is open on this day
});

// Minimal gym creation schema for streamlined registration
export const createMinimalGymInput = z.object({
  name: z.string().min(1, "Gym name is required").max(100, "Gym name must be less than 100 characters"),
  address: z.string().min(1, "Address is required"),
  phone: z.string().min(1, "Phone number is required"),
  email: z.string().email("Please enter a valid email address"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().default("Asia/Kolkata"),
});

// Full gym creation schema (existing functionality)
export const createGymInput = z.object({
  name: z.string().min(1, "Gym name is required").max(100, "Gym name must be less than 100 characters"),
  address: z.string().min(1, "Address is required"),
  description: z.string().min(20, "Description must be at least 20 characters").optional(),
  phone: z.string().optional(),
  email: z.string().email("Please enter a valid email address").optional(),
  website: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().url("Please enter a valid website URL").optional()
  ),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  timezone: z.string().default("Asia/Kolkata"),
  workingHours: z.array(workingHoursSchema).optional(),
  amenities: z.array(z.string()).optional(),

  // Branding and media fields
  logoUrl: z.string().url("Invalid logo URL").optional(),
  coverImageUrl: z.string().url("Invalid cover image URL").optional(),
  galleryImages: z.array(
    z.object({
      url: z.string().url("Invalid image URL"),
      caption: z.string().optional(),
      order: z.number().default(0),
    })
  ).max(10, "Maximum 10 gallery images allowed").optional(),

  // Legacy images field for backward compatibility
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
    description: z.preprocess(
      (v) => (v === "" ? undefined : v),
      z.string().optional()
    ),
    phone: z.preprocess(
      (v) => (v === "" ? undefined : v),
      z.string().optional()
    ),
    email: z.preprocess(
      (v) => (v === "" ? undefined : v),
      z.string().email().optional()
    ),
    website: z.preprocess(
      (v) => (v === "" ? undefined : v),
      z.string().url("Please enter a valid website URL").optional()
    ),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    timezone: z.string().optional(),
    workingHours: z.array(workingHoursSchema).optional(),
    amenities: z.array(
      z.union([
        z.string(), // Legacy format: simple strings
        z.object({  // New format: simplified amenity objects
          name: z.string(),
          category: z.string().optional(),
          isAvailable: z.boolean().optional(),
        })
      ])
    ).optional(),
    status: z.nativeEnum(GymStatus).optional(),
    logoUrl: z.union([z.string().url("Invalid logo URL"), z.null()]).optional(),
    coverImageUrl: z.union([z.string().url("Invalid cover image URL"), z.null()]).optional(),
  })
);

export const GymPlanInput = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(100),
  price: z.number().min(0),
  durationDays: z.number().min(1),
  description: z.string().optional(),
  benefits: z.array(z.string()).optional(),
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

  // New payment-related fields (optional for backward compatibility)
  paymentDetails: z.object({
    amount: z.number().min(0, "Payment amount must be non-negative"),
    currency: z.string().regex(/^[A-Z]{3}$/, "Currency must be a valid 3-letter ISO code (e.g., USD, INR)"),
    paymentType: z.nativeEnum(PaymentType).describe("Payment method is required"),
    transactionId: z.string().min(5, "Transaction ID must be at least 5 characters long"),
    paymentDate: z.date().refine((date) => date <= new Date(), {
      message: "Payment date cannot be in the future",
    }),
    metadata: z.record(z.any()).optional(),
    // Discount information
    discount: z.object({
      type: z.enum(["FIXED_AMOUNT", "PERCENTAGE"]),
      value: z.number().min(0, "Discount value must be non-negative"),
      reason: z.string().optional(),
    }).optional(),
  }).optional(),

  // New subscription details (optional)
  subscriptionDetails: z.object({
    startDate: z.date().min(
      new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      "Subscription start date cannot be more than 1 year in the past"
    ),
    customPeriodEnd: z.date().optional(),
  }).optional().refine((data) => {
    if (data?.customPeriodEnd && data?.startDate) {
      return data.customPeriodEnd > data.startDate;
    }
    return true;
  }, {
    message: "Custom period end must be after start date",
  }),

  // Optional member profile details
  memberDetails: z.object({
    firstName: z.string().min(1, "First name cannot be empty").optional(),
    lastName: z.string().min(1, "Last name cannot be empty").optional(),
    dateOfBirth: z.date().max(new Date(), "Date of birth cannot be in the future").refine((date) => {
      const age = new Date().getFullYear() - date.getFullYear();
      return age <= 120;
    }, {
      message: "Date of birth indicates an unrealistic age",
    }).optional(),
    gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
    address: z.string().optional(),
    emergencyContact: z.string().optional(),
    emergencyPhone: z.string().min(1, "Emergency phone cannot be empty").optional(),
  }).optional(),
});

// Enhanced employment details schemas
export const workingHoursDetailsSchema = z.object({
  regularHoursPerWeek: z.number().min(1).max(168),
  regularHoursPerDay: z.number().min(1).max(24),
  workDays: z.array(z.string()).min(1),
  startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
});

export const shiftSchema = z.object({
  name: z.string().min(1),
  startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  days: z.array(z.string()).min(1),
});

export const shiftPatternSchema = z.object({
  type: z.nativeEnum(ShiftType),
  shifts: z.array(shiftSchema).optional(),
});

export const deductionPolicySchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string().min(1),
  type: z.nativeEnum(DeductionType),
  amount: z.number().min(0),
  conditions: z.string().optional(),
  isActive: z.boolean(),
});

export const employmentDetailsSchema = z.object({
  // Salary Information
  baseSalary: z.number().min(1000).max(10000000),
  salaryType: z.nativeEnum(SalaryType),
  currency: z.string().default('INR'),

  // Working Hours & Shifts
  workingHours: workingHoursDetailsSchema,
  shiftPattern: shiftPatternSchema,
  overtimeRate: z.number().min(0).max(5).default(1.5),

  // Leave & Holiday Entitlements
  annualLeaveEntitlement: z.number().min(0).max(365),
  sickLeaveEntitlement: z.number().min(0).max(365),
  paidHolidays: z.array(z.string()),

  // Deduction Policies
  deductionPolicies: z.array(deductionPolicySchema),

  // Benefits
  benefits: z.array(z.string()).optional(),

  // Contract Information
  contractType: z.nativeEnum(ContractType),
  probationPeriod: z.number().min(0).max(365).optional(),
  noticePeriod: z.number().min(0).max(365).optional(),
});

// Comprehensive staff invite input with mandatory employment details
export const createStaffInviteInput = z.object({
  gymId: z.string().min(1, "Gym ID is required"),
  name: z.string().min(1, "Name is required").max(255, "Name must be less than 255 characters"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(1, "Phone is required"),
  roleType: z.nativeEnum(StaffRoleType),
  department: z.string().min(1, "Department is required"),
  startDate: z.string().refine((date) => {
    const parsedDate = new Date(date);
    return !isNaN(parsedDate.getTime()) && parsedDate >= new Date(Date.now() - 24 * 60 * 60 * 1000); // Allow today or future dates
  }, "Start date must be today or in the future"),
  employmentDetails: employmentDetailsSchema,
  invitedByAdminProfileId: z.string().min(1, "Admin profile ID is required"),
});



export const getStaffInvitesInput = z.object({
  gymId: z.string(),
});
export const deleteStaffInviteInput = z.object({
  inviteId: z.string(),
});

export const getMemberInvitesInput = z.object({
  gymId: z.string(),
  // Filtering options
  status: z.union([
    z.enum(["PENDING", "ACCEPTED", "DECLINED", "EXPIRED"]),
    z.array(z.enum(["PENDING", "ACCEPTED", "DECLINED", "EXPIRED"]))
  ]).optional(),
  // Sorting options
  sortBy: z.enum(["createdAt", "updatedAt", "name", "email", "inviteStatus"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  // Include expired invites (default: false)
  includeExpired: z.boolean().default(false),
});

export const deleteMemberInviteInput = z.object({
  inviteId: z.string(),
});

export const updateMemberInviteInput = z.object({
  inviteId: z.string(),
  name: z.string().min(1, "Name is required").optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  planId: z.string().optional(),
});

export const resendMemberInviteInput = z.object({
  inviteId: z.string(),
});

export const sendRequeryInput = z.object({
  memberId: z.string(),
  gymId: z.string(),
});

export const softDeleteMemberInput = z.object({
  memberId: z.string(),
  gymId: z.string(),
  reason: z.string().optional(),
});

export const createQueryMemberInput = z.object({
  gymId: z.string(),
  name: z.string().min(1, "Name is required"),
  email: z.string().email(),
  phone: z.string(),
  invitedByAdminProfileId: z.string(),
});

// Queried Members schemas
export const createQueriedMemberInput = z.object({
  gymId: z.string(),
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(1, "Phone is required"),
  email: z.string().email().optional(),
  notes: z.string().optional(),
  addedByAdminProfileId: z.string(),
});

export const getQueriedMembersInput = z.object({
  gymId: z.string(),
  search: z.string().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(12),
  sortBy: z.enum(["createdAt", "updatedAt", "name"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const updateQueriedMemberInput = z.object({
  id: z.string(),
  name: z.string().min(1, "Name is required").optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  notes: z.string().optional(),
});

export const deleteQueriedMemberInput = z.object({
  id: z.string(),
});

export const requeryQueriedMemberInput = z.object({
  id: z.string(),
  gymId: z.string(),
});
