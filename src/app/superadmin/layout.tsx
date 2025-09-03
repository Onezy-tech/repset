import React from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getUserByClerkId } from "@/lib/auth";
import AutoSidebar from "@/components/ui/AutoSidebar";
import AutoHeader from "@/components/ui/AutoHeader";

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
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <AutoSidebar />

      <div className="flex-1 flex flex-col min-w-0 h-full">
        <AutoHeader />
        <main className="flex-1 overflow-auto p-4">
          {children}
        </main>
      </div>
    </div>
  );
}
