import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import React from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen w-full flex">
      {/* Sidebar - fixed width, full height */}
      <div className="w-64 h-full fixed top-0 left-0 z-30 bg-white shadow-lg">
        <AdminSidebar />
      </div>

      {/* Main content area - with left margin for sidebar */}
      <div className="flex-1 ml-64 flex flex-col h-full">
        {/* Header - fixed height */}
        <div className="h-16 sticky top-0 z-20 bg-gray-50 border-b border-gray-200">
          <AdminHeader />
        </div>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-4">

          {children}
        </main>
      </div>
    </div>
  );
}
