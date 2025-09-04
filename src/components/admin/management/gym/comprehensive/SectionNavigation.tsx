/**
 * Section navigation component with tab-based navigation
 * Provides tab-based navigation system with URL synchronization and responsive design
 */

import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";

import {
    ChartBarIcon,
    ClockIcon,
    CreditCardIcon,
    DumbbellIcon,
    GalleryHorizontal,
    HomeIcon,
    IndianRupeeIcon,
    Info,
    Menu,
    User2Icon,
    UsersIcon,
    X,
} from "lucide-react";
import { GymSection } from "./types";

interface SectionNavigationProps {
  activeSection: GymSection;
  onSectionChange: (section: GymSection) => void;
  gymId: string;
}

interface NavigationItem {
  id: GymSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const navigationItems: NavigationItem[] = [
  {
    id: "overview",
    label: "Overview",
    icon: HomeIcon,
    description: "General gym information and quick stats",
  },
  {
    id: "info",
    label: "Info",
    icon: Info,
    description: "Basic gym information and contact details",
  },
  {
    id: "gallery",
    label: "Gallery",
    icon: GalleryHorizontal,
    description: "Gym images and visual content",
  },
  {
    id: "schedule",
    label: "Schedule",
    icon: ClockIcon,
    description: "Working hours and availability",
  },
  {
    id: "staff",
    label: "Staff",
    icon: UsersIcon,
    description: "Staff members and roles",
  },
  {
    id: "members",
    label: "Members",
    icon: User2Icon,
    description: "Member management and profiles",
  },
  {
    id: "plans",
    label: "Plans",
    icon: CreditCardIcon,
    description: "Membership plans and pricing",
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: ChartBarIcon,
    description: "Attendance and performance metrics",
  },
  {
    id: "classes",
    label: "Classes",
    icon: DumbbellIcon,
    description: "Class schedules and management",
  },
  {
    id: "payments",
    label: "Payments",
    icon: IndianRupeeIcon,
    description: "Payment history and transactions",
  },
];

const SectionNavigation: React.FC<SectionNavigationProps> = ({
  activeSection,
  onSectionChange,
  gymId,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Sync with URL parameters
  useEffect(() => {
    const section = searchParams.get("section") as GymSection;
    if (
      section &&
      section !== activeSection &&
      navigationItems.find((item) => item.id === section)
    ) {
      onSectionChange(section);
    }
  }, [searchParams, activeSection, onSectionChange]);

  // Handle section change with URL update
  const handleSectionChange = (section: GymSection) => {
    onSectionChange(section);
    setIsMobileMenuOpen(false);

    // Update URL without page reload
    const params = new URLSearchParams(searchParams.toString());
    params.set("section", section);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Handle keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent, section: GymSection) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleSectionChange(section);
    }
  };

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setIsMobileMenuOpen(false);
    };

    if (isMobileMenuOpen) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
    
    return undefined;
  }, [isMobileMenuOpen]);

  return (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
      {/* Desktop Navigation */}
      <div className="hidden lg:block">
        <div className="flex items-center space-x-1 px-6 py-3 overflow-x-auto">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <motion.button
                key={item.id}
                onClick={() => handleSectionChange(item.id)}
                onKeyDown={(e) => handleKeyDown(e, item.id)}
                className={`relative flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? "text-blue-600 bg-blue-50"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                title={item.description}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? "text-blue-600" : "text-gray-400"
                  }`}
                />
                <span>{item.label}</span>

                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-blue-50 rounded-lg border border-blue-200"
                    style={{ zIndex: -1 }}
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="lg:hidden">
        {/* Mobile Header */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center space-x-3">
            {(() => {
              const activeItem = navigationItems.find(
                (item) => item.id === activeSection
              );
              const Icon = activeItem?.icon || HomeIcon;
              return (
                <>
                  <Icon className="w-5 h-5 text-blue-600" />
                  <div>
                    <div className="font-medium text-gray-900">
                      {activeItem?.label}
                    </div>
                    <div className="text-xs text-gray-500">
                      {activeItem?.description}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsMobileMenuOpen(!isMobileMenuOpen);
            }}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5 text-gray-600" />
            ) : (
              <Menu className="w-5 h-5 text-gray-600" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-gray-200 bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-2 gap-2">
                {navigationItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;

                  return (
                    <motion.button
                      key={item.id}
                      onClick={() => handleSectionChange(item.id)}
                      onKeyDown={(e) => handleKeyDown(e, item.id)}
                      className={`flex items-center space-x-3 p-3 rounded-lg text-left transition-all duration-200 ${
                        isActive
                          ? "text-blue-600 bg-blue-50 border border-blue-200"
                          : "text-gray-600 hover:text-gray-900 hover:bg-gray-50 border border-transparent"
                      }`}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Icon
                        className={`w-5 h-5 flex-shrink-0 ${
                          isActive ? "text-blue-600" : "text-gray-400"
                        }`}
                      />
                      <div className="min-w-0">
                        <div
                          className={`font-medium text-sm ${
                            isActive ? "text-blue-600" : "text-gray-900"
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {item.description}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Tablet Navigation (Horizontal Scroll) */}
      <div className="hidden md:block lg:hidden">
        <div className="flex items-center space-x-2 px-4 py-3 overflow-x-auto scrollbar-hide">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <motion.button
                key={item.id}
                onClick={() => handleSectionChange(item.id)}
                onKeyDown={(e) => handleKeyDown(e, item.id)}
                className={`relative flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? "text-blue-600 bg-blue-50"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                title={item.description}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? "text-blue-600" : "text-gray-400"
                  }`}
                />
                <span className="hidden sm:inline">{item.label}</span>

                {isActive && (
                  <motion.div
                    layoutId="activeTabTablet"
                    className="absolute inset-0 bg-blue-50 rounded-lg border border-blue-200"
                    style={{ zIndex: -1 }}
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SectionNavigation;
