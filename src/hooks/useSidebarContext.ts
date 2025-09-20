import { usePathname } from "next/navigation";
import { useMemo } from "react";

export type UserRole = 'superadmin' | 'admin' | 'staff' | 'member';

interface SidebarContext {
  role: UserRole;
  gymId?: string;
  userId?: string;
}

/**
 * Hook to determine the current user's role and context based on the URL path
 * This helps the unified sidebar render the appropriate navigation
 */
export function useSidebarContext(): SidebarContext {
  const pathname = usePathname();

  return useMemo(() => {
    const segments = (pathname || '').split("/").filter(Boolean);

    // SuperAdmin routes: /superadmin/*
    if (segments[0] === "superadmin") {
      return { role: 'superadmin' };
    }

    // Admin routes: /{gymId}/admin/*
    if (segments.length >= 2 && segments[1] === "admin") {
      return {
        role: 'admin',
        gymId: segments[0],
      };
    }

    // Staff routes: /{gymId}/staff/*
    if (segments.length >= 2 && segments[1] === "staff") {
      return {
        role: 'staff',
        gymId: segments[0],
      };
    }

    // Member routes: /{gymId}/member/{userId}/* or /{gymId}/member/me/*
    if (segments.length >= 3 && segments[1] === "member") {
      return {
        role: 'member',
        gymId: segments[0],
        userId: segments[2] === "me" ? segments[2] : segments[2],
      };
    }

    // Default fallback - this shouldn't happen in normal usage
    // but provides a safe default
    return { role: 'member' };
  }, [pathname]);
}
