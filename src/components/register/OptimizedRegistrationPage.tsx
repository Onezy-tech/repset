"use client";

import { initializePerformanceOptimizations } from "@/lib/bundle-optimization";
import { useEffect } from "react";
import { GymRegistrationAccessControl } from "./GymRegistrationAccessControl";
import { StreamlinedGymRegistrationForm } from "./StreamlinedGymRegistrationForm";

export default function OptimizedRegistrationPage() {
  useEffect(() => {
    // Initialize performance optimizations when component mounts
    initializePerformanceOptimizations();
  }, []);

  return (
    <GymRegistrationAccessControl>
      <div className="min-h-screen w-full bg-gradient-to-br from-gray-900/90 via-gray-900/80 to-gray-900/60 relative">
        {/* Animated background overlay for gym feel */}
        <div
          className="absolute inset-0 pointer-events-none bg-[url('https://readdy.ai/api/search-image?query=Modern%20high-tech%20gym%20interior%20with%20sleek%20equipment%2C%20professional%20lighting%2C%20minimalist%20design%2C%20red%20accent%20colors%2C%20futuristic%20fitness%20technology%2C%20clean%20architectural%20lines%2C%20motivational%20atmosphere&width=1920&height=1080&seq=hero1&orientation=landscape')] bg-cover bg-center opacity-20 blur-sm"
          aria-hidden="true"
        />
        
        {/* Registration form with error boundary */}
        <div className="relative z-10 w-full">
          <StreamlinedGymRegistrationForm />
        </div>
      </div>
    </GymRegistrationAccessControl>
  );
}