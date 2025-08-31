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
      <div className="flex min-w-screen max-h-screen overflow-hidden bg-gray-50">
        <div className="flex-1">
          <AutoSidebar />
        </div>

        <div className="w-full h-screen flex flex-col overflow-auto scrollbar-hide">
          <AutoHeader />

          <main className="p-4 bg-gray-950">{children}</main>
        </div>
      </div>
    </GymAccessGuard>
  );
}
