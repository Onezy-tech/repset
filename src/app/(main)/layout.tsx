"use client";

import Header from "@/components/main/home/Header";
import React from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-full w-full">
      {/* Fixed header */}
      <Header />

      {/* Scrollable main content */}
      <main className="flex-1 overflow-auto mt-[10vh] scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">{children}</main>
    </div>
  );
}
