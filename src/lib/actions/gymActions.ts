"use server";

import { getServerAuthSession, getUserProfilesAndRoles } from "@/lib/auth";
import { extractAllUserGyms } from "@/lib/gymUtils";

export async function getUserGyms() {
  try {
    const session = await getServerAuthSession();
    if (!session) {
      return { success: false, error: "Not authenticated" };
    }

    const userWithRoles = await getUserProfilesAndRoles(session.user.id);
    if (!userWithRoles) {
      return { success: false, error: "User not found" };
    }

    const gyms = extractAllUserGyms(userWithRoles);
    
    return { 
      success: true, 
      gyms: gyms.map(gym => ({
        id: gym.id,
        name: gym.name,
        status: gym.status,
        role: gym.role,
        roleSource: gym.roleSource
      }))
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching user gyms:", error);
    return { success: false, error: "Failed to fetch gyms" };
  }
}
