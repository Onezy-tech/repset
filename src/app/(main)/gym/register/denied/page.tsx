"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, CreditCard, Home, RefreshCw, Zap } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function GymRegistrationDeniedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const reason = searchParams?.get("reason") || "access_denied";
  const message = searchParams?.get("message") || "You cannot register additional gyms";
  const currentCount = parseInt(searchParams?.get("currentCount") || "0");
  const limit = parseInt(searchParams?.get("limit") || "0");
  const planName = searchParams?.get("planName");
  const gymId = searchParams?.get("gymId");
  
  const getTitle = () => {
    switch (reason) {
      case "no_subscription":
        return "Subscription Required";
      case "gym_limit_exceeded":
        return "Gym Limit Reached";
      case "error":
        return "Verification Error";
      default:
        return "Access Restricted";
    }
  };

  const getIcon = () => {
    switch (reason) {
      case "no_subscription":
        return <CreditCard className="h-16 w-16 text-blue-500" />;
      case "gym_limit_exceeded":
        return <Zap className="h-16 w-16 text-yellow-500" />;
      case "error":
        return <RefreshCw className="h-16 w-16 text-red-500" />;
      default:
        return <AlertTriangle className="h-16 w-16 text-orange-500" />;
    }
  };

  const getDescription = () => {
    switch (reason) {
      case "no_subscription":
        return "To register additional gyms, you need an active subscription. You currently have one gym registered. Please subscribe to a plan to continue managing your gym and register additional ones.";
      case "gym_limit_exceeded":
        return `You currently have ${currentCount} gym${currentCount === 1 ? "" : "s"} registered${planName ? ` on your ${planName} plan` : ""}, which is the maximum allowed${limit > 0 ? ` (${limit} gym${limit === 1 ? "" : "s"})` : ""}. To register additional gyms, please upgrade to a higher tier plan.`;
      case "error":
        return "We encountered an issue while verifying your registration eligibility. This might be due to a temporary connection issue. Please try again or contact support if the problem persists.";
      default:
        return message;
    }
  };

  const getActions = () => {
    switch (reason) {
      case "no_subscription":
        return (
          <div className="space-y-3">
            <Button
              onClick={() => {
                // If we have a gymId, redirect to gym pending, otherwise go to pricing
                if (gymId) {
                  router.push(`/redirect`);
                } else {

                  router.push("/pricing");
                }
              }}
              className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              View Subscription Plans
            </Button>
          </div>
        );
      case "gym_limit_exceeded":
        return (
          <div className="space-y-3">
            <Button
              onClick={() => router.push("/pricing")}
              className="w-full bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800"
            >
              <Zap className="h-4 w-4 mr-2" />
              Upgrade Plan
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/gym/select")}
              className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              Select Existing Gym
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/redirect")}
              className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              <Home className="h-4 w-4 mr-2" />
              Go to Dashboard
            </Button>
          </div>
        );
      case "error":
        return (
          <div className="space-y-3">
            <Button
              onClick={() => router.push("/gym/register")}
              className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/redirect")}
              className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              <Home className="h-4 w-4 mr-2" />
              Go to Dashboard
            </Button>
          </div>
        );
      default:
        return (
          <div className="space-y-3">
            <Button
              variant="outline"
              onClick={() => router.push("/dashboard")}
              className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              <Home className="h-4 w-4 mr-2" />
              Go to Dashboard
            </Button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="bg-gray-800/50 border-gray-700 backdrop-blur-sm">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              {getIcon()}
            </div>
            <CardTitle className="text-2xl font-bold text-white">
              {getTitle()}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-gray-300 text-center leading-relaxed">
              {getDescription()}
            </p>

            {/* Show current usage if applicable */}
            {reason === "gym_limit_exceeded" && (
              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">Current Usage:</span>
                  <span className="text-white font-medium">
                    {currentCount} of {limit === -1 ? "∞" : limit} gyms
                  </span>
                </div>
                {planName && (
                  <div className="flex justify-between items-center text-sm mt-2">
                    <span className="text-gray-400">Current Plan:</span>
                    <span className="text-white font-medium">{planName}</span>
                  </div>
                )}
              </div>
            )}

            {getActions()}
          </CardContent>
        </Card>

        {/* Additional help text */}
        <div className="mt-6 text-center">
          <p className="text-gray-500 text-sm">
            Need help? {" "}
            <button
              onClick={() => router.push("/support")}
              className="text-red-400 hover:text-red-300 underline transition-colors"
            >
              Contact our support team
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function GymRegistrationDeniedPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800 flex items-center justify-center">
        <div className="text-gray-300">Loading...</div>
      </div>
    }>
      <GymRegistrationDeniedContent />
    </Suspense>
  );
}
