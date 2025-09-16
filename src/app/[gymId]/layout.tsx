import { GymAccessGuard } from "@/components/gym/GymAccessGuard";
import AutoHeader from "@/components/ui/AutoHeader";
import AutoSidebar from "@/components/ui/AutoSidebar";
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
    <GymAccessGuard gymId={gymId} useInlineErrors={true}>
      <div className="flex h-screen overflow-hidden bg-gray-50">
        {/* Sidebar - responsive positioning */}
        <AutoSidebar />

        {/* Main content area */}
        <div className="flex-1 flex flex-col min-w-0 h-full">
          <AutoHeader />
          <main className="flex-1 overflow-auto bg-gray-950 p-4">
            {children}
          </main>
        </div>
      </div>
    </GymAccessGuard>
  );
}
