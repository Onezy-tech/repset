import MainPage from "@/components/main/home/MainPage";
import { getServerAuthSession, checkForPendingInvitations } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  // Check for authenticated users with pending invitations
  const session = await getServerAuthSession();
  if (session) {
    const pendingInviteId = await checkForPendingInvitations(session.user.id);
    if (pendingInviteId) {
      redirect(`/invitations/accept/${pendingInviteId}`);
    }
  }

  return <MainPage />;
}
