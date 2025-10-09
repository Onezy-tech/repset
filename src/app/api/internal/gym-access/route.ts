import { NextRequest, NextResponse } from "next/server";
import { checkGymAccess } from "@/lib/gym-security";

export async function GET(request: NextRequest) {
  try {
    const gymId = request.nextUrl.searchParams.get("gymId");
    
    if (!gymId) {
      return NextResponse.json(
        { error: "Gym ID is required" },
        { status: 400 }
      );
    }

    const gymAccess = await checkGymAccess(gymId);
    
    return NextResponse.json(gymAccess);
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error checking gym access:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Force the route to run on Node.js runtime (not Edge)
export const runtime = 'nodejs';
