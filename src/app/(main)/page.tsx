import MainPage from "@/components/main/home/MainPage";
import { checkForPendingInvitations, getServerAuthSession } from "@/lib/auth";
import { generateMetadata as genMeta } from "@/lib/seo";
import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = genMeta({
  title: "Repset - Modern Gym Management Platform",
  description: "Transform your gym with Repset - the all-in-one gym management platform. Manage memberships, track workouts, process payments, and grow your fitness business with ease.",
  keywords: [
    "gym management software",
    "fitness center management",
    "gym membership system",
    "workout tracking app",
    "gym payment processing",
    "fitness business software",
    "gym CRM software",
    "member management system",
    "gym scheduling software",
    "fitness club management",
  ],
  url: "/",
  canonical: "/",
});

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
