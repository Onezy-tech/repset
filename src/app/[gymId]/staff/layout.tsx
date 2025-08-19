import AutoSidebar from "@/components/ui/AutoSidebar";
import AutoHeader from "@/components/ui/AutoHeader";
import { prisma } from "@/db";
import {
  getAdminProfileFromClerkId,
  getServerAuthSession,
  getUserByClerkId,
  checkForPendingInvitations,
} from "@/lib/auth";
import { isSuperAdmin } from "@/lib/superAdminAuth";
import { redirect } from "next/navigation";
import React from "react";

export default async function StaffLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ gymId: string }>;
}) {
  const { gymId } = await params;
  const session = await getServerAuthSession();
  if (!session) redirect("/auth/signin");

  // Check for pending invitations before proceeding
  const pendingInviteId = await checkForPendingInvitations(session.user.id);
  if (pendingInviteId) {
    redirect(`/invitations/accept/${pendingInviteId}`);
  }

  const userId = await getUserByClerkId(session.user.id);
  if (!userId) {
    redirect("/auth/signin");
  }

  const SuperAdmin = await isSuperAdmin();
  if (SuperAdmin) {
    redirect("/superadmin");
  }

  // Note: For staff, we might want to check for staff profile instead of admin profile
  // This should be updated based on your auth logic for staff users
  const user = await getAdminProfileFromClerkId(session.user.id);
  if (!user) {
    redirect("/gym/register");
  }

  return (
    <div className="flex min-w-screen max-h-screen overflow-hidden bg-gray-50">
      <div className="flex-1" >
        <AutoSidebar />
      </div>

      <div className="w-full h-screen flex flex-col overflow-auto scrollbar-hide">
        <AutoHeader />

        <main className="p-4">{children}</main>
      </div>
    </div>
  );
}
