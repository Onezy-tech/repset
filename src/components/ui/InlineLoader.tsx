"use client";

import UnifiedLoader from './UnifiedLoader';

// For backward compatibility, export the inline variant
export default function InlineLoader() {
  return <UnifiedLoader variant="inline" size="xl" showProgress={true} showText={true} />;
}
