import { EnhancedSubscriptionDashboard } from "@/components/subscription/EnhancedSubscriptionDashboard";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Subscription | Repset",
    description: "Manage your platform subscription and gym network",
};

export default function SubscriptionPage() {
    return (
        <div className="container mx-auto py-8 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold">Platform Subscription</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage your subscription, billing, and gym network from one central dashboard
                    </p>
                </div>

                <EnhancedSubscriptionDashboard />
            </div>
        </div>
    );
}