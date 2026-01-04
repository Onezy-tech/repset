import {
  checkForPendingInvitations,
  getServerAuthSession,
  getUserByClerkId,
  getUserProfilesAndRoles,
} from "@/lib/auth";
import { extractAllUserGyms } from "@/lib/gymUtils";
import { isSuperAdmin } from "@/lib/superAdminAuth";
import { redirect } from "next/navigation";

interface PageProps {
  searchParams: { [key: string]: string | string[] | undefined };
}

// This forces the page to be dynamic and prevents any UI flash
export const dynamic = 'force-dynamic';

const page = async ({ searchParams }: PageProps) => {
  const session = await getServerAuthSession();

  if (!session) redirect("/sign-in");

  // Check if user wants to force gym selection
  const resolvedSearchParams = await searchParams;
  const forceSelect = resolvedSearchParams.select === "true";

  // Check for pending invitations before proceeding
  const pendingInviteId = await checkForPendingInvitations(session.user.id);
  if (pendingInviteId) {
    redirect(`/invitations/accept/${pendingInviteId}`);
  }

  const userId = await getUserByClerkId(session.user.id);

  if (!userId) {
    redirect("/sign-in");
  }

  // Check for Super Admin first (highest priority)
  const SuperAdmin = await isSuperAdmin();
  if (SuperAdmin) {
    redirect("/superadmin");
  }

  // Get comprehensive user profile and role information
  const userWithRoles = await getUserProfilesAndRoles(session.user.id);
  if (!userWithRoles) {
    redirect("/sign-in");
  }

  // Extract all gyms the user has access to
  const allGyms = extractAllUserGyms(userWithRoles);

  // If user has no gyms, redirect to gym registration
  if (allGyms.length === 0) {
    redirect("/gym/register");
  }

  // If user has multiple gyms OR force selection is requested, redirect to gym selection page
  if (allGyms.length > 1 || (forceSelect && allGyms.length > 0)) {
    redirect("/gym/select");
  }

  // If user has exactly one gym, redirect based on status and role
  if (allGyms.length === 1) {
    const gym = allGyms[0];
    if (gym) {
      // Check if gym is pending - redirect to pending page
      if (gym.status === "PENDING") {
        redirect(`/gym/pending?gymId=${gym.id}`);
      }

      // Check if gym is suspended or closed
      if (gym.status === "SUSPENDED") {
        redirect(`/gym/suspended?gymId=${gym.id}`);
      }

      if (gym.status === "CLOSED") {
        redirect(`/gym/closed?gymId=${gym.id}`);
      }

      // For active/trial gyms, redirect to appropriate dashboard
      let redirectUrl = "";

      switch (gym.role) {
        case "ADMIN":
          redirectUrl = `/${gym.id}/admin/dashboard`;
          break;
        case "STAFF":
          redirectUrl = `/${gym.id}/staff/attendance`;
          break;
        case "MEMBER":
          redirectUrl = `/${gym.id}/member/me/dashboard`;
          break;
        default:
          redirectUrl = `/${gym.id}/member/me/dashboard`;
      }

      redirect(redirectUrl);
    }
  }

  // Fallback - should not reach here
  redirect("/gym/register");
};

export default page;
