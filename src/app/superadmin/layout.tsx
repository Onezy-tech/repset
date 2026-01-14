import AutoHeader from "@/components/ui/AutoHeader";
import AutoSidebar from "@/components/ui/AutoSidebar";
import { getUserByClerkId } from "@/lib/auth";
import { generateProtectedMetadata } from "@/lib/seo";
import { auth } from "@clerk/nextjs/server";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import React from "react";
import { MobileMenuProvider } from "../../hooks/useMobileMenuContext";

export const metadata: Metadata = generateProtectedMetadata(
  "Super Admin Dashboard",
  "Super admin control panel - Access restricted"
);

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
    <MobileMenuProvider>
      <div className="flex h-screen overflow-hidden">
        <AutoSidebar />

        <div className="flex-1 flex flex-col min-w-0 h-full">
          <AutoHeader />
          <main className="flex-1 overflow-auto bg-gray-950 p-4">
            {children}
          </main>
        </div>
      </div>
    </MobileMenuProvider>
  );
}
