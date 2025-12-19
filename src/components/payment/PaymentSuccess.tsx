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
        <div className="flex items-center justify-center p-4">
            <div className="w-full max-w-md mx-auto bg-card border rounded-lg shadow-sm p-8">
                <div className="animate-pulse space-y-6">
                    <div className="flex justify-center">
                        <div className="h-16 w-16 bg-green-100 dark:bg-green-900 rounded-full"></div>
                    </div>
                    <div className="space-y-3">
                        <div className="h-6 bg-muted rounded mx-auto w-3/4"></div>
                        <div className="h-4 bg-muted rounded mx-auto w-1/2"></div>
                    </div>
                    <div className="space-y-3">
                        <div className="h-20 bg-muted rounded"></div>
                        <div className="h-16 bg-muted rounded"></div>
                        <div className="h-10 bg-muted rounded"></div>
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
