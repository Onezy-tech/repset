import { PaymentPageContent } from "@/components/subscription/PaymentPageContent";
import { PaymentFormSkeleton } from "@/components/subscription/SubscriptionLoadingStates";
import ThemedSubscriptionWrapper from "@/components/subscription/ThemedSubscriptionWrapper";
import { BreadcrumbItem } from "@/components/ui/SubscriptionBreadcrumb";
import { Suspense } from "react";

function PaymentPageLoading() {
    const breadcrumbs: BreadcrumbItem[] = [
        { label: "Subscription", href: "/subscription/dashboard" },
        { label: "Payment", current: true },
    ];

    return (
        <ThemedSubscriptionWrapper
            title="Complete Your Payment"
            description="Secure payment powered by Razorpay"
            breadcrumbs={breadcrumbs}
        >
            <PaymentFormSkeleton />
        </ThemedSubscriptionWrapper>
    );
}

export default function PaymentPage() {
    return (
        <Suspense fallback={<PaymentPageLoading />}>
            <PaymentPageContent />
        </Suspense>
    );
}