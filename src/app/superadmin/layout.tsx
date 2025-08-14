import React from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getUserByClerkId } from "@/lib/auth";
import SuperAdminSidebar from "@/components/superadmin/SuperAdminSidebar";
import SuperAdminHeader from "@/components/superadmin/SuperAdminHeader";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();

  // Check if user is authenticated
  if (!userId) {
    redirect("/sign-in");
  }

  // Get user data from database
  const user = await getUserByClerkId(userId);

  // Check if user exists and has superadmin platform role
  if (!user || user.platformRoles !== "SUPERADMIN") {
    redirect("/"); // Redirect to home if not superadmin
  }
  return (
    <div className="h-screen w-full flex">
      {/* Sidebar - fixed width, full height */}

      <SuperAdminSidebar />

      {/* Main content area - with left margin for sidebar */}
      <div className="flex-1  flex flex-col h-full">
        {/* Header - fixed height */}
        <div className="h-16 sticky top-0 z-20 bg-gray-50 border-b border-gray-200">
          <SuperAdminHeader />
        </div>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-4">
          {children}
        </main>
      </div>
    </div>
  );
}
