"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CreditCard, Settings } from "lucide-react";
import ThemedSubscriptionWrapper from "../ThemedSubscriptionWrapper";

/**
 * Example usage of ThemedSubscriptionWrapper component
 * This demonstrates how to use the wrapper with breadcrumbs, header actions, and content
 */
export default function ThemedSubscriptionWrapperExample() {
    const breadcrumbs = [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Subscription", href: "/subscription" },
        { label: "Manage", current: true },
    ];

    const headerActions = (
        <>
            <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Settings
            </Button>
            <Button size="sm">
                <CreditCard className="h-4 w-4 mr-2" />
                Upgrade Plan
            </Button>
        </>
    );

    return (
        <ThemedSubscriptionWrapper
            title="Subscription Management"
            description="Manage your platform subscription, billing, and gym network"
            breadcrumbs={breadcrumbs}
            headerActions={headerActions}
        >
            {/* Example content that would be wrapped */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Current Plan</CardTitle>
                        <CardDescription>Your active subscription details</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-white">Professional</p>
                        <p className="text-gray-400">$99/month</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Gym Count</CardTitle>
                        <CardDescription>Active gyms in your network</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-white">5</p>
                        <p className="text-gray-400">of 10 allowed</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Next Billing</CardTitle>
                        <CardDescription>Your next payment date</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-white">Jan 15</p>
                        <p className="text-gray-400">2025</p>
                    </CardContent>
                </Card>
            </div>

            {/* Additional content sections */}
            <Card>
                <CardHeader>
                    <CardTitle>Billing History</CardTitle>
                    <CardDescription>Recent subscription payments</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <span className="text-white">December 2024</span>
                            <span className="text-green-400">$99.00</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-white">November 2024</span>
                            <span className="text-green-400">$99.00</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-white">October 2024</span>
                            <span className="text-green-400">$99.00</span>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </ThemedSubscriptionWrapper>
    );
}
