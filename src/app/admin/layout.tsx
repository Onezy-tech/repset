import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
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

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  const user = await getAdminProfileFromClerkId(session.user.id);
  if (!user) {
    redirect("/gym/register");
  }

  return (
    <div className="flex min-w-screen max-h-screen overflow-hidden bg-gray-50">
      <AdminSidebar />

      <div className="w-full h-screen flex flex-col overflow-auto scrollbar-hide">
        <AdminHeader />

        <main>{children}</main>
      </div>
    </div>
  );
}
