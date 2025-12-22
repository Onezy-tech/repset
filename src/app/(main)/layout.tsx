"use client";

import { QRCheckInRedirectHandler } from "@/components/auth/QRCheckInRedirectHandler";
import Header from "@/components/main/home/Header";
import React from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-full w-full overflow-hidden" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
      {/* QR Check-in redirect handler - handles post-login redirects */}
      <QRCheckInRedirectHandler />

      {/* Fixed header */}
      <Header />

      {/* Scrollable main content - accounts for header and safe areas */}
      <main 
        className="flex-1 overflow-auto mt-[10vh] scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600"
        style={{ paddingLeft: 'max(0.5rem, env(safe-area-inset-left))', paddingRight: 'max(0.5rem, env(safe-area-inset-right))' }}
      >
        {children}
      </main>
    </div>
  );
}
