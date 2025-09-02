import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/db";
import { getUserByClerkId } from "@/lib/auth";

// Get bridge devices for a gym - v1 API
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          error: "Unauthorized",
          message: "Authentication required",
        },
        { status: 401 }
      );
    }

    const user = await getUserByClerkId(userId);
    const internalUserId = user?.id;

    if (!internalUserId) {
      return NextResponse.json(
        {
          error: "Unauthorized",
          message: "Authentication required",
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const gymId = searchParams.get("gymId");

    if (!gymId) {
      return NextResponse.json(
        {
          error: "Bad Request",
          message: "gymId parameter is required",
        },
        { status: 400 }
      );
    }

    // Verify user has access to this gym
    const gym = await prisma.gym.findFirst({
      where: {
        id: gymId,
        OR: [
          // Check if user is the creator (through AdminProfile)
          {
            creator: {
              userId: internalUserId,
            },
          },
          // Check if user is an admin of this gym (through AdminProfile)
          {
            admins: {
              some: {
                userId: userId,
              },
            },
          },
          // Check if user has any role in this gym (ADMIN, STAFF, or MEMBER)
          {
            userRoles: {
              some: {
                userId: userId,
                role: {
                  in: ["ADMIN", "STAFF", "MEMBER"],
                },
              },
            },
          },
        ],
      },
      include: {
        creator: true,
        admins: true,
        userRoles: {
          where: { userId: internalUserId },
        },
      },
    });

    if (!gym) {
      // Additional debug: Check if gym exists at all
      const gymExists = await prisma.gym.findUnique({
        where: { id: gymId },
        select: { id: true, name: true },
      });

      return NextResponse.json(
        {
          error: "Forbidden",
          message: "Access denied to this gym",
        },
        { status: 403 }
      );
    }

    // Get bridge devices for this gym
    const bridgeDevices = await prisma.bridgeDevice.findMany({
      where: {
        gymId: gymId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      devices: bridgeDevices,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Internal server error",
        message: "Failed to fetch bridge devices",
      },
      { status: 500 }
    );
  }
}
