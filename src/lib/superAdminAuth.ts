// src/lib/superAdminAuth.ts

import { auth } from "@clerk/nextjs/server";
import { getUserByClerkId } from "@/lib/auth";
import { redirect } from "next/navigation";

/**
 * Verify if the current user is a SuperAdmin
 * This function should be used in server components and API routes
 */
export async function verifySuperAdminAccess(): Promise<{
  isAuthorized: boolean;
  user?: any;
  error?: string;
}> {
  try {
    const { userId } = await auth();

    // Check if user is authenticated
    if (!userId) {
      return {
        isAuthorized: false,
        error: "User not authenticated",
      };
    }

    // Get user data from database
    const user = await getUserByClerkId(userId);
    
    // Check if user exists and has superadmin platform role
    if (!user || user.platformRoles !== "SUPERADMIN") {
      return {
        isAuthorized: false,
        error: "Insufficient permissions",
      };
    }

    return {
      isAuthorized: true,
      user,
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error verifying super admin access:", error);
    return {
      isAuthorized: false,
      error: "Internal server error",
    };
  }
}

/**
 * Server action to ensure SuperAdmin access with redirect
 * Use this in page components where you want to redirect unauthorized users
 */
export async function requireSuperAdminAccess() {
  const { isAuthorized, user } = await verifySuperAdminAccess();
  
  if (!isAuthorized) {
    redirect("/"); // Redirect to home if not superadmin
  }
  
  return user;
}

/**
 * Check if user has SuperAdmin role without throwing or redirecting
 * Useful for conditional rendering
 */
export async function isSuperAdmin(): Promise<boolean> {
  const { isAuthorized } = await verifySuperAdminAccess();
  return isAuthorized;
}
