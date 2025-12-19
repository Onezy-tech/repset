"use client";

import { useState } from "react";
import UnifiedLoader, { FullscreenLoader, InlineLoader, SmallLoader, OverlayLoader } from "./UnifiedLoader";

export default function LoaderTest() {
  const [showOverlay, setShowOverlay] = useState(false);
  
  return (
    <div className="p-8 space-y-8 bg-gray-900 min-h-screen text-white">
      <h1 className="text-2xl font-bold text-center">Loader Test - Progress Bar Demo</h1>
      
      {/* Fullscreen Loader Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">1. Fullscreen Loader (3 seconds)</h2>
        <div className="relative h-96 bg-gray-800 rounded-lg overflow-hidden">
          <FullscreenLoader 
            showProgress={true} 
            showText={true} 
            duration={3000}
            className="absolute inset-0"
          />
        </div>
      </div>
      
      {/* Inline Loader Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">2. Inline Loader (5 seconds)</h2>
        <div className="bg-gray-800 rounded-lg p-4">
          <InlineLoader />
        </div>
      </div>
      
      {/* Small Loader Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">3. Small Loaders</h2>
        <div className="flex gap-4 items-center bg-gray-800 rounded-lg p-4">
          <SmallLoader size="xs" duration={0} />
          <SmallLoader size="sm" duration={0} />
          <SmallLoader size="md" duration={0} />
        </div>
      </div>
      
      {/* Overlay Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">4. Overlay Loader Test</h2>
        <button 
          onClick={() => {
            setShowOverlay(true);
            setTimeout(() => setShowOverlay(false), 3000);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
        >
          Show Overlay (3 seconds)
        </button>
      </div>
      
      {/* Infinite Loading Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">5. Infinite Progress (goes to 90% and stays)</h2>
        <div className="bg-gray-800 rounded-lg p-4">
          <UnifiedLoader 
            variant="inline" 
            size="lg"
            showProgress={true} 
            showText={true}
            customText="Processing indefinitely..."
            duration={0} // This will go to 90% and stay there
          />
        </div>
      </div>
      
      {showOverlay && (
        <OverlayLoader 
          customText="Processing your request..."
          duration={0}
          showProgress={true}
        />
      )}
    </div>
  );
}
