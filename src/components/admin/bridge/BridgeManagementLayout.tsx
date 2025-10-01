"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BridgeManagementLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
}

export default function BridgeManagementLayout({ 
  children, 
  sidebar, 
  header 
}: BridgeManagementLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-40 bg-gray-900/95 backdrop-blur-sm border-b border-gray-700">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 bg-gray-900 border-gray-700">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-white">Bridge Menu</h2>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setSidebarOpen(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {sidebar}
              </SheetContent>
            </Sheet>
            <h1 className="text-lg font-semibold text-white">Bridge Management</h1>
          </div>
          {header}
        </div>
      </div>

      <div className="flex">
        {/* Desktop Sidebar */}
        {sidebar && (
          <div className="hidden lg:block w-80 bg-gray-900/50 border-r border-gray-700 min-h-screen">
            <div className="p-6">
              {sidebar}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-h-screen">
          {/* Desktop Header */}
          <div className="hidden lg:block sticky top-0 z-30 bg-gray-900/95 backdrop-blur-sm border-b border-gray-700">
            <div className="px-6 py-4">
              {header}
            </div>
          </div>

          {/* Content */}
          <div className="p-4 lg:p-6">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}