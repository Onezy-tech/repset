import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/db";
import { z } from "zod";

const pairDeviceSchema = z.object({
  pairCode: z.string().min(6),
  hostname: z.string().optional().default("unknown-bridge"),
  platform: z.string().optional().default("unknown"),
  version: z.string().optional().default("1.0.0"),
  tier: z.string().optional().default("normal"),
});

// Bridge device pairing endpoint - v1 API
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Raw pairing request received:", JSON.stringify(body, null, 2));

    const validatedData = pairDeviceSchema.parse(body);
    console.log("Validated data:", JSON.stringify(validatedData, null, 2));

    // Find the gym using the pair code
    const gym = await prisma.gym.findFirst({
      where: {
        pairCode: validatedData.pairCode,
      },
    });

    if (!gym) {
      console.log("Invalid pair code:", validatedData.pairCode);
      return NextResponse.json(
        {
          error: "Invalid pair code",
          message: "The provided pair code does not match any gym",
        },
        { status: 404 }
      );
    }

    // Generate device credentials
    const deviceId = generateDeviceId();
    const deviceKey = generateDeviceKey();

    // First create or find a bridge deployment for this gym
    let deployment = await prisma.bridgeDeployment.findUnique({
      where: { gymId: gym.id }
    });
    
    if (!deployment) {
      deployment = await prisma.bridgeDeployment.create({
        data: {
          gymId: gym.id,
          deviceId,
          deviceKey,
          pairCode: validatedData.pairCode,
          status: 'active',
          platform: validatedData.platform,
          version: validatedData.version
        }
      });
    }

    // Create bridge device record
    const bridgeDevice = await prisma.bridgeDevice.create({
      data: {
        deploymentId: deployment.id,
        deviceId,
        deviceKey,
        hostname: validatedData.hostname,
        deviceType: 'bridge',
        platform: validatedData.platform,
        version: validatedData.version,
        tier: validatedData.tier,
        gymId: gym.id,
        status: "PAIRED",
      },
    });

    console.log("Device paired successfully:", bridgeDevice.deviceId);

    return NextResponse.json({
      success: true,
      deviceId,
      deviceKey,
      serverUrl: process.env.NEXT_PUBLIC_APP_URL || "https://repset.onezy.in",
      config: {
        gymId: gym.id,
        gymName: gym.name,
        webhookUrl: `${
          process.env.NEXT_PUBLIC_APP_URL || "https://repset.onezy.in"
        }/api/v1/bridge/events`,
      },
    });
  } catch (error) {
    console.error("Error pairing device:", error);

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
        message: "An unexpected error occurred during device pairing",
      },
      { status: 500 }
    );
  }
}

function generateDeviceId(): string {
  return `bridge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateDeviceKey(): string {
  const crypto = require("crypto");
  return crypto.randomBytes(32).toString("hex");
}
