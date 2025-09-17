import { PaymentPageContent } from "@/components/subscription/PaymentPageContent";
import { Suspense } from "react";

function PaymentPageLoading() {
    return (
        <div className="container mx-auto py-8 px-4">
            <div className="max-w-2xl mx-auto">
                <div className="animate-pulse space-y-6">
                    <div className="text-center space-y-4">
                        <div className="h-8 bg-gray-200 rounded mx-auto w-1/2"></div>
                        <div className="h-4 bg-gray-200 rounded mx-auto w-1/3"></div>
                    </div>
                    <div className="h-96 bg-gray-100 rounded-lg"></div>
                </div>
            </div>
        </div>
    );
}

export default function PaymentPage() {
    return (
        <Suspense fallback={<PaymentPageLoading />}>
            <PaymentPageContent />
        </Suspense>
    );
}