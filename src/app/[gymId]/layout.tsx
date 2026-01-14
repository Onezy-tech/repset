import { GymAccessGuard } from "@/components/gym/GymAccessGuard";
import AutoHeader from "@/components/ui/AutoHeader";
import AutoSidebar from "@/components/ui/AutoSidebar";
import { generateProtectedMetadata } from "@/lib/seo";
import { Metadata } from "next";
import React from "react";
import { MobileMenuProvider } from "../../hooks/useMobileMenuContext";

export const metadata: Metadata = generateProtectedMetadata(
  "Gym Dashboard",
  "Gym management dashboard - Login required"
);

export default async function GymLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ gymId: string }>;
}) {
  const { gymId } = await params;

  return (
    <GymAccessGuard gymId={gymId}>
      <MobileMenuProvider>
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar - responsive positioning */}
          <AutoSidebar />

          {/* Main content area */}
          <div className="flex-1 flex flex-col min-w-0 h-full">
            <AutoHeader />
            <main className="flex-1 overflow-auto bg-gray-950 p-4  scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
              {children}
            </main>
          </div>
        </div>
      </MobileMenuProvider>
    </GymAccessGuard>
  );
}
