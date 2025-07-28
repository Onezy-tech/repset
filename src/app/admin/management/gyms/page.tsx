"use client";

import React, { useState, useEffect, useMemo } from "react";
import { api } from "@/trpc";
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Users,
  Calendar,
  Clock,
  DollarSign,
  Settings,
  Edit3,
  ChevronDown,
  Building2,
  Star,
  Activity,
  CheckCircle,
  AlertCircle,
  XCircle,
  Image as ImageIcon,
  Zap,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import { GymStatus } from "@/types/types";
import { TRPCError } from "@trpc/server";
import Link from "next/link";

// Error boundary component
class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: {
    children: React.ReactNode;
    fallback?: React.ReactNode;
  }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <XCircle className="w-8 h-8 text-red-600 mx-auto mb-2" />
            <h3 className="text-lg font-medium text-red-900 mb-2">
              Something went wrong
            </h3>
            <p className="text-red-700 mb-4">
              An unexpected error occurred while loading this page.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              Reload Page
            </button>
          </div>
        )
      );
    }

    return this.props.children;
  }
}

// Error display component with enhanced human-readable messages
const ErrorDisplay: React.FC<{
  error: any;
  title?: string;
  onRetry?: () => void;
  showRetry?: boolean;
}> = ({
  error,
  title = "Oops! Something went wrong",
  onRetry,
  showRetry = true,
}) => {
  const getHumanReadableError = (
    error: any
  ): { message: string; suggestion: string; icon: React.ElementType } => {
    // Extract the raw error message
    let rawMessage = "";
    if (typeof error === "string") rawMessage = error;
    else if (error?.message) rawMessage = error.message;
    else if (error?.data?.message) rawMessage = error.data.message;
    else if (error?.shape?.message) rawMessage = error.shape.message;

    // Extract error code
    const errorCode = error?.data?.code || error?.shape?.code || error?.code;

    // Check for specific error patterns and provide human-friendly messages
    const lowerMessage = rawMessage.toLowerCase();

    // Network/Connection errors
    if (
      lowerMessage.includes("network") ||
      lowerMessage.includes("connection") ||
      lowerMessage.includes("fetch") ||
      lowerMessage.includes("timeout") ||
      errorCode === "NETWORK_ERROR"
    ) {
      return {
        message: "We're having trouble connecting to our servers right now.",
        suggestion:
          "Please check your internet connection and try again. If the problem continues, our servers might be temporarily down.",
        icon: WifiOff,
      };
    }

    // Authentication errors
    if (
      lowerMessage.includes("unauthorized") ||
      lowerMessage.includes("not signed in") ||
      errorCode === "UNAUTHORIZED"
    ) {
      return {
        message: "You need to sign in to access this feature.",
        suggestion: "Please sign in to your account and try again.",
        icon: AlertCircle,
      };
    }

    // Permission errors
    if (
      lowerMessage.includes("permission") ||
      lowerMessage.includes("forbidden") ||
      lowerMessage.includes("not allowed") ||
      errorCode === "FORBIDDEN"
    ) {
      return {
        message: "You don't have permission to do this.",
        suggestion:
          "This action requires special permissions. Contact your administrator if you think this is a mistake.",
        icon: XCircle,
      };
    }

    // Not found errors
    if (
      lowerMessage.includes("not found") ||
      lowerMessage.includes("doesn't exist") ||
      errorCode === "NOT_FOUND"
    ) {
      return {
        message: "We couldn't find what you're looking for.",
        suggestion:
          "The information might have been moved or deleted. Try refreshing the page or going back to the previous page.",
        icon: AlertCircle,
      };
    }

    // Validation errors
    if (
      lowerMessage.includes("validation") ||
      lowerMessage.includes("invalid") ||
      lowerMessage.includes("format") ||
      errorCode === "BAD_REQUEST"
    ) {
      return {
        message: "There's something wrong with the information you provided.",
        suggestion:
          "Please check your entries and make sure all required fields are filled out correctly.",
        icon: AlertCircle,
      };
    }

    // Conflict errors (duplicates, etc.)
    if (
      lowerMessage.includes("already exists") ||
      lowerMessage.includes("duplicate") ||
      lowerMessage.includes("conflict") ||
      errorCode === "CONFLICT"
    ) {
      return {
        message: "This information is already being used.",
        suggestion:
          "Try using different information, like a different name or email address.",
        icon: AlertCircle,
      };
    }

    // Server/Database errors
    if (
      lowerMessage.includes("server") ||
      lowerMessage.includes("database") ||
      lowerMessage.includes("internal") ||
      errorCode === "INTERNAL_SERVER_ERROR"
    ) {
      return {
        message: "Something went wrong on our end.",
        suggestion:
          "We're working to fix this issue. Please try again in a few minutes, or contact support if it continues.",
        icon: AlertCircle,
      };
    }

    // If we have the original message and it's already human-friendly, use it
    if (rawMessage && !rawMessage.includes("P2") && rawMessage.length > 10) {
      return {
        message: rawMessage,
        suggestion:
          "If this problem continues, please contact our support team for help.",
        icon: AlertCircle,
      };
    }

    // Generic fallback
    return {
      message: "Something unexpected happened.",
      suggestion:
        "Please try again. If the problem continues, our support team is here to help you.",
      icon: AlertCircle,
    };
  };

  const { message, suggestion, icon: ErrorIcon } = getHumanReadableError(error);

  // Only show error code if it's meaningful (not a Prisma code)
  const errorCode = error?.data?.code || error?.shape?.code || error?.code;
  const showErrorCode =
    errorCode &&
    !errorCode.startsWith("P2") &&
    errorCode !== "INTERNAL_SERVER_ERROR";

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center max-w-2xl mx-auto">
      <div className="flex items-center justify-center mb-4">
        <ErrorIcon className="w-12 h-12 text-red-600" />
      </div>
      <h3 className="text-lg font-semibold text-red-900 mb-3">{title}</h3>
      <p className="text-red-800 mb-3 text-base">{message}</p>
      <p className="text-red-600 text-sm mb-4 leading-relaxed">{suggestion}</p>

      {showErrorCode && (
        <div className="bg-red-100 rounded-md p-2 mb-4">
          <p className="text-xs text-red-700">Error Code: {errorCode}</p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
        {showRetry && onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </button>
        )}

        <button
          onClick={() => (window.location.href = "/admin/dashboard")}
          className="inline-flex items-center bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
        >
          Go to Dashboard
        </button>
      </div>

      <div className="mt-4 pt-4 border-t border-red-200">
        <p className="text-xs text-red-600">
          Need help? Contact our support team at{" "}
          <a
            href="mailto:support@repset.com"
            className="underline hover:text-red-800"
          >
            support@repset.com
          </a>
        </p>
      </div>
    </div>
  );
};

// Loading component
const LoadingSpinner: React.FC<{ message?: string }> = ({
  message = "Loading...",
}) => (
  <div className="flex flex-col items-center justify-center min-h-96">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mb-4"></div>
    <p className="text-gray-600">{message}</p>
  </div>
);

type WorkingHour = {
  day: string;
  open: string;
  close: string;
  isOpen: boolean;
};

type GymData = {
  id: string;
  name: string;
  slug: string;
  address: string;
  phone?: string;
  email?: string;
  website?: string;
  description?: string;
  status: GymStatus;
  workingHours?: WorkingHour[];
  createdAt: Date;
  updatedAt: Date;
  amenities?: Array<{ id: string; name: string }>;
  images?: Array<{ id: string; url: string; caption?: string; order: number }>;
  GymPlan?: Array<{
    id: string;
    name: string;
    price: number;
    durationDays: number;
  }>;
  _count?: {
    userRoles: number;
    classes: number;
  };
};

const statusConfig = {
  [GymStatus.ACTIVE]: {
    label: "Active",
    color: "bg-green-100 text-green-800",
    icon: CheckCircle,
    iconColor: "text-green-600",
  },
  [GymStatus.PENDING_APPROVAL]: {
    label: "Pending Approval",
    color: "bg-yellow-100 text-yellow-800",
    icon: AlertCircle,
    iconColor: "text-yellow-600",
  },
  [GymStatus.SUSPENDED]: {
    label: "Suspended",
    color: "bg-red-100 text-red-800",
    icon: XCircle,
    iconColor: "text-red-600",
  },
  [GymStatus.CLOSED]: {
    label: "Closed",
    color: "bg-gray-100 text-gray-800",
    icon: XCircle,
    iconColor: "text-gray-600",
  },
};

const GymsPage = () => {
  const [selectedGymId, setSelectedGymId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Fetch all gyms managed by the current admin
  const {
    data: gymsResponse,
    isLoading: gymsLoading,
    error: gymsError,
  } = api.gym.getMyGyms.useQuery();

  // Get selected gym details
  const { data: selectedGymResponse, isLoading: gymLoading } =
    api.gym.getGymById.useQuery(
      { id: selectedGymId! },
      { enabled: !!selectedGymId }
    );

  const gyms = gymsResponse?.data || [];
  const selectedGym = selectedGymResponse?.data as GymData | null;

  // Set default selected gym when gyms are loaded
  useEffect(() => {
    if (gyms.length > 0 && !selectedGymId) {
      setSelectedGymId(gyms[0]?.id);
    }
  }, [gyms, selectedGymId]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const formatWorkingHours = (workingHours: WorkingHour[] | undefined) => {
    if (!workingHours || workingHours.length === 0) {
      return "Hours not specified";
    }

    const openDays = workingHours.filter((wh) => wh.isOpen);
    if (openDays.length === 0) {
      return "Closed";
    }

    return openDays
      .map((wh) => `${wh.day}: ${wh.open} - ${wh.close}`)
      .join(", ");
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(date));
  };

  if (gymsLoading) {
    return <LoadingSpinner message="Loading your gyms..." />;
  }

  if (gymsError || !gymsResponse?.success) {
    return (
      <ErrorDisplay
        error={gymsError || "Failed to load gym information"}
        title="Failed to Load Gyms"
        onRetry={() => window.location.reload()}
      />
    );
  }

  if (gyms.length === 0) {
    return (
      <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg p-12 text-center">
        <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No Gyms Found
        </h3>
        <p className="text-gray-600 mb-6">
          You don't have any gyms associated with your account yet.
        </p>
        <Link
          href="/gym/register"
          className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors"
        >
          Create Your First Gym
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`space-y-6 transition-all duration-500 ${
        isMounted ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Header with Gym Selector */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Gym Management
            </h1>
            <p className="text-gray-600">
              Manage your gym profile and settings
            </p>
          </div>

          {/* Gym Selector */}
          {gyms.length > 1 && (
            <div className="relative">
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center justify-between w-64 px-4 py-2 text-left bg-gray-50 border border-gray-300 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <div className="flex items-center">
                  <Building2 className="w-4 h-4 text-gray-500 mr-2" />
                  <span className="font-medium text-gray-900 truncate">
                    {gyms.find((g) => g.id === selectedGymId)?.name ||
                      "Select Gym"}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-gray-500 transition-transform ${
                    isDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                  {gyms.map((gym) => (
                    <button
                      key={gym.id}
                      onClick={() => {
                        setSelectedGymId(gym.id);
                        setIsDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors first:rounded-t-lg last:rounded-b-lg ${
                        selectedGymId === gym.id
                          ? "bg-red-50 text-red-900"
                          : "text-gray-900"
                      }`}
                    >
                      <div className="font-medium">{gym.name}</div>
                      <div className="text-sm text-gray-500 truncate">
                        {gym.address}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Gym Profile Content */}
      {gymLoading ? (
        <div className="bg-white rounded-lg shadow-lg p-12 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading gym details...</p>
        </div>
      ) : selectedGym ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Profile Card */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">
                  Basic Information
                </h2>
                <button className="flex items-center text-red-600 hover:text-red-700 transition-colors">
                  <Edit3 className="w-4 h-4 mr-1" />
                  Edit
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    {selectedGym.name}
                  </h3>
                  <div className="flex items-center">
                    {(() => {
                      const StatusIcon = statusConfig[selectedGym.status].icon;
                      return (
                        <>
                          <StatusIcon
                            className={`w-4 h-4 mr-2 ${
                              statusConfig[selectedGym.status].iconColor
                            }`}
                          />
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              statusConfig[selectedGym.status].color
                            }`}
                          >
                            {statusConfig[selectedGym.status].label}
                          </span>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {selectedGym.description && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">
                      Description
                    </h4>
                    <p className="text-gray-600">{selectedGym.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">Address</h4>
                    <div className="flex items-start text-gray-600">
                      <MapPin className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                      <span>{selectedGym.address}</span>
                    </div>
                  </div>

                  {selectedGym.phone && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-1">Phone</h4>
                      <div className="flex items-center text-gray-600">
                        <Phone className="w-4 h-4 mr-2" />
                        <span>{selectedGym.phone}</span>
                      </div>
                    </div>
                  )}

                  {selectedGym.email && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-1">Email</h4>
                      <div className="flex items-center text-gray-600">
                        <Mail className="w-4 h-4 mr-2" />
                        <span>{selectedGym.email}</span>
                      </div>
                    </div>
                  )}

                  {selectedGym.website && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-1">
                        Website
                      </h4>
                      <div className="flex items-center text-gray-600">
                        <Globe className="w-4 h-4 mr-2" />
                        <a
                          href={selectedGym.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-red-600 hover:text-red-700"
                        >
                          {selectedGym.website}
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-1">
                    Working Hours
                  </h4>
                  <div className="flex items-center text-gray-600">
                    <Clock className="w-4 h-4 mr-2" />
                    <span>{formatWorkingHours(selectedGym.workingHours)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Amenities */}
            {selectedGym.amenities && selectedGym.amenities.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-900">Amenities</h2>
                  <button className="flex items-center text-red-600 hover:text-red-700 transition-colors">
                    <Edit3 className="w-4 h-4 mr-1" />
                    Manage
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {selectedGym.amenities.map((amenity) => (
                    <div
                      key={amenity.id}
                      className="flex items-center p-3 bg-gray-50 rounded-lg"
                    >
                      <Zap className="w-4 h-4 text-red-600 mr-2" />
                      <span className="text-gray-900 text-sm font-medium">
                        {amenity.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Membership Plans */}
            {selectedGym.GymPlan && selectedGym.GymPlan.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-900">
                    Membership Plans
                  </h2>
                  <button className="flex items-center text-red-600 hover:text-red-700 transition-colors">
                    <Edit3 className="w-4 h-4 mr-1" />
                    Manage
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedGym.GymPlan.map((plan) => (
                    <div
                      key={plan.id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">
                          {plan.name}
                        </h3>
                        <span className="text-lg font-bold text-red-600">
                          {formatCurrency(plan.price)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {plan.durationDays} days duration
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Stats Card */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">
                Quick Stats
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Users className="w-5 h-5 text-blue-600 mr-2" />
                    <span className="text-gray-600">Members</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {selectedGym._count?.userRoles || 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Calendar className="w-5 h-5 text-green-600 mr-2" />
                    <span className="text-gray-600">Classes</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {selectedGym._count?.classes || 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <DollarSign className="w-5 h-5 text-red-600 mr-2" />
                    <span className="text-gray-600">Plans</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {selectedGym.GymPlan?.length || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Images Gallery Preview */}
            {selectedGym.images && selectedGym.images.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Gallery</h2>
                  <button className="flex items-center text-red-600 hover:text-red-700 transition-colors">
                    <ImageIcon className="w-4 h-4 mr-1" />
                    View All
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {selectedGym.images.slice(0, 4).map((image) => (
                    <div
                      key={image.id}
                      className="aspect-square rounded-lg overflow-hidden bg-gray-200"
                    >
                      <img
                        src={image.url}
                        alt={image.caption || "Gym image"}
                        className="w-full h-full object-cover hover:scale-105 transition-transform cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
                {selectedGym.images.length > 4 && (
                  <p className="text-sm text-gray-500 mt-2 text-center">
                    +{selectedGym.images.length - 4} more images
                  </p>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">
                Quick Actions
              </h2>
              <div className="space-y-3">
                <button className="w-full flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                  <Settings className="w-4 h-4 mr-2" />
                  Gym Settings
                </button>

                <button className="w-full flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                  <Activity className="w-4 h-4 mr-2" />
                  View Analytics
                </button>

                <button className="w-full flex items-center justify-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                  <Star className="w-4 h-4 mr-2" />
                  Manage Reviews
                </button>
              </div>
            </div>

            {/* Creation Info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-2">
                Gym Information
              </h3>
              <div className="space-y-1 text-sm text-gray-600">
                <p>Created: {formatDate(selectedGym.createdAt)}</p>
                <p>Last Updated: {formatDate(selectedGym.updatedAt)}</p>
                <p>Slug: {selectedGym.slug}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-lg p-12 text-center">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Gym Not Found
          </h3>
          <p className="text-gray-600">The selected gym could not be loaded.</p>
        </div>
      )}
    </div>
  );
};

// Wrap the main component with error boundary
const WrappedGymsPage = () => (
  <ErrorBoundary>
    <GymsPage />
  </ErrorBoundary>
);

export default WrappedGymsPage;
