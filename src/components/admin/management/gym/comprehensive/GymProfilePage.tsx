/**
 * Main container component for the comprehensive gym management page
 * Provides responsive layout with gym switcher, section navigation, and dynamic content rendering
 */

import React, { useState, useEffect, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { pageVariants, slideVariants } from "@/lib/motion-config";
import { GymSection, ErrorState, LoadingState } from "./types";

// Import core components
import GymSwitcher from "./GymSwitcher";
import GymHeader from "./GymHeader";
import SectionNavigation from "./SectionNavigation";
import GymQuickActions from "./GymQuickActions";

// Import section components (lazy loaded for better performance)
import GymBasicInfo from "./GymBasicInfo";
import GymImageGallery from "./GymImageGallery";
import GymWorkingHours from "./GymWorkingHours";
import GymAmenities from "./GymAmenities";
import GymLocation from "./GymLocation";
import GymStaff from "./GymStaff";
import GymMembers from "./GymMembers";
import GymPlans from "./GymPlans";
import GymAttendance from "./GymAttendance";
import GymClasses from "./GymClasses";
import GymPayments from "./GymPayments";
import GymInvites from "./GymInvites";
import { CircleAlert } from "lucide-react";
import { api } from "@/trpc";
import { isOpenNow } from "@/lib/time-utils";

interface GymProfilePageProps {
  initialGymId?: string;
}

// Loading component for section transitions
const SectionLoader: React.FC = () => (
  <div className="flex items-center justify-center py-12">
    <div className="flex items-center space-x-3">
      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      <span className="text-gray-600">Loading section...</span>
    </div>
  </div>
);

// Error boundary component for section errors
const SectionError: React.FC<{ error: ErrorState; onRetry: () => void }> = ({
  error,
  onRetry,
}) => (
  <div className="flex flex-col items-center justify-center py-12 px-4">
    <CircleAlert className="w-12 h-12 text-red-500 mb-4" />
    <h3 className="text-lg font-medium text-gray-900 mb-2">
      Something went wrong
    </h3>
    <p className="text-gray-600 text-center mb-4 max-w-md">
      {error.message ||
        "An unexpected error occurred while loading this section."}
    </p>
    <button
      onClick={onRetry}
      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
    >
      Try Again
    </button>
  </div>
);

const GymProfilePage: React.FC<GymProfilePageProps> = ({ initialGymId }) => {
  const searchParams = useSearchParams();
  const [selectedGymId, setSelectedGymId] = useState<string>(
    initialGymId || ""
  );
  const [activeSection, setActiveSection] = useState<GymSection>("overview");
  const [sectionDirection, setSectionDirection] = useState<number>(1);
  const [error, setError] = useState<ErrorState>({ hasError: false });
  const [loading, setLoading] = useState<LoadingState>({ isLoading: false });

  // Initialize section from URL params
  useEffect(() => {
    const section = searchParams.get("section") as GymSection;
    if (section) {
      setActiveSection(section);
    }
  }, [searchParams]);

  // Handle gym change
  const handleGymChange = (gymId: string) => {
    setSelectedGymId(gymId);
    setError({ hasError: false });
  };

  // Handle section change with direction tracking for animations
  const handleSectionChange = (newSection: GymSection) => {
    const sections: GymSection[] = [
      "overview",
      "info",
      "gallery",
      "schedule",
      "staff",
      "members",
      "plans",
      "analytics",
      "classes",
      "payments",
    ];

    const currentIndex = sections.indexOf(activeSection);
    const newIndex = sections.indexOf(newSection);
    setSectionDirection(newIndex > currentIndex ? 1 : -1);
    setActiveSection(newSection);
    setError({ hasError: false });
  };

  // Retry function for error recovery
  const handleRetry = () => {
    setError({ hasError: false });
    setLoading({ isLoading: true });

    // Simulate retry delay
    setTimeout(() => {
      setLoading({ isLoading: false });
    }, 1000);
  };

  const {
    data: myGymsResp,
    isLoading: loadingGyms,
    error: errGyms,
  } = api.gym.my.getMyGyms.useQuery();
  const gyms = myGymsResp?.data ?? [];

  const switcherGyms = gyms.map((g: any) => ({
    id: g.id,
    name: g.name,
    thumbnail: g.images?.[0]?.url || "/placeholder-gym.jpg",
    status: g.status,
    location: g.address || "Location not set",
    memberCount: g._count?.userRoles || 0,
    isCurrentlyOpen: isOpenNow(g.workingHours),
  }));

  // Render section content based on active section
  const renderSectionContent = () => {
    if (!selectedGymId) {
      return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m2 0h3M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Select a Gym
            </h3>
            <p className="text-gray-600">
              Choose a gym from the dropdown above to start managing your gym
              operations.
            </p>
          </div>
        </div>
      );
    }

    if (error.hasError) {
      return <SectionError error={error} onRetry={handleRetry} />;
    }

    if (loading.isLoading) {
      return <SectionLoader />;
    }

    // Overview section with multiple components
    if (activeSection === "overview") {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GymBasicInfo gymId={selectedGymId} />
            <GymWorkingHours gymId={selectedGymId} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GymAmenities gymId={selectedGymId} />
            <GymLocation gymId={selectedGymId} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GymAttendance gymId={selectedGymId} />
            <GymInvites gymId={selectedGymId} />
          </div>
        </div>
      );
    }

    // Individual section components
    const sectionComponents: Record<
      GymSection,
      React.ComponentType<{ gymId: string }>
    > = {
      overview: () => null, // Handled above
      info: GymBasicInfo,
      gallery: GymImageGallery,
      schedule: GymWorkingHours,
      staff: GymStaff,
      members: GymMembers,
      plans: GymPlans,
      analytics: GymAttendance,
      classes: GymClasses,
      payments: GymPayments,
    };

    const SectionComponent = sectionComponents[activeSection];

    if (!SectionComponent) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Section Not Found
            </h3>
            <p className="text-gray-600">
              The requested section is not available.
            </p>
          </div>
        </div>
      );
    }

    return <SectionComponent gymId={selectedGymId} />;
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen bg-gray-50"
    >
      {/* Header Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between py-6 space-y-4 lg:space-y-0">
            {/* Gym Switcher */}
            <div className="flex-shrink-0">
              <GymSwitcher
                switcherGyms={switcherGyms}
                selectedGymId={selectedGymId}
                onGymChange={handleGymChange}
              />
            </div>

            {/* Gym Header and Quick Actions */}
            <div className="flex items-center space-x-4">
              {selectedGymId && (
                <>
                  <GymHeader gymId={selectedGymId} />
                  <GymQuickActions gymId={selectedGymId} />
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section Navigation */}
      {selectedGymId && (
        <SectionNavigation
          activeSection={activeSection}
          onSectionChange={handleSectionChange}
          gymId={selectedGymId}
        />
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <AnimatePresence mode="wait" custom={sectionDirection}>
          <motion.div
            key={activeSection}
            custom={sectionDirection}
            variants={slideVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="min-h-[400px]"
          >
            <Suspense fallback={<SectionLoader />}>
              {renderSectionContent()}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer Spacer */}
      <div className="h-16" />
    </motion.div>
  );
};

export default GymProfilePage;
