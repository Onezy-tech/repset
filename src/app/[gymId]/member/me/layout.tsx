import React from "react";
import { redirect, notFound } from "next/navigation";
import {
  getServerAuthSession,
  checkForPendingInvitations,
  verifyUserGymAccess,
  getUserByClerkId,
} from "@/lib/auth";
import AutoSidebar from "@/components/ui/AutoSidebar";
import AutoHeader from "@/components/ui/AutoHeader";

interface UserGymLayoutProps {
  children: React.ReactNode;
  params: Promise<{
    gymId: string;
    // userId: string; // Remove this
  }>;
}

export default async function UserGymLayout({
  children,
  params,
}: UserGymLayoutProps) {
  const { gymId } = await params;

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

  // Get the current user's database ID
  const currentUser = await getUserByClerkId(session.user.id);
  if (!currentUser) {
    notFound();
  }

  // Verify user access to this gym and user combination
  const accessCheck = await verifyUserGymAccess(
    session.user.id,
    gymId,
    currentUser.id
  );

  if (!accessCheck.isAuthorized) {
    console.warn(`Unauthorized access attempt: ${accessCheck.error}`);
    notFound(); // Return 404 for any unauthorized access
  }

  // If all security checks pass, render the children
  return (
    <div className="h-screen w-screen flex">
      {/* Sidebar - fixed width, full height */}

      {/* Main content area - with left margin for sidebar */}
      <div className="flex-1 flex flex-col h-full">
        {/* Header - fixed height */}

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-4">
          {children}
        </main>
      </div>
    </div>
  );
}