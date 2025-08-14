import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getUserByClerkId } from "@/lib/auth";
import SuperAdminHeader from "@/components/superadmin/SuperAdminHeader";
import SuperAdminSidebar from "@/components/superadmin/SuperAdminSidebar";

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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <SuperAdminHeader />

      <div className="flex h-[calc(100vh-80px)]">
        {/* Sidebar */}
        <SuperAdminSidebar />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}