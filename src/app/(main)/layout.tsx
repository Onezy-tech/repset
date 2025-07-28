"use client";

import React from "react";
import Header from "@/components/main/home/Header";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-screen w-full">
      {/* Fixed header */}
      <Header />

      {/* Scrollable main content */}
      <main className="">
        {children}
      </main>
    </div>
  );
}
