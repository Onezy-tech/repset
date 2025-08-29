// src/server/api/routers/superAdmin/users.ts
import { protectedProcedure, createTRPCRouter } from "../../trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { verifySuperAdminAccess } from "@/lib/superAdminAuth";
import {
  getAllUsers,
  updateUserRole,
  getUserDetails,
} from "@/server/services/superAdmin/users/userManagement";
import { Role } from "@prisma/client";

// Input schemas
const getAllUsersSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  search: z.string().optional(),
  role: z.nativeEnum(Role).optional(),
  sortBy: z
    .enum(["name", "email", "createdAt", "platformRoles"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

const updateUserRoleSchema = z.object({
  userId: z.string().cuid(),
  newRole: z.nativeEnum(Role),
});

const getUserDetailsSchema = z.object({
  userId: z.string().cuid(),
});

export const superAdminUsersRouter = createTRPCRouter({
  // Get all users with filtering and pagination
  getAllUsers: protectedProcedure
    .input(getAllUsersSchema)
    .query(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const result = await getAllUsers(input);

        return {
          success: true,
          data: result,
          message: "Users fetched successfully",
        };
      } catch (error) {
        console.error("Error in getAllUsers:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch users",
        });
      }
    }),

  // Get detailed user information
  getUserDetails: protectedProcedure
    .input(getUserDetailsSchema)
    .query(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const result = await getUserDetails(input.userId);

        return {
          success: true,
          data: result,
          message: "User details fetched successfully",
        };
      } catch (error) {
        console.error("Error in getUserDetails:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch user details",
        });
      }
    }),

  // Update user platform role
  updateUserRole: protectedProcedure
    .input(updateUserRoleSchema)
    .mutation(async ({ ctx, input }) => {
      // Verify SuperAdmin access
      const { isAuthorized, user } = await verifySuperAdminAccess();
      if (!isAuthorized || !user) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "SuperAdmin access required",
        });
      }

      try {
        const result = await updateUserRole(
          input.userId,
          input.newRole,
          user.id
        );

        return {
          success: true,
          data: result.user,
          message: result.message,
        };
      } catch (error) {
        console.error("Error in updateUserRole:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            error instanceof Error
              ? error.message
              : "Failed to update user role",
        });
      }
    }),
});
