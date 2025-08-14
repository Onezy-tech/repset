// app/admin/page.tsx   ← server component
import { prisma } from "@/db";
import {
  getAdminProfileFromClerkId,
  getServerAuthSession,
  getUserByClerkId,
  checkForPendingInvitations,
} from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  const session = await getServerAuthSession();
  if (!session) redirect("/auth/signin");

  // Check for pending invitations before proceeding
  const pendingInviteId = await checkForPendingInvitations(session.user.id);
  if (pendingInviteId) {
    redirect(`/invitations/accept/${pendingInviteId}`);
  }

  const user = await getAdminProfileFromClerkId(session.user.id);
  if (!user) {
    redirect("/gym/register");
  }

  const gyms = await prisma.gym.findMany({
    where: {
      creatorId: user.id,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (gyms.length > 0) {
    redirect(`/admin/${gyms[0].id}/dashboard`);
  } else {
    redirect("/gym/register");
  }


}
