import type { RouteProtectionConfig } from "@/types/service";

/**
 * Configuration for route protection
 * Centralized configuration makes it easy to modify protection rules
 */
export const ROUTE_PROTECTION_CONFIG: RouteProtectionConfig = {
  requireProfileCompletion: true,
  allowedIncompleteRoutes: [
    '/profile',
    '/api/',
    '/sign-in',
    '/sign-up',
    '/invitations/',
    '/redirect'
  ],
  redirectPath: '/profile'
};

/**
 * Check if a route should be protected by profile completion
 */
export function shouldProtectRoute(pathname: string): boolean {
  // Don't protect if profile completion is disabled
  if (!ROUTE_PROTECTION_CONFIG.requireProfileCompletion) {
    return false;
  }
  
  // Check if route is in allowed incomplete routes
  return !ROUTE_PROTECTION_CONFIG.allowedIncompleteRoutes.some(route => 
    pathname.includes(route)
  );
}

/**
 * Generate redirect URL for incomplete profiles
 */
export function getProfileRedirectUrl(gymId?: string): string {
  if (gymId) {
    return `/${gymId}/member/me/profile`;
  }
  return '/profile/complete';
}

/**
 * Extract gym ID from pathname
 */
export function extractGymIdFromPath(pathname: string): string | null {
  const gymIdMatch = pathname.match(/^\/([^\/]+)\/member/);
  return gymIdMatch ? gymIdMatch[1] || null : null;
}
