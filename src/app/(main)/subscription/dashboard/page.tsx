import { EnhancedSubscriptionDashboard } from "@/components/subscription/EnhancedSubscriptionDashboard";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Subscription Dashboard | Repset",
    description: "Manage your platform subscription and billing",
};

export default function SubscriptionDashboardPage() {
    return (
        <div className="container mx-auto py-8 px-4">
            <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold">Subscription Dashboard</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage your platform subscription, billing, and gym network
                    </p>
                </div>

                <EnhancedSubscriptionDashboard />
            </div>
        </div>
    );
}