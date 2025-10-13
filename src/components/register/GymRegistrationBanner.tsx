"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, CreditCard, Zap, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Banner component that shows gym registration restrictions.
 * Displays when user is redirected to dashboard due to access control.
 */
export function GymRegistrationBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [bannerInfo, setBannerInfo] = useState<{
    reason: string;
    message: string;
    currentCount?: number;
    limit?: number;
    planName?: string;
  } | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const reason = searchParams?.get("reason");
    const message = searchParams?.get("message");
    const currentCount = searchParams?.get("currentCount");
    const limit = searchParams?.get("limit");
    const planName = searchParams?.get("planName");

    if (reason && (reason === "no_subscription" || reason === "gym_limit_exceeded")) {
      setBannerInfo({
        reason,
        message: message || "",
        currentCount: currentCount ? parseInt(currentCount) : undefined,
        limit: limit ? parseInt(limit) : undefined,
        planName: planName || undefined,
      });
      setIsVisible(true);

      // Clean up URL parameters
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete("reason");
      newUrl.searchParams.delete("message");
      newUrl.searchParams.delete("currentCount");
      newUrl.searchParams.delete("limit");
      newUrl.searchParams.delete("planName");
      
      window.history.replaceState({}, "", newUrl.toString());
    }
  }, [searchParams]);

  if (!isVisible || !bannerInfo) {
    return null;
  }

  const getIcon = () => {
    switch (bannerInfo.reason) {
      case "no_subscription":
        return <CreditCard className="h-5 w-5 text-blue-400" />;
      case "gym_limit_exceeded":
        return <Zap className="h-5 w-5 text-yellow-400" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-orange-400" />;
    }
  };

  const getTitle = () => {
    switch (bannerInfo.reason) {
      case "no_subscription":
        return "Subscription Required";
      case "gym_limit_exceeded":
        return "Gym Limit Reached";
      default:
        return "Access Restricted";
    }
  };

  const getDescription = () => {
    switch (bannerInfo.reason) {
      case "no_subscription":
        return "To register additional gyms, you need an active subscription. Choose a plan that fits your needs.";
      case "gym_limit_exceeded":
        return `You have reached your gym limit${bannerInfo.planName ? ` for your ${bannerInfo.planName} plan` : ""}. Upgrade to add more gyms.`;
      default:
        return bannerInfo.message;
    }
  };

  const getActions = () => {
    switch (bannerInfo.reason) {
      case "no_subscription":
        return (
          <Button
            onClick={() => router.push("/pricing")}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <CreditCard className="h-4 w-4 mr-2" />
            View Plans
          </Button>
        );
      case "gym_limit_exceeded":
        return (
          <Button
            onClick={() => router.push("/pricing")}
            size="sm"
            className="bg-yellow-600 hover:bg-yellow-700 text-white"
          >
            <Zap className="h-4 w-4 mr-2" />
            Upgrade Plan
          </Button>
        );
      default:
        return null;
    }
  };

  return (
    <Card className="mb-6 bg-gradient-to-r from-gray-800/50 to-gray-700/50 border-gray-600">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 mt-0.5">
              {getIcon()}
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-white text-sm">
                {getTitle()}
              </h3>
              <p className="text-gray-300 text-sm mt-1">
                {getDescription()}
              </p>
              
              {/* Show usage info for gym limit exceeded */}
              {bannerInfo.reason === "gym_limit_exceeded" && bannerInfo.currentCount !== undefined && bannerInfo.limit !== undefined && (
                <div className="mt-2 text-xs text-gray-400">
                  Current usage: {bannerInfo.currentCount} of {bannerInfo.limit === -1 ? "∞" : bannerInfo.limit} gyms
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {getActions()}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsVisible(false)}
              className="text-gray-400 hover:text-gray-300 hover:bg-gray-700/50"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Hook to check if gym registration banner should be shown
 */
export function useGymRegistrationBanner() {
  const searchParams = useSearchParams();
  const reason = searchParams?.get("reason");
  
  return {
    shouldShow: reason === "no_subscription" || reason === "gym_limit_exceeded",
    reason: reason || "",
  };
}