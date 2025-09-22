"use client";

import { PaymentSuccess } from "@/components/payment/PaymentSuccess";
import ThemedSubscriptionWrapper from "@/components/subscription/ThemedSubscriptionWrapper";
import { BreadcrumbItem } from "@/components/ui/SubscriptionBreadcrumb";
import { Button } from "@/components/ui/button";
import { Home, Receipt } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function PaymentSuccessPage() {
    // Set page metadata
    useEffect(() => {
        document.title = "Payment Successful | Repset";
        const metaDescription = document.querySelector('meta[name="description"]');
        if (metaDescription) {
            metaDescription.setAttribute('content', 'Your payment has been processed successfully');
        }
    }, []);

    // Define breadcrumbs for the success page
    const breadcrumbs: BreadcrumbItem[] = [
        {
            label: "Subscription",
            href: "/subscription/dashboard"
        },
        {
            label: "Payment",
            href: "/subscription/payment"
        },
        {
            label: "Success",
            current: true
        }
    ];

    // Header actions for the success page
    const headerActions = (
        <>
            <Button variant="outline" size="sm" asChild>
                <Link href="/subscription/dashboard">
                    <Receipt className="h-4 w-4 mr-2" />
                    View Dashboard
                </Link>
            </Button>
            <Button size="sm" asChild>
                <Link href="/">
                    <Home className="h-4 w-4 mr-2" />
                    Go Home
                </Link>
            </Button>
        </>
    );

    return (
        <ThemedSubscriptionWrapper
            title="Payment Successful"
            description="Your subscription has been activated successfully"
            breadcrumbs={breadcrumbs}
            headerActions={headerActions}
            className="min-h-[calc(100vh-200px)] flex flex-col justify-center"
        >
            <div className="flex-1 flex items-center justify-center">
                <PaymentSuccess />
            </div>
        </ThemedSubscriptionWrapper>
    );
}