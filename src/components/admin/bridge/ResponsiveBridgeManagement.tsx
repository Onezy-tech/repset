"use client";

import { useEffect, useState } from "react";
import ComprehensiveBridgeManagement from "./ComprehensiveBridgeManagement";
import MobileBridgeManagement from "./MobileBridgeManagement";

interface ResponsiveBridgeManagementProps {
  gymId: string;
}

export default function ResponsiveBridgeManagement({ gymId }: ResponsiveBridgeManagementProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 1024); // lg breakpoint
    };

    // Check initial screen size
    checkScreenSize();

    // Add event listener for window resize
    window.addEventListener('resize', checkScreenSize);

    // Cleanup
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className={`${isMobile ? 'p-4' : 'container mx-auto py-8 px-4 lg:px-8'}`}>
        {isMobile ? (
          <MobileBridgeManagement gymId={gymId} />
        ) : (
          <ComprehensiveBridgeManagement gymId={gymId} />
        )}
      </div>
    </div>
  );
}