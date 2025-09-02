"use client";

import React from "react";
import { SupportSection } from "./SupportSection";
import { mockTickets } from "@/types/member/support";

/**
 * Demo component for SupportSection
 */
export const SupportSectionDemo: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Support Section Demo</h1>
        
        {/* With tickets */}
        <div className="mb-12">
          <h2 className="text-xl font-semibold text-white mb-4">With Tickets</h2>
          <SupportSection tickets={mockTickets} />
        </div>
        
        {/* Empty state */}
        <div className="mb-12">
          <h2 className="text-xl font-semibold text-white mb-4">Empty State</h2>
          <SupportSection tickets={[]} />
        </div>
        
        {/* Loading state */}
        <div className="mb-12">
          <h2 className="text-xl font-semibold text-white mb-4">Loading State</h2>
          <SupportSection isLoading={true} />
        </div>
      </div>
    </div>
  );
};

export default SupportSectionDemo;