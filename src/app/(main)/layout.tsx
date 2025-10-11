"use client";

import Header from "@/components/main/home/Header";
import React from "react";
import Footer from "../../components/main/home/Footer";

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
      <main className="flex-1 overflow-auto mt-[10vh]">{children}</main>
    </div>
  );
}
