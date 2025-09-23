"use client";

import UnifiedLoader from './UnifiedLoader';

// For backward compatibility, export the fullscreen variant as the default Loader
export default function Loader() {
  return <UnifiedLoader variant="fullscreen" showProgress={true} showText={true} />;
}
