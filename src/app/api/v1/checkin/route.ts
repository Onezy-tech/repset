import { prisma } from "@/db";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const checkinSchema = z.object({
  memberId: z.string().optional(),
  gymId: z.string().optional(),
  rfidTag: z.string().optional(),
  qrCode: z.string().optional(),
  externalUserId: z.string().optional(), // For fingerprint authentication
  authMethod: z.enum(["MANUAL", "RFID", "QR", "FINGERPRINT"]).default("MANUAL"),
  eventType: z.enum(["ENTRY", "EXIT"]).default("ENTRY"),
  timestamp: z.string().optional(),
  confidence: z.number().min(0).max(100).optional(), // For fingerprint confidence
});

// Member check-in/check-out endpoint - v1 API
export async function POST(request: NextRequest) {
  try {
    // Extract device authentication from headers
    const deviceId = request.headers.get("X-Device-ID");
    const deviceKey = request.headers.get("X-Device-Key");

    if (!deviceId || !deviceKey) {
      return NextResponse.json(
        {
          error: "Missing device credentials",
          message: "Device ID and Device Key are required in headers",
        },
        { status: 401 }
      );
    }

    // Verify device credentials
    const bridgeDevice = await prisma.bridgeDevice.findUnique({
      where: { deviceId },
      include: { gym: true },
    });

    if (!bridgeDevice || bridgeDevice.deviceKey !== deviceKey) {
      return NextResponse.json(
        {
          error: "Invalid device credentials",
          message: "Device not found or invalid credentials",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    console.log("Check-in request received:", JSON.stringify(body, null, 2));

    const validatedData = checkinSchema.parse(body);
    const timestamp = validatedData.timestamp
      ? new Date(validatedData.timestamp)
      : new Date();

    let member;
    let gymId = validatedData.gymId || bridgeDevice.gymId;

    // Handle different authentication methods
    if (
      validatedData.authMethod === "FINGERPRINT" &&
      validatedData.externalUserId
    ) {
      // Find user by fingerprint
      const enrollment = await prisma.fingerprintEnrollment.findUnique({
        where: {
          externalUserId_bridgeDeviceId: {
            externalUserId: validatedData.externalUserId,
            bridgeDeviceId: bridgeDevice.id,
          },
        },
        include: {
          user: {
            include: {
              userRoles: {
                where: { gymId: bridgeDevice.gymId },
              },
            },
          },
        },
      });

      if (!enrollment || !enrollment.isActive) {
        return NextResponse.json(
          {
            error: "Fingerprint not recognized",
            message: "No active enrollment found for this fingerprint",
          },
          { status: 404 }
        );
      }

      member = enrollment.user;
      gymId = bridgeDevice.gymId;

      // Update last used timestamp
      await prisma.fingerprintEnrollment.update({
        where: { id: enrollment.id },
        data: { lastUsedAt: timestamp },
      });
    } else if (validatedData.memberId) {
      // Traditional member ID lookup
      member = await prisma.user.findFirst({
        where: {
          id: validatedData.memberId,
          userRoles: {
            some: {
              gymId: gymId,
              role: { in: ["MEMBER", "STAFF", "ADMIN"] },
            },
          },
        },
        include: {
          userRoles: {
            where: { gymId: gymId },
          },
        },
      });
    } else {
      return NextResponse.json(
        {
          error: "Missing authentication data",
          message:
            "Either memberId or externalUserId (for fingerprint) is required",
        },
        { status: 400 }
      );
    }

    if (!member) {
      return NextResponse.json(
        {
          error: "Member not found",
          message: "Member does not exist or does not have access to this gym",
        },
        { status: 404 }
      );
    }

    // Verify the gym matches the device's gym (only if gymId was provided)
    if (validatedData.gymId && validatedData.gymId !== bridgeDevice.gymId) {
      return NextResponse.json(
        {
          error: "Gym mismatch",
          message: "The specified gym does not match the device's assigned gym",
        },
        { status: 403 }
      );
    }

    if (validatedData.eventType === "ENTRY") {
      // Check if member already has an active session
      const activeSession = await prisma.attendance.findFirst({
        where: {
          userId: member.id,
          gymId: gymId,
          checkOutAt: null,
        },
        orderBy: {
          checkInAt: "desc",
        },
      });

      if (activeSession) {
        return NextResponse.json(
          {
            error: "Already checked in",
            message: "Member is already checked in",
            activeSession: {
              id: activeSession.id,
              checkInAt: activeSession.checkInAt,
            },
          },
          { status: 409 }
        );
      }

      // Create new check-in record
      const attendance = await prisma.attendance.create({
        data: {
          userId: member.id,
          gymId: gymId,
          bridgeDeviceId: bridgeDevice.id,
          checkInAt: timestamp,
          source: "MANUAL", // You may want to add 'BRIDGE' to your enum
        },
      });

      console.log(
        `Member ${member.id} checked in at ${timestamp} via ${validatedData.authMethod}`
      );

      return NextResponse.json({
        success: true,
        message: `Welcome ${member.name}! Check-in successful`,
        attendance: {
          id: attendance.id,
          checkInAt: attendance.checkInAt,
          member: {
            id: member.id,
            name: member.name,
            email: member.email,
          },
        },
        authentication: {
          method: validatedData.authMethod,
          confidence: validatedData.confidence,
          externalUserId: validatedData.externalUserId,
        },
      });
    } else if (validatedData.eventType === "EXIT") {
      // Find the most recent check-in without check-out
      const activeSession = await prisma.attendance.findFirst({
        where: {
          userId: member.id,
          gymId: gymId,
          checkOutAt: null,
        },
        orderBy: {
          checkInAt: "desc",
        },
      });

      if (!activeSession) {
        return NextResponse.json(
          {
            error: "No active session",
            message: "Member is not currently checked in",
          },
          { status: 404 }
        );
      }

      // Update the attendance record with check-out time
      const updatedAttendance = await prisma.attendance.update({
        where: { id: activeSession.id },
        data: {
          checkOutAt: timestamp,
        },
      });

      console.log(
        `Member ${member.id} checked out at ${timestamp} via ${validatedData.authMethod}`
      );

      return NextResponse.json({
        success: true,
        message: `Goodbye ${member.name}! Check-out successful`,
        attendance: {
          id: updatedAttendance.id,
          checkInAt: updatedAttendance.checkInAt,
          checkOutAt: updatedAttendance.checkOutAt,
          duration:
            updatedAttendance.checkOutAt && updatedAttendance.checkInAt
              ? Math.round(
                  (updatedAttendance.checkOutAt.getTime() -
                    updatedAttendance.checkInAt.getTime()) /
                    1000 /
                    60
                )
              : null,
          member: {
            id: member.id,
            name: member.name,
            email: member.email,
          },
        },
        authentication: {
          method: validatedData.authMethod,
          confidence: validatedData.confidence,
          externalUserId: validatedData.externalUserId,
        },
      });
    } else {
      return NextResponse.json(
        {
          error: "Invalid event type",
          message: "Event type must be either ENTRY or EXIT",
        },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Error processing check-in:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid request data",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "Internal server error",
        message: "Failed to process check-in request",
      },
      { status: 500 }
    );
  }
}

// Get member's current status
export async function GET(request: NextRequest) {
  try {
    // Extract device authentication from headers
    const deviceId = request.headers.get("X-Device-ID");
    const deviceKey = request.headers.get("X-Device-Key");

    if (!deviceId || !deviceKey) {
      return NextResponse.json(
        {
          error: "Missing device credentials",
          message: "Device ID and Device Key are required in headers",
        },
        { status: 401 }
      );
    }

    // Verify device credentials
    const bridgeDevice = await prisma.bridgeDevice.findUnique({
      where: { deviceId },
      include: { gym: true },
    });

    if (!bridgeDevice || bridgeDevice.deviceKey !== deviceKey) {
      return NextResponse.json(
        {
          error: "Invalid device credentials",
          message: "Device not found or invalid credentials",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get("memberId");
    const gymId = searchParams.get("gymId");

    if (!memberId || !gymId) {
      return NextResponse.json(
        {
          error: "Missing parameters",
          message: "memberId and gymId are required",
        },
        { status: 400 }
      );
    }

    // Verify the gym matches the device's gym
    if (gymId !== bridgeDevice.gymId) {
      return NextResponse.json(
        {
          error: "Gym mismatch",
          message: "The specified gym does not match the device's assigned gym",
        },
        { status: 403 }
      );
    }

    // Get member's current status
    const activeSession = await prisma.attendance.findFirst({
      where: {
        userId: memberId,
        gymId: gymId,
        checkOutAt: null,
      },
      orderBy: {
        checkInAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      isCheckedIn: !!activeSession,
      activeSession: activeSession
        ? {
            id: activeSession.id,
            checkInAt: activeSession.checkInAt,
            duration: Math.round(
              (new Date().getTime() - activeSession.checkInAt.getTime()) /
                1000 /
                60
            ),
            member: activeSession.user,
          }
        : null,
    });
  } catch (error) {
    console.error("Error getting member status:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: "Failed to get member status",
      },
      { status: 500 }
    );
  }
}
