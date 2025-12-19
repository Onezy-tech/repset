"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

/**
 * Loading skeleton for the subscription dashboard page
 * Matches the structure of EnhancedSubscriptionDashboard component
 */
export function SubscriptionDashboardSkeleton() {
    return (
        <div className="space-y-6">
            {/* Subscription Overview Card */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="h-4 w-80" />
                    </div>
                    <Skeleton className="h-9 w-20" />
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Trial Status Alert */}
                    <motion.div
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                        className="p-4 border rounded-lg bg-muted/30"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <Skeleton className="h-6 w-6 rounded-full" />
                                <div className="space-y-2">
                                    <Skeleton className="h-5 w-32" />
                                    <Skeleton className="h-4 w-24" />
                                </div>
                            </div>
                            <div className="text-right space-y-2">
                                <Skeleton className="h-6 w-24 rounded-full" />
                                <Skeleton className="h-9 w-28" />
                            </div>
                        </div>
                    </motion.div>

                    {/* Current Plan */}
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                            <Skeleton className="h-4 w-4 rounded-full" />
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-32" />
                                <Skeleton className="h-4 w-48" />
                            </div>
                        </div>
                        <div className="text-right space-y-2">
                            <Skeleton className="h-6 w-16 rounded-full" />
                            <Skeleton className="h-8 w-24" />
                        </div>
                    </div>

                    {/* Subscription Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="space-y-2">
                                <div className="flex items-center">
                                    <Skeleton className="h-4 w-4 mr-2 rounded-full" />
                                    <Skeleton className="h-4 w-16" />
                                </div>
                                <Skeleton className="h-5 w-20" />
                            </div>
                        ))}
                    </div>

                    {/* Plan Features */}
                    <div className="space-y-2">
                        <Skeleton className="h-5 w-24" />
                        <div className="space-y-1">
                            <Skeleton className="h-4 w-48" />
                            <Skeleton className="h-4 w-32" />
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-2 pt-4 border-t">
                        <Skeleton className="h-9 w-40" />
                        <Skeleton className="h-9 w-36" />
                        <Skeleton className="h-9 w-28" />
                    </div>
                </CardContent>
            </Card>

            {/* Multi-Gym Management Card */}
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-5 w-5" />
                        <Skeleton className="h-6 w-32" />
                    </div>
                    <Skeleton className="h-4 w-64" />
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Gym Limit Status */}
                    <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                        <div className="flex items-center space-x-4">
                            <Skeleton className="h-5 w-5" />
                            <div className="space-y-2">
                                <Skeleton className="h-5 w-20" />
                                <Skeleton className="h-4 w-32" />
                            </div>
                        </div>
                        <Skeleton className="h-6 w-24 rounded-full" />
                    </div>

                    {/* Gym List */}
                    <div className="space-y-3">
                        <Skeleton className="h-5 w-20" />
                        {[1, 2].map((i) => (
                            <motion.div
                                key={i}
                                animate={{ opacity: [0.5, 1, 0.5] }}
                                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
                                className="flex items-center justify-between p-3 border rounded-lg"
                            >
                                <div className="flex items-center space-x-3">
                                    <Skeleton className="h-4 w-4" />
                                    <div className="space-y-2">
                                        <Skeleton className="h-5 w-32" />
                                        <Skeleton className="h-4 w-48" />
                                    </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Skeleton className="h-6 w-16 rounded-full" />
                                    <Skeleton className="h-8 w-8" />
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Billing History Card */}
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-56" />
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                            <motion.div
                                key={i}
                                animate={{ opacity: [0.5, 1, 0.5] }}
                                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
                                className="flex items-center justify-between p-4 border rounded-lg"
                            >
                                <div className="flex items-center space-x-4">
                                    <Skeleton className="h-10 w-10 rounded-full" />
                                    <div className="space-y-2">
                                        <Skeleton className="h-5 w-40" />
                                        <Skeleton className="h-4 w-48" />
                                    </div>
                                </div>
                                <div className="text-right space-y-2">
                                    <Skeleton className="h-6 w-20" />
                                    <div className="flex items-center space-x-2">
                                        <Skeleton className="h-6 w-16 rounded-full" />
                                        <Skeleton className="h-8 w-8" />
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

/**
 * Loading skeleton for payment forms
 * Matches the structure of RazorpayPaymentForm and payment processing
 */
export function PaymentFormSkeleton() {
    return (
        <div className="container mx-auto py-8 px-4">
            <div className="max-w-2xl mx-auto space-y-8">
                {/* Header */}
                <div className="text-center space-y-2">
                    <Skeleton className="h-9 w-64 mx-auto" />
                    <Skeleton className="h-5 w-48 mx-auto" />
                </div>

                {/* Back Button */}
                <div className="mb-6">
                    <Skeleton className="h-9 w-32" />
                </div>

                {/* Payment Form Card */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div className="space-y-2">
                                <Skeleton className="h-6 w-40" />
                                <Skeleton className="h-4 w-56" />
                            </div>
                            <Skeleton className="h-12 w-12 rounded-lg" />
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Plan Details */}
                        <div className="p-4 bg-muted/30 rounded-lg space-y-3">
                            <div className="flex justify-between items-center">
                                <Skeleton className="h-5 w-24" />
                                <Skeleton className="h-7 w-32" />
                            </div>
                            <div className="flex justify-between items-center">
                                <Skeleton className="h-4 w-20" />
                                <Skeleton className="h-5 w-16" />
                            </div>
                            <div className="border-t pt-3 flex justify-between items-center">
                                <Skeleton className="h-6 w-16" />
                                <Skeleton className="h-8 w-24" />
                            </div>
                        </div>

                        {/* Payment Method Selection */}
                        <div className="space-y-4">
                            <Skeleton className="h-5 w-32" />
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {[1, 2, 3].map((i) => (
                                    <motion.div
                                        key={i}
                                        animate={{ opacity: [0.5, 1, 0.5] }}
                                        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
                                        className="p-4 border rounded-lg space-y-2"
                                    >
                                        <Skeleton className="h-6 w-6 mx-auto" />
                                        <Skeleton className="h-4 w-16 mx-auto" />
                                    </motion.div>
                                ))}
                            </div>
                        </div>

                        {/* Payment Form Fields */}
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-20" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-16" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-12" />
                                    <Skeleton className="h-10 w-full" />
                                </div>
                            </div>
                        </div>

                        {/* Payment Button */}
                        <motion.div
                            animate={{ opacity: [0.5, 1, 0.5] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                            className="pt-4"
                        >
                            <Skeleton className="h-12 w-full" />
                        </motion.div>
                    </CardContent>
                </Card>

                {/* Security Notice */}
                <div className="text-center space-y-1">
                    <Skeleton className="h-4 w-64 mx-auto" />
                    <Skeleton className="h-4 w-48 mx-auto" />
                </div>
            </div>
        </div>
    );
}

/**
 * Loading skeleton for payment method management
 * Matches the structure of PaymentMethodManager component
 */
export function PaymentMethodSkeleton() {
    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div className="space-y-2">
                        <Skeleton className="h-6 w-32" />
                        <Skeleton className="h-4 w-64" />
                    </div>
                    <Skeleton className="h-9 w-28" />
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {/* Payment Methods List */}
                    {[1, 2].map((i) => (
                        <motion.div
                            key={i}
                            animate={{ opacity: [0.5, 1, 0.5] }}
                            transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
                            className="flex items-center justify-between p-4 border rounded-lg"
                        >
                            <div className="flex items-center space-x-4">
                                <Skeleton className="h-10 w-10 rounded-full" />
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <Skeleton className="h-5 w-32" />
                                        {i === 1 && <Skeleton className="h-5 w-16 rounded-full" />}
                                    </div>
                                    <Skeleton className="h-4 w-24" />
                                </div>
                            </div>

                            <div className="flex items-center space-x-2">
                                {i !== 1 && <Skeleton className="h-8 w-20" />}
                                {i !== 1 && <Skeleton className="h-8 w-8" />}
                            </div>
                        </motion.div>
                    ))}

                    {/* Add Method Button */}
                    <div className="pt-4 border-t">
                        <Skeleton className="h-9 w-40" />
                    </div>
                </div>

                {/* Security Notice */}
                <div className="mt-6 p-4 bg-muted/30 rounded-lg">
                    <div className="flex items-start gap-3">
                        <Skeleton className="h-5 w-5 mt-0.5" />
                        <div className="space-y-2 flex-1">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

/**
 * Compact loading skeleton for inline payment processing states
 */
export function PaymentProcessingSkeleton() {
    return (
        <div className="flex items-center justify-center p-8">
            <div className="text-center space-y-4">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-8 h-8 border-2 border-muted border-t-primary rounded-full mx-auto"
                />
                <div className="space-y-2">
                    <Skeleton className="h-5 w-40 mx-auto" />
                    <Skeleton className="h-4 w-56 mx-auto" />
                </div>
            </div>
        </div>
    );
}

/**
 * Loading skeleton for subscription success page
 */
export function SubscriptionSuccessSkeleton() {
    return (
        <div className="container mx-auto py-8 px-4">
            <div className="max-w-2xl mx-auto text-center space-y-8">
                {/* Success Icon */}
                <motion.div
                    animate={{ scale: [0.9, 1.1, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="mx-auto"
                >
                    <Skeleton className="h-16 w-16 rounded-full mx-auto" />
                </motion.div>

                {/* Success Message */}
                <div className="space-y-4">
                    <Skeleton className="h-8 w-64 mx-auto" />
                    <Skeleton className="h-5 w-80 mx-auto" />
                </div>

                {/* Payment Details Card */}
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-32 mx-auto" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[1, 2, 3, 4].map((i) => (
                                <div key={i} className="space-y-2">
                                    <Skeleton className="h-4 w-20" />
                                    <Skeleton className="h-5 w-24" />
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Skeleton className="h-10 w-40" />
                    <Skeleton className="h-10 w-32" />
                </div>
            </div>
        </div>
    );
}
