"use client";

import { Suspense } from "react";
import { PaymentSuccessContent } from "./PaymentSuccessContent";

interface PaymentSuccessProps {
    paymentId?: string;
    subscriptionId?: string;
    planName?: string;
    amount?: number;
}

function PaymentSuccessLoading() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 p-4">
            <div className="w-full max-w-md mx-auto bg-white rounded-lg shadow-sm p-8">
                <div className="animate-pulse space-y-6">
                    <div className="flex justify-center">
                        <div className="h-16 w-16 bg-green-100 rounded-full"></div>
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

export function PaymentSuccess(props: PaymentSuccessProps) {
    return (
        <Suspense fallback={<PaymentSuccessLoading />}>
            <PaymentSuccessContent {...props} />
        </Suspense>
    );
}