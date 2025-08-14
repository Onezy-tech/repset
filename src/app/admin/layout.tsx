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
    <div className="h-screen w-full flex">
      {/* Sidebar - fixed width, full height */}

      <AdminSidebar />

      {/* Main content area - with left margin for sidebar */}
      <div className="flex-1 flex flex-col h-full max-w-[calc(100vw-10vw)]">
        {/* Header - fixed height */}
        <div className="h-16 sticky top-0 z-20 bg-gray-50 border-b border-gray-200">
          <AdminHeader />
        </div>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-4">
          {children}
        </main>
      </div>
    </div>
  );
}
