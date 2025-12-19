"use client";

import { Suspense } from "react";
import { PaymentFailureContent } from "./PaymentFailureContent";

interface PaymentFailureProps {
    error?: string;
    subscriptionId?: string;
    planName?: string;
    amount?: number;
    onRetry?: () => void;
}

function PaymentFailureLoading() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 p-4">
            <div className="w-full max-w-md mx-auto bg-white rounded-lg shadow-sm p-8">
                <div className="animate-pulse space-y-6">
                    <div className="flex justify-center">
                        <div className="h-16 w-16 bg-red-100 rounded-full"></div>
                    </div>
                    <div className="space-y-3">
                        <div className="h-6 bg-gray-200 rounded mx-auto w-3/4"></div>
                        <div className="h-4 bg-gray-200 rounded mx-auto w-1/2"></div>
                    </div>
                    <div className="space-y-3">
                        <div className="h-20 bg-gray-100 rounded"></div>
                        <div className="h-16 bg-gray-100 rounded"></div>
                        <div className="h-10 bg-gray-200 rounded"></div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function PaymentFailure(props: PaymentFailureProps) {
    return (
        <Suspense fallback={<PaymentFailureLoading />}>
            <PaymentFailureContent {...props} />
        </Suspense>
    );
}
