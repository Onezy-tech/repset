import AutoSidebar from "@/components/ui/AutoSidebar";
import AutoHeader from "@/components/ui/AutoHeader";
import { GymAccessGuard } from "@/components/gym/GymAccessGuard";
import React from "react";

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
      <div className="flex h-screen overflow-hidden bg-gray-50">
        {/* Sidebar - responsive positioning */}
        <AutoSidebar />

        {/* Main content area */}
        <div className="flex-1 flex flex-col min-w-0 h-full">
          <AutoHeader />
          <main className="flex-1 overflow-auto p-4 bg-gray-950">
            {children}
          </main>
        </div>
      </div>
    </GymAccessGuard>
  );
}
