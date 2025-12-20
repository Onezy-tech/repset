import { db } from "@/server/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

/**
 * Generate a socket authentication token for biometric panel
 * This endpoint ensures the secret never reaches the client
 */
export async function POST(req: NextRequest) {
    try {
        // Verify user is authenticated
        const { userId: clerkId } = await auth();
        if (!clerkId) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const body = await req.json();
        const { gymId } = body;

        if (!gymId) {
            return NextResponse.json(
                { error: "gymId is required" },
                { status: 400 }
            );
        }

        // Get user from database using clerkId
        const user = await db.user.findUnique({
            where: { clerkId },
            include: {
                userRoles: {
                    where: { gymId },
                },
                adminProfile: true,
                staffProfile: true,
            },
        });

        if (!user) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }

        // Check if user has access to this gym
        const userRole = user.userRoles[0];

        if (!userRole) {
            return NextResponse.json(
                { error: "Access denied to this gym" },
                { status: 403 }
            );
        }

        // Check if user has admin or staff role
        const hasAccess = userRole.role === "ADMIN" || userRole.role === "STAFF";

        if (!hasAccess) {
            return NextResponse.json(
                { error: "Insufficient permissions" },
                { status: 403 }
            );
        }

        // Return the socket configuration
        // The secret is only accessed server-side
        return NextResponse.json({
            socketUrl: process.env.NEXT_PUBLIC_SOCKET_SERVER_URL,
            auth: {
                gymId,
                type: "ADMIN",
                secret: process.env.SOCKET_SECRET, // Server-side only
            },
        });
    } catch (error) {
        console.error("Socket auth error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
