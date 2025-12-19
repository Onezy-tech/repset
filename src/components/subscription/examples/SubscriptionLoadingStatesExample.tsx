"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import {
    PaymentFormSkeleton,
    PaymentMethodSkeleton,
    PaymentProcessingSkeleton,
    SubscriptionDashboardSkeleton,
    SubscriptionSuccessSkeleton
} from "../SubscriptionLoadingStates";

/**
 * Example component demonstrating the usage of subscription loading states
 * This is for development and testing purposes
 */
export default function SubscriptionLoadingStatesExample() {
    const [activeDemo, setActiveDemo] = useState<string>("dashboard");

    const demos = [
        { key: "dashboard", label: "Dashboard Skeleton", component: <SubscriptionDashboardSkeleton /> },
        { key: "payment-form", label: "Payment Form Skeleton", component: <PaymentFormSkeleton /> },
        { key: "payment-method", label: "Payment Method Skeleton", component: <PaymentMethodSkeleton /> },
        { key: "processing", label: "Processing Skeleton", component: <PaymentProcessingSkeleton /> },
        { key: "success", label: "Success Skeleton", component: <SubscriptionSuccessSkeleton /> },
    ];

    return (
        <div className="min-h-screen bg-background p-8">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-4">Subscription Loading States Demo</h1>
                    <p className="text-muted-foreground mb-6">
                        Preview all subscription loading skeleton components
                    </p>

                    {/* Demo Navigation */}
                    <div className="flex flex-wrap gap-2 mb-8">
                        {demos.map((demo) => (
                            <Button
                                key={demo.key}
                                variant={activeDemo === demo.key ? "default" : "outline"}
                                onClick={() => setActiveDemo(demo.key)}
                                size="sm"
                            >
                                {demo.label}
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Demo Content */}
                <div className="border rounded-lg p-6 bg-card">
                    <h2 className="text-xl font-semibold mb-4">
                        {demos.find(d => d.key === activeDemo)?.label}
                    </h2>
                    <div className="min-h-[400px]">
                        {demos.find(d => d.key === activeDemo)?.component}
                    </div>
                </div>

                {/* Usage Instructions */}
                <div className="mt-8 p-6 bg-muted/50 rounded-lg">
                    <h3 className="text-lg font-semibold mb-3">Usage Instructions</h3>
                    <div className="space-y-2 text-sm">
                        <p><strong>Dashboard Skeleton:</strong> Use while loading subscription dashboard data</p>
                        <p><strong>Payment Form Skeleton:</strong> Use while loading payment form and processing payment details</p>
                        <p><strong>Payment Method Skeleton:</strong> Use while loading saved payment methods</p>
                        <p><strong>Processing Skeleton:</strong> Use during payment processing or API calls</p>
                        <p><strong>Success Skeleton:</strong> Use while loading success page content</p>
                    </div>

                    <div className="mt-4 p-4 bg-background rounded border">
                        <h4 className="font-medium mb-2">Example Usage:</h4>
                        <pre className="text-xs overflow-x-auto">
                            {`import { SubscriptionDashboardSkeleton } from '@/components/subscription';

// In your component
{isLoading ? (
  <SubscriptionDashboardSkeleton />
) : (
  <ActualSubscriptionDashboard data={data} />
)}`}
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
}
