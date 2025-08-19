import React from "react";
import { redirect, notFound } from "next/navigation";
import {
  getServerAuthSession,
  checkForPendingInvitations,
  verifyUserGymAccess,
} from "@/lib/auth";
import AutoSidebar from "@/components/ui/AutoSidebar";
import AutoHeader from "@/components/ui/AutoHeader";

interface UserGymLayoutProps {
  children: React.ReactNode;
  params: Promise<{
    gymId: string;
    userId: string;
  }>;
}

export default async function UserGymLayout({
  children,
  params,
}: UserGymLayoutProps) {
  const { gymId, userId } = await params;

  // Get current authenticated session
  const session = await getServerAuthSession();
  if (!session) {
    redirect("/sign-in");
  }

  // Check for pending invitations before proceeding
  const pendingInviteId = await checkForPendingInvitations(session.user.id);
  if (pendingInviteId) {
    redirect(`/invitations/accept/${pendingInviteId}`);
  }

  // Verify user access to this gym and user combination
  const accessCheck = await verifyUserGymAccess(session.user.id, gymId, userId);

  if (!accessCheck.isAuthorized) {
    console.warn(`Unauthorized access attempt: ${accessCheck.error}`);
    notFound(); // Return 404 for any unauthorized access
  }

  // If all security checks pass, render the children
  return (
    <div className="h-screen w-screen flex">
      {/* Sidebar - fixed width, full height */}
      <div className="h-full fixed top-0 left-0 z-30 bg-white shadow-lg">
        <AutoSidebar />
      </div>

      {/* Main content area - with left margin for sidebar */}
      <div className="flex-1 flex flex-col h-full">
        {/* Header - fixed height */}
        <div className="h-16 sticky top-0 z-20 bg-gray-50 border-b border-gray-200">
          <AutoHeader />
        </div>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-4">
          {children}
        </main>
      </div>
    </div>
  );
}
