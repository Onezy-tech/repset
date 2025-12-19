import GymSelector from "@/components/gym/GymSelector";
import { getServerAuthSession, getUserProfilesAndRoles } from "@/lib/auth";
import { extractAllUserGyms } from "@/lib/gymUtils";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function GymSelectPage() {
  const session = await getServerAuthSession();
  if (!session) {
    redirect("/sign-in");
  }

  // Get user profile and role information
  const userWithRoles = await getUserProfilesAndRoles(session.user.id);
  if (!userWithRoles) {
    redirect("/sign-in");
  }

  // Extract all gyms the user has access to
  const allGyms = extractAllUserGyms(userWithRoles);

  // If user has no gyms, redirect to explore
  if (allGyms.length === 0) {
    redirect("/explore");
  }

  // If user has only one gym, redirect directly
  if (allGyms.length === 1) {
    const gym = allGyms[0];
    if (gym) {
      let redirectUrl = "";

      switch (gym.role) {
        case "ADMIN":
          redirectUrl = `/${gym.id}/admin/dashboard`;
          break;
        case "STAFF":
          redirectUrl = `/${gym.id}/staff/dashboard`;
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

  // Get user email for display
  let userEmail = "";
  try {
    const clerkUser = await currentUser();
    userEmail = clerkUser?.emailAddresses[0]?.emailAddress || "";
  } catch (error) {

  }

  return <GymSelector gyms={allGyms} userEmail={userEmail} />;
}
