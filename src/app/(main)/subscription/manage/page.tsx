import { PaymentMethodManager } from "@/components/payment/PaymentMethodManager";
import { EnhancedSubscriptionDashboard } from "@/components/subscription/EnhancedSubscriptionDashboard";
import { Separator } from "@/components/ui/separator";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Manage Subscription | Repset",
    description: "Manage your subscription and payment methods",
};

export default function ManageSubscriptionPage() {
    return (
        <div className="container mx-auto py-8 px-4">
            <div className="max-w-4xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold">Manage Subscription</h1>
                    <p className="text-muted-foreground mt-2">
                        Update your subscription plan, manage payment methods, and oversee your gym network
                    </p>
                </div>

                <EnhancedSubscriptionDashboard />

                <Separator />

                <PaymentMethodManager />
            </div>
        </div>
    );
}