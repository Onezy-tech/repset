"use client";

import { useSidebarContext } from "@/hooks/useSidebarContext";
import UnifiedSidebar from "./UnifiedSidebar";

/**
 * Auto-detecting sidebar component that determines role and context from the URL
 * This is a convenience wrapper around UnifiedSidebar for when you want automatic detection
 */
export default function AutoSidebar() {
  const context = useSidebarContext();
  
  return (
    <UnifiedSidebar 
      role={context.role} 
      gymId={context.gymId} 
      userId={context.userId} 
    />
  );
}
