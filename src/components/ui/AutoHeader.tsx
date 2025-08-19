"use client";

import { useSidebarContext } from "@/hooks/useSidebarContext";
import UnifiedHeader from "./UnifiedHeader";

/**
 * Auto-detecting header component that determines role and context from the URL
 * This is a convenience wrapper around UnifiedHeader for when you want automatic detection
 */
export default function AutoHeader() {
  const context = useSidebarContext();
  
  return (
    <UnifiedHeader 
      role={context.role} 
      gymId={context.gymId} 
      userId={context.userId} 
    />
  );
}
