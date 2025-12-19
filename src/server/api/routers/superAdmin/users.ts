// src/server/api/routers/superAdmin/users.ts
import { Role } from "@/lib/prisma/generated/client";
import {
  getAllUsers,
  getUserDetails,
  updateUserRole,
} from "@/server/services/superAdmin/users/userManagement";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { router, superAdminProcedure } from "../../trpc";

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

export const superAdminUsersRouter = router({
  // Get all users with filtering and pagination
  getAllUsers: superAdminProcedure
    .input(getAllUsersSchema)
    .query(async ({ ctx, input }) => {

      try {
        const result = await getAllUsers(input);

        return {
          success: true,
          data: result,
          message: "Users fetched successfully",
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getAllUsers:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch users",
        });
      }
    }),

  // Get detailed user information
  getUserDetails: superAdminProcedure
    .input(getUserDetailsSchema)
    .query(async ({ ctx, input }) => {

      try {
        const result = await getUserDetails(input.userId);

        return {
          success: true,
          data: result,
          message: "User details fetched successfully",
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in getUserDetails:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch user details",
        });
      }
    }),

  // Update user platform role
  updateUserRole: superAdminProcedure
    .input(updateUserRoleSchema)
    .mutation(async ({ ctx, input }) => {

      try {
        const result = await updateUserRole(
          input.userId,
          input.newRole,
          ctx.user!.id
        );

        return {
          success: true,
          data: result.user,
          message: result.message,
        };
      } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error in updateUserRole:", error);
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
