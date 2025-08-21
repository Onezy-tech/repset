import AutoSidebar from "@/components/ui/AutoSidebar";
import AutoHeader from "@/components/ui/AutoHeader";
import React from "react";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ gymId: string }>;
}) {
 
  return (
    <div className="flex min-w-screen max-h-screen overflow-hidden bg-gray-50">
      <div className="flex-1" >
        <AutoSidebar />
      </div>

      <div className="w-full h-screen flex flex-col overflow-auto scrollbar-hide">
        <AutoHeader />

        <main className="p-4">{children}</main>
      </div>
    </div>
  );
}
