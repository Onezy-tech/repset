"use client";

import { useState } from "react";
import UnifiedLoader, { FullscreenLoader, InlineLoader, OverlayLoader, SmallLoader } from "./UnifiedLoader";

export default function LoaderTest() {
  const [showOverlay, setShowOverlay] = useState(false);
  const [showFullscreen, setShowFullscreen] = useState(false);
  const [showInline, setShowInline] = useState(false);

  return (
    <div className="p-8 space-y-8 bg-gray-900 min-h-screen text-white">
      <h1 className="text-2xl font-bold text-center">Loader Test - All Variants</h1>

      {/* Fullscreen Loader Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">1. Fullscreen Loader</h2>
        <button
          onClick={() => {
            setShowFullscreen(true);
            setTimeout(() => setShowFullscreen(false), 3000);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
        >
          Show Fullscreen Loader (3 seconds)
        </button>
        {showFullscreen && (
          <FullscreenLoader
            showProgress={true}
            showText={true}
            customText="Loading application..."
          />
        )}
      </div>

      {/* Inline Loader Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">2. Inline Loader</h2>
        <button
          onClick={() => {
            setShowInline(true);
            setTimeout(() => setShowInline(false), 3000);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
        >
          Show Inline Loader (3 seconds)
        </button>
        {showInline && (
          <div className="bg-gray-800 rounded-lg p-4">
            <InlineLoader showProgress={true} customText="Fetching data..." />
          </div>
        )}
      </div>

      {/* Small Loader Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">3. Small Loaders (Different Sizes)</h2>
        <div className="flex gap-4 items-center bg-gray-800 rounded-lg p-4">
          <div className="flex flex-col items-center gap-2">
            <SmallLoader size="xs" />
            <span className="text-xs text-gray-400">xs</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <SmallLoader size="sm" />
            <span className="text-xs text-gray-400">sm</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <SmallLoader size="md" />
            <span className="text-xs text-gray-400">md</span>
          </div>
        </div>
      </div>

      {/* Small Loader with Text */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">4. Small Loader with Custom Text</h2>
        <div className="bg-gray-800 rounded-lg p-4">
          <SmallLoader size="sm" customText="Processing..." showText={true} />
        </div>
      </div>

      {/* Overlay Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">5. Overlay Loader Test</h2>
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

      {/* Progress Bar Test */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">6. With Progress Bar (goes to 90%)</h2>
        <div className="bg-gray-800 rounded-lg p-4">
          <UnifiedLoader
            variant="inline"
            size="lg"
            showProgress={true}
            showText={true}
            customText="Processing indefinitely..."
          />
        </div>
      </div>

      {showOverlay && (
        <OverlayLoader
          customText="Processing your request..."
          showProgress={true}
        />
      )}
    </div>
  );
}
