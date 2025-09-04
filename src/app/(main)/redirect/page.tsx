import {
    checkForPendingInvitations,
    getServerAuthSession,
    getUserByClerkId,
    getUserProfilesAndRoles,
} from "@/lib/auth";
import { isSuperAdmin } from "@/lib/superAdminAuth";
import { redirect } from "next/navigation";

type Props = {};

const page = async (props: Props) => {
  const session = await getServerAuthSession();
  if (!session) redirect("/sign-in");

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

  // Priority 1: Admin Profile - Check for gym admin access
  if (userWithRoles.adminProfile) {
    const { createdGyms, managedGyms } = userWithRoles.adminProfile;

    // Combine created and managed gyms, prioritizing created gyms
    const allAdminGyms = [
      ...createdGyms,
      ...managedGyms.filter(
        (managed) => !createdGyms.some((created) => created.id === managed.id)
      ),
    ];


    if (allAdminGyms.length > 0) {
      // Redirect to the most recently created/managed gym's admin dashboard
      redirect(`/${allAdminGyms[0]?.id}/admin/dashboard`);
    } else {
      // Admin exists but has no gyms, redirect to gym registration
      redirect("/gym/register");
    }
  }

  // Priority 2: Member Profile - Check for active gym memberships
  if (userWithRoles.memberProfile) {
    const activeSubscriptions =
      userWithRoles.memberProfile.gymSubscriptions.filter(
        (sub) => sub.plan.gym && sub.plan.gym.status === "ACTIVE"
      );

    if (activeSubscriptions.length > 0) {
      const gymId = activeSubscriptions[0]?.plan.gym?.id;
      if (gymId) {
        redirect(`/${gymId}/member/me/dashboard`);
      }
    }
  }

  // Priority 3: Staff Profile - Check for active staff roles
  if (userWithRoles.staffProfile) {
    const activeRoleAssignments =
      userWithRoles.staffProfile.roleAssignments.filter(
        (assignment) =>
          assignment.roleDefinition.gym &&
          assignment.roleDefinition.gym.status === "ACTIVE"
      );

    if (activeRoleAssignments.length > 0) {
      const gymId = activeRoleAssignments[0]?.roleDefinition.gym?.id;
      if (gymId) {
        redirect(`/${gymId}/staff/dashboard`);
      }
    }
  }

  // Priority 4: UserRoles - Check for any gym-specific roles (fallback)
  if (userWithRoles.userRoles && userWithRoles.userRoles.length > 0) {
    const activeUserRoles = userWithRoles.userRoles.filter(
      (role) => role.gym && role.gym.status === "ACTIVE"
    );

    if (activeUserRoles.length > 0) {
      const role = activeUserRoles[0];
      const gymId = role?.gym?.id;

      if (role && gymId) {
        // Redirect based on role type
        switch (role.role) {
        case "ADMIN":
          redirect(`/${gymId}/admin/dashboard`);
        case "STAFF":
          redirect(`/${gymId}/staff/dashboard`);
        case "MEMBER":
          redirect(`/${gymId}/member/me/dashboard`);
        default:
          redirect(`/${gymId}/member/me/dashboard`);
        }
      }
    }
  }

  // If user exists but has no active profiles or roles, redirect to explore page
  // This could happen for new users who haven't set up any profiles yet
  redirect("/explore");
};

export default page;
