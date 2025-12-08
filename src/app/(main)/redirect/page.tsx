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

const page = async ({ searchParams }: PageProps) => {
  const session = await getServerAuthSession();

  if (!session) redirect("/sign-in");

  // Check if user wants to force gym selection
  const resolvedSearchParams = await searchParams;
  const forceSelect = resolvedSearchParams.select === "true";

  // Check for QR check-in redirect (stored in session after sign-in)
  // Note: This would need to be handled client-side since we can't access sessionStorage server-side
  // The client-side redirect is already handled in the QR check-in page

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

  // If user has no gyms, check if they have admin profile for gym registration
  if (allGyms.length === 0) {
    if (userWithRoles.adminProfile) {
      redirect("/gym/register");
    } else {
      redirect("/gym/register");
    }
  }

  // If user has multiple gyms OR force selection is requested, redirect to gym selection page
  if (allGyms.length > 1 || (forceSelect && allGyms.length > 0)) {
    redirect("/gym/select");
  }

  // If user has exactly one gym, redirect to it
  if (allGyms.length === 1) {
    const gym = allGyms[0];
    if (gym) {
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
  redirect("/explore");
};

export default page;
