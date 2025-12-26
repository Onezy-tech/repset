// src/lib/gymUtils.ts

export interface GymOption {
  id: string;
  name: string;
  status: string;
  role: "ADMIN" | "STAFF" | "MEMBER";
  roleSource: "admin" | "staff" | "member" | "userRole";
}

interface UserWithRoles {
  adminProfile?: {
    createdGyms: Array<{ id: string; name: string; status: string; createdAt?: Date }>;
    managedGyms: Array<{ id: string; name: string; status: string; createdAt?: Date }>;
  } | null;
  memberProfile?: {
    gymSubscriptions: Array<{
      plan: {
        gym: { id: string; name: string; status: string } | null;
      };
    }>;
  } | null;
  staffProfile?: {
    roleAssignments: Array<{
      roleDefinition: {
        gym: { id: string; name: string; status: string } | null;
      };
    }>;
  } | null;
  userRoles?: Array<{
    role: "ADMIN" | "STAFF" | "MEMBER";
    gym: { id: string; name: string; status: string } | null;
  }> | null;
}

export function extractAllUserGyms(userWithRoles: UserWithRoles): GymOption[] {
  const gyms: GymOption[] = [];
  const seenGymIds = new Set<string>();

  // Priority 1: Admin Profile - Created and Managed Gyms
  if (userWithRoles.adminProfile) {
    const { createdGyms, managedGyms } = userWithRoles.adminProfile;

    // Add created gyms
    createdGyms.forEach((gym) => {
      if (!seenGymIds.has(gym.id)) {
        gyms.push({
          id: gym.id,
          name: gym.name,
          status: gym.status,
          role: "ADMIN",
          roleSource: "admin",
        });
        seenGymIds.add(gym.id);
      }
    });

    // Add managed gyms (if not already added as created)
    managedGyms.forEach((gym) => {
      if (!seenGymIds.has(gym.id)) {
        gyms.push({
          id: gym.id,
          name: gym.name,
          status: gym.status,
          role: "ADMIN",
          roleSource: "admin",
        });
        seenGymIds.add(gym.id);
      }
    });
  }

  // Priority 2: Staff Profile
  if (userWithRoles.staffProfile) {
    userWithRoles.staffProfile.roleAssignments.forEach((assignment) => {
      const gym = assignment.roleDefinition.gym;
      if (gym && !seenGymIds.has(gym.id)) {
        gyms.push({
          id: gym.id,
          name: gym.name,
          status: gym.status,
          role: "STAFF",
          roleSource: "staff",
        });
        seenGymIds.add(gym.id);
      }
    });
  }

  // Priority 3: Member Profile
  if (userWithRoles.memberProfile) {
    userWithRoles.memberProfile.gymSubscriptions.forEach((subscription) => {
      const gym = subscription.plan.gym;
      if (gym && !seenGymIds.has(gym.id)) {
        gyms.push({
          id: gym.id,
          name: gym.name,
          status: gym.status,
          role: "MEMBER",
          roleSource: "member",
        });
        seenGymIds.add(gym.id);
      }
    });
  }

  // Priority 4: UserRoles (fallback)
  if (userWithRoles.userRoles) {
    userWithRoles.userRoles.forEach((userRole) => {
      const gym = userRole.gym;
      if (gym && !seenGymIds.has(gym.id)) {
        gyms.push({
          id: gym.id,
          name: gym.name,
          status: gym.status,
          role: userRole.role,
          roleSource: "userRole",
        });
        seenGymIds.add(gym.id);
      }
    });
  }

  // Sort gyms: ACTIVE and ON_TRIAL first, then by role priority (ADMIN > STAFF > MEMBER)
  return gyms.sort((a, b) => {
    // First sort by status (ACTIVE and ON_TRIAL first)
    const activeStatuses = ["ACTIVE", "ON_TRIAL"];
    const aIsActive = activeStatuses.includes(a.status);
    const bIsActive = activeStatuses.includes(b.status);

    if (aIsActive && !bIsActive) return -1;
    if (bIsActive && !aIsActive) return 1;

    // Then sort by role priority
    const rolePriority = { ADMIN: 3, STAFF: 2, MEMBER: 1 };
    const aPriority = rolePriority[a.role] || 0;
    const bPriority = rolePriority[b.role] || 0;

    return bPriority - aPriority;
  });
}

export function getPreferredGym(gyms: GymOption[]): GymOption | null {
  if (gyms.length === 0) return null;

  // Check localStorage for last selected gym
  if (typeof window !== "undefined") {
    const lastSelectedGymId = localStorage.getItem("lastSelectedGym");
    if (lastSelectedGymId) {
      const lastGym = gyms.find((gym) => gym.id === lastSelectedGymId);
      if (lastGym && (lastGym.status === "ACTIVE" || lastGym.status === "ON_TRIAL")) {
        return lastGym;
      }
    }
  }

  // Return the first gym (already sorted by priority)
  return gyms[0] || null;
}