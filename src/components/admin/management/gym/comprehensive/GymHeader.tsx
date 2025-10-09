"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { api } from "@/trpc/provider";
import { useRouter } from "next/navigation";
import { useFeatureAccess, FeatureGate } from "@/hooks/usePermissions";

interface GymHeaderProps {
  gymId: string;
}

export default function GymHeader({ gymId }: GymHeaderProps) {
  const [isClient, setIsClient] = useState(false);
  const router = useRouter();
  
  // Check permissions for gym management features
  const { hasAccess: canEditGym } = useFeatureAccess('CORE_GYM_MANAGEMENT');
  const { hasAccess: canManageAdvanced } = useFeatureAccess('MULTI_GYM_MANAGEMENT');

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Fetch gym data using tRPC
  const {
    data: gymResponse,
    isLoading,
    error,
  } = api.gym.byId.getGymById.useQuery({ id: gymId }, { enabled: !!gymId });

  const gymData = gymResponse?.data;

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "approved":
      case "active":
        return "bg-green-500/20 text-green-400 border-green-500/30";
      case "pending":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "suspended":
      case "inactive":
        return "bg-red-500/20 text-red-400 border-red-500/30";
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    }
  };

  const formatDate = (dateString: string | Date) => {
    if (!isClient || !dateString) return "Loading...";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleEditInfo = () => {
    router.push(`/${gymId}/admin/management/gym/basic-info`);
  };

  const handleManage = () => {
    router.push(`/${gymId}/admin/management`);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl overflow-hidden">
        <div className="h-48 sm:h-64 bg-gray-800/50 animate-pulse"></div>
        <div className="p-4 sm:p-6">
          <div className="h-8 bg-gray-800/50 rounded animate-pulse mb-4"></div>
          <div className="h-4 bg-gray-800/50 rounded animate-pulse mb-2"></div>
          <div className="h-4 bg-gray-800/50 rounded animate-pulse w-3/4"></div>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !gymData) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-xl border border-red-800/50 rounded-2xl overflow-hidden p-6">
        <div className="text-center">
          <i className="ri-error-warning-line text-red-400 text-4xl mb-4"></i>
          <h3 className="text-xl font-bold text-white mb-2">
            Failed to load gym data
          </h3>
          <p className="text-gray-400">
            {error?.message || "Unable to fetch gym information"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1 }}
      className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl overflow-hidden"
    >
      {/* Cover Image */}
      <div className="relative h-48 sm:h-64 overflow-hidden">
        {gymData.coverImageUrl ? (
          <img
            src={gymData.coverImageUrl}
            alt={gymData.name}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
            <i className="ri-image-line text-gray-600 text-6xl"></i>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-transparent to-transparent"></div>

        {/* Status Badge */}
        <div className="absolute top-4 right-4">
          <div
            className={`px-3 py-1 rounded-full border backdrop-blur-xl ${getStatusColor(
              gymData.status
            )}`}
          >
            <span className="text-sm font-medium capitalize">
              {gymData.status}
            </span>
          </div>
        </div>

        {/* Quick Stats Overlay */}
        <div className="absolute bottom-4 left-4 right-4">
          <div className="flex flex-wrap gap-4">
            <div className="bg-gray-900/80 backdrop-blur-xl rounded-lg px-3 py-2 border border-gray-800/50">
              <div className="flex items-center gap-2">
                <i className="ri-group-line text-blue-400"></i>
                <span className="text-white font-bold">
                  {gymData._count?.userRoles?.toLocaleString() || "0"}
                </span>
                <span className="text-gray-400 text-sm">Members</span>
              </div>
            </div>
            <div className="bg-gray-900/80 backdrop-blur-xl rounded-lg px-3 py-2 border border-gray-800/50">
              <div className="flex items-center gap-2">
                <i className="ri-calendar-event-line text-purple-400"></i>
                <span className="text-white font-bold">
                  {gymData._count?.classes?.toLocaleString() || "0"}
                </span>
                <span className="text-gray-400 text-sm">Classes</span>
              </div>
            </div>
            <div className="bg-gray-900/80 backdrop-blur-xl rounded-lg px-3 py-2 border border-gray-800/50">
              <div className="flex items-center gap-2">
                <i className="ri-list-check text-orange-400"></i>
                <span className="text-white font-bold">
                  {gymData._count?.routines?.toLocaleString() || "0"}
                </span>
                <span className="text-gray-400 text-sm">Routines</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Header Info */}
      <div className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-4 mb-2">
              {gymData.logoUrl && (
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden bg-gray-800 border border-gray-700 flex-shrink-0">
                  <img
                    src={gymData.logoUrl}
                    alt={`${gymData.name} logo`}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      // Hide the logo container if image fails to load
                      e.currentTarget.parentElement!.style.display = 'none';
                    }}
                  />
                </div>
              )}
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                {gymData.name}
              </h1>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-gray-400">
              <div
                className="flex items-center gap-2"
                suppressHydrationWarning={true}
              >
                <i className="ri-calendar-line"></i>
                <span>Created: {formatDate(gymData.createdAt)}</span>
              </div>
              <div
                className="flex items-center gap-2"
                suppressHydrationWarning={true}
              >
                <i className="ri-refresh-line"></i>
                <span>Updated: {formatDate(gymData.updatedAt)}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 w-full sm:w-auto">
            <FeatureGate 
              featureCode="CORE_GYM_MANAGEMENT"
              fallback={
                <div className="flex-1 sm:flex-none px-4 py-2 bg-gray-800 text-gray-500 rounded-lg border border-gray-700 opacity-50 cursor-not-allowed whitespace-nowrap">
                  <i className="ri-lock-line mr-2"></i>
                  Edit Info
                </div>
              }
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleEditInfo}
                className="flex-1 sm:flex-none px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg border border-gray-700 transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-edit-line mr-2"></i>
                Edit Info
              </motion.button>
            </FeatureGate>
            <FeatureGate 
              featureCode="CORE_GYM_MANAGEMENT"
              fallback={
                <div className="flex-1 sm:flex-none px-4 py-2 bg-gray-600 text-gray-400 rounded-lg opacity-50 cursor-not-allowed whitespace-nowrap">
                  <i className="ri-lock-line mr-2"></i>
                  Manage
                </div>
              }
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleManage}
                className="flex-1 sm:flex-none px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
              >
                <i className="ri-settings-3-line mr-2"></i>
                Manage
              </motion.button>
            </FeatureGate>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-6">
          <div className="bg-gray-800/30 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="ri-price-tag-3-line text-blue-400 text-sm sm:text-base"></i>
              </div>
              <div className="min-w-0">
                <div className="text-white font-bold text-sm sm:text-base">
                  {gymData.GymPlan?.length || 0}
                </div>
                <div className="text-gray-400 text-xs sm:text-sm">Plans</div>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/30 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="ri-image-line text-green-400 text-sm sm:text-base"></i>
              </div>
              <div className="min-w-0">
                <div className="text-white font-bold text-sm sm:text-base">
                  {gymData.images?.length || 0}
                </div>
                <div className="text-gray-400 text-xs sm:text-sm">Images</div>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/30 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <i className="ri-calendar-event-line text-purple-400 text-sm sm:text-base"></i>
              </div>
              <div className="min-w-0">
                <div className="text-white font-bold text-sm sm:text-base">
                  {gymData._count?.classes || 0}
                </div>
                <div className="text-gray-400 text-xs sm:text-sm">Classes</div>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/30 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
                <i className="ri-star-line text-orange-400 text-sm sm:text-base"></i>
              </div>
              <div className="min-w-0">
                <div className="text-white font-bold text-sm sm:text-base">
                  {gymData.amenities?.length || 0}
                </div>
                <div className="text-gray-400 text-xs sm:text-sm">
                  Amenities
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
