import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "../../trpc";
import { TRPCError } from "@trpc/server";
import {
  GymStatus,
  ApiResponse,
  PaginatedResponse,
} from "../../../types/types";
import { Prisma } from "@prisma/client";

// Zod Schema for working hours and input
const workingHoursSchema = z.object({
  day: z.string().min(1),
  open: z.string().min(1),
  close: z.string().min(1),
  isOpen: z.boolean().default(true),
});

const createGymInput = z.object({
  name: z.string().min(1).max(100),
  address: z.string().min(1),
  description: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  website: z.preprocess(
    (val) => (val === "" ? undefined : val),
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

export const gymRouter = router({
  /**
   * Create a new gym (auto-create admin profile and UserRole if needed)
   */
  createGym: protectedProcedure
    .input(createGymInput)
    .mutation(async ({ ctx, input }) => {
      const user = ctx.user;
      if (!user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "You must be signed in to create a gym",
        });
      }

      // Generate unique slug
      const slug =
        input.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "") +
        "-" +
        Date.now();

      const exists = await ctx.prisma.gym.findUnique({ where: { slug } });
      if (exists) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Gym name generates a duplicate URL. Choose another.",
        });
      }

      // Main transaction: create admin profile if missing, then gym, amenities, images, and userRole
      const gym = await ctx.prisma.$transaction(async (tx) => {
        // 1. Ensure this user has an AdminProfile
        let adminProfile = await tx.adminProfile.findUnique({
          where: { userId: user.id },
        });

        if (!adminProfile) {
          adminProfile = await tx.adminProfile.create({
            data: { userId: user.id },
          });
        }

        // 2. Create the gym
        const newGym = await tx.gym.create({
          data: {
            name: input.name,
            slug,
            address: input.address,
            phone: input.phone,
            email: input.email,
            website: input.website,
            latitude: input.latitude,
            longitude: input.longitude,
            timezone: input.timezone,
            description: input.description,
            workingHours: input.workingHours || [],
            status: GymStatus.PENDING_APPROVAL,
            creatorId: adminProfile.id,
          },
        });

        // 3. Add amenities (if any)
        if (input.amenities?.length) {
          await tx.gymAmenity.createMany({
            data: input.amenities.map((a) => ({
              gymId: newGym.id,
              name: a,
            })),
          });
        }

        // 4. Add images (if any)
        if (input.images?.length) {
          await tx.gymImage.createMany({
            data: input.images.map((img) => ({
              gymId: newGym.id,
              url: img.url,
              caption: img.caption,
              order: img.order,
            })),
          });
        }

        // 5. Add UserRole as ADMIN for this gym
        await tx.userRole.create({
          data: {
            userId: user.id,
            gymId: newGym.id,
            role: "ADMIN", // Must match your GymRole enum exactly
          },
        });

        return newGym;
      });

      return {
        success: true,
        data: gym,
        message: "Gym created successfully",
      } as ApiResponse<typeof gym>;
    }),

  /**
   * Paginated gyms with filters
   */
  getGyms: publicProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        search: z.string().optional(),
        status: z.nativeEnum(GymStatus).optional(),
        sortBy: z.enum(["name", "createdAt", "updatedAt"]).default("createdAt"),
        sortOrder: z.enum(["asc", "desc"]).default("desc"),
      })
    )
    .query(async ({ ctx, input }) => {
      const { page, limit, search, status, sortBy, sortOrder } = input;
      const skip = (page - 1) * limit;
      const where: any = {
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { address: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
          ],
        }),
        ...(status && { status }),
        deletedAt: null,
      };

      const [gyms, total] = await Promise.all([
        ctx.prisma.gym.findMany({
          where,
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            creator: true,
            amenities: true,
            images: { orderBy: { order: "asc" } },
            GymPlan: true,
            _count: { select: { userRoles: true, classes: true } },
          },
        }),
        ctx.prisma.gym.count({ where }),
      ]);
      const totalPages = Math.ceil(total / limit);

      return {
        data: gyms,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      } as PaginatedResponse<any>;
    }),

  /**
   * Get gym by ID
   */
  getGymById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const gym = await ctx.prisma.gym.findUnique({
        where: { id: input.id, deletedAt: null },
        include: {
          creator: true,
          admins: true,
          amenities: true,
          images: { orderBy: { order: "asc" } },
          GymPlan: { orderBy: { price: "asc" } },
          classes: {
            where: { startTime: { gte: new Date() } },
            take: 5,
            orderBy: { startTime: "asc" },
          },
          _count: {
            select: { userRoles: true, classes: true, routines: true },
          },
        },
      });
      return { success: true, data: gym };
    }),

  /**
   * Get gym by slug
   */
  getGymBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const gym = await ctx.prisma.gym.findUnique({
        where: { slug: input.slug, deletedAt: null },
        include: {
          creator: true,
          amenities: true,
          images: { orderBy: { order: "asc" } },
          GymPlan: { orderBy: { price: "asc" } },
        },
      });
      return { success: true, data: gym };
    }),

  /**
   * Update gym (admin only)
   */
  updateGym: protectedProcedure
    .input(
      z.object({
        id: z.string(),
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
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...updateData } = input;
      const gym = await ctx.prisma.gym.findUnique({
        where: { id },
        include: { creator: true, admins: true },
      });
      if (!gym)
        throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });

      const adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user!.id },
      });
      const isCreator = gym.creatorId === adminProfile?.id;
      const isAdmin = gym.admins.some((a) => a.userId === ctx.user!.id);
      if (!isCreator && !isAdmin)
        throw new TRPCError({ code: "FORBIDDEN", message: "No permission" });

      // Update slug if name changed
      let slugUpdate = {};
      if (updateData.name && updateData.name !== gym.name) {
        const newSlug = updateData.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "");
        const exists = await ctx.prisma.gym.findFirst({
          where: { slug: newSlug, id: { not: id } },
        });
        if (exists)
          throw new TRPCError({
            code: "CONFLICT",
            message: "Name creates duplicate URL.",
          });
        slugUpdate = { slug: newSlug };
      }

      const updatedGym = await ctx.prisma.gym.update({
        where: { id },
        data: { ...updateData, ...slugUpdate },
      });
      return {
        success: true,
        data: updatedGym,
        message: "Gym updated successfully",
      };
    }),

  /**
   * Soft delete gym (admin only)
   */
  deleteGym: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const gym = await ctx.prisma.gym.findUnique({
        where: { id: input.id },
        include: { creator: true, admins: true },
      });
      if (!gym)
        throw new TRPCError({ code: "NOT_FOUND", message: "Gym not found" });

      const adminProfile = await ctx.prisma.adminProfile.findUnique({
        where: { userId: ctx.user!.id },
      });
      const isCreator = gym.creatorId === adminProfile?.id;
      const isAdmin = gym.admins.some((a) => a.userId === ctx.user!.id);
      if (!isCreator && !isAdmin)
        throw new TRPCError({ code: "FORBIDDEN", message: "No permission" });

      await ctx.prisma.gym.update({
        where: { id: input.id },
        data: {
          deletedAt: new Date(),
          deletedByAdminId: adminProfile?.id,
          status: GymStatus.CLOSED,
        },
      });
      return { success: true, data: true, message: "Gym deleted" };
    }),

  /**
   * Gyms managed by current admin
   */
  getMyGyms: protectedProcedure.query(async ({ ctx }) => {
    // Check if user exists in context
    if (!ctx.user || !ctx.user.id) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "User not found in database. Please sign up first.",
      });
    }

    const adminProfile = await ctx.prisma.adminProfile.findUnique({
      where: { userId: ctx.user.id },
    });
    if (!adminProfile) return { success: true, data: [] };
    
    const gyms = await ctx.prisma.gym.findMany({
      where: {
        OR: [
          { creatorId: adminProfile.id },
          { admins: { some: { id: adminProfile.id } } },
        ],
        deletedAt: null,
      },
      include: {
        amenities: true,
        images: { orderBy: { order: "asc" } },
        GymPlan: true,
        _count: { select: { userRoles: true, classes: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: gyms };
  }),

  getAmenities: protectedProcedure.query(async ({ ctx }) => {
    const amenities = await ctx.prisma.gymAmenity.findMany();
    return { success: true, data: amenities };
  }),
});
