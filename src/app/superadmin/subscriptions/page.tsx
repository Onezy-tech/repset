import SubscriptionManagementDashboard from "@/components/superadmin/subscriptions/SubscriptionManagementDashboard";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { verifySuperAdminAccess } from "@/lib/superAdminAuth";
import { redirect } from "next/navigation";
import { Suspense } from "react";

// Force dynamic rendering since we use auth() which requires headers
export const dynamic = 'force-dynamic';

function LoadingSkeleton() {
    return (
        <div className="space-y-6">
            {/* Stats Cards Skeleton */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                    <Card key={i}>
                        <CardHeader className="space-y-2">
                            <Skeleton className="h-4 w-20" />
                        </CardHeader>
                        <CardContent>
                            <Skeleton className="h-8 w-24" />
                            <Skeleton className="h-3 w-32 mt-2" />
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Analytics Charts Skeleton */}
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-32" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-64 w-full" />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-24" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-64 w-full" />
                    </CardContent>
                </Card>
            </div>

            {/* Subscriptions Table Skeleton */}
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-32" />
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {[...Array(5)].map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full" />
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default async function SubscriptionsPage() {
    // Verify SuperAdmin access first
    const { isAuthorized } = await verifySuperAdminAccess();
    if (!isAuthorized) {
        redirect("/"); // Redirect unauthorized users
    }

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Subscription Management</h1>
                    <p className="text-gray-600 mt-2">
                        Monitor and manage platform subscriptions, analytics, and billing
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                        <i className="ri-download-line mr-2"></i>
                        Export Data
                    </button>
                    <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                        <i className="ri-refresh-line mr-2"></i>
                        Refresh
                    </button>
                </div>
            </div>

            <Suspense fallback={<LoadingSkeleton />}>
                <SubscriptionManagementDashboard />
            </Suspense>
        </div>
    );
}