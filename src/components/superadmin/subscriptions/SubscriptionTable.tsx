"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import { useState } from "react";
import SubscriptionDetailsModal from "./SubscriptionDetailsModal";

interface Subscription {
    id: string;
    status: string;
    trialStatus: string | null;
    startDate: Date;
    trialEndDate: Date | null;
    currentPeriodEnd: Date | null;
    nextBillingAt: Date | null;
    razorpaySubscriptionId: string | null;
    createdAt: Date;
    plan: {
        id: string;
        name: string;
        price: number;
        duration: number;
        trialDuration: number;
        gymLimit: number;
    };
    user: {
        id: string;
        name: string | null;
        email: string;
        createdAt: Date;
    };
    gyms: Array<{
        id: string;
        name: string;
        status: string;
    }>;
    recentPayments: Array<{
        id: string;
        amount: number;
        finalAmount: number;
        createdAt: Date;
        providerPaymentId: string | null;
    }>;
}

interface SubscriptionTableProps {
    subscriptions: Subscription[];
    totalCount: number;
    currentPage: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    isLoading: boolean;
    onRefresh: () => void;
}

export default function SubscriptionTable({
    subscriptions,
    totalCount,
    currentPage,
    pageSize,
    onPageChange,
    isLoading,
    onRefresh,
}: SubscriptionTableProps) {
    const [selectedSubscription, setSelectedSubscription] = useState<string | null>(null);

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            ACTIVE: { variant: "default" as const, color: "bg-green-100 text-green-800" },
            TRIAL: { variant: "secondary" as const, color: "bg-blue-100 text-blue-800" },
            EXPIRED: { variant: "destructive" as const, color: "bg-red-100 text-red-800" },
            CANCELLED: { variant: "outline" as const, color: "bg-gray-100 text-gray-800" },
            PENDING: { variant: "secondary" as const, color: "bg-yellow-100 text-yellow-800" },
        };

        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;

        return (
            <Badge variant={config.variant} className={config.color}>
                {status}
            </Badge>
        );
    };

    const getTrialStatusBadge = (trialStatus: string | null) => {
        if (!trialStatus) return null;

        const statusConfig = {
            ACTIVE: { color: "bg-blue-100 text-blue-800" },
            EXPIRING_SOON: { color: "bg-orange-100 text-orange-800" },
            EXPIRED: { color: "bg-red-100 text-red-800" },
            CONVERTED: { color: "bg-green-100 text-green-800" },
        };

        const config = statusConfig[trialStatus as keyof typeof statusConfig];
        if (!config) return null;

        return (
            <Badge variant="outline" className={config.color}>
                {trialStatus.replace("_", " ")}
            </Badge>
        );
    };

    const totalPages = Math.ceil(totalCount / pageSize);

    return (
        <div className="space-y-4">
            {/* Table */}
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Plan</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Trial Status</TableHead>
                            <TableHead>Gyms</TableHead>
                            <TableHead>Revenue</TableHead>
                            <TableHead>Next Billing</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            // Loading skeleton
                            [...Array(5)].map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell>
                                        <div className="space-y-2">
                                            <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                                            <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4"></div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="h-6 bg-gray-200 rounded animate-pulse w-16"></div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="h-6 bg-gray-200 rounded animate-pulse w-20"></div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="h-8 bg-gray-200 rounded animate-pulse w-16"></div>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : subscriptions.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8">
                                    <div className="flex flex-col items-center space-y-2">
                                        <i className="ri-file-list-3-line text-4xl text-gray-400"></i>
                                        <p className="text-gray-500">No subscriptions found</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            subscriptions.map((subscription) => (
                                <TableRow key={subscription.id}>
                                    <TableCell>
                                        <div>
                                            <div className="font-medium">
                                                {subscription.user.name || "No Name"}
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                {subscription.user.email}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div>
                                            <div className="font-medium">{subscription.plan.name}</div>
                                            <div className="text-sm text-muted-foreground">
                                                {formatCurrency(subscription.plan.price)}/month
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {getStatusBadge(subscription.status)}
                                    </TableCell>
                                    <TableCell>
                                        {getTrialStatusBadge(subscription.trialStatus)}
                                    </TableCell>
                                    <TableCell>
                                        <div className="space-y-1">
                                            {subscription.gyms.length === 0 ? (
                                                <span className="text-sm text-muted-foreground">No gyms</span>
                                            ) : (
                                                subscription.gyms.slice(0, 2).map((gym) => (
                                                    <div key={gym.id} className="text-sm">
                                                        <span className="font-medium">{gym.name}</span>
                                                        <Badge variant="outline" className="ml-2 text-xs">
                                                            {gym.status}
                                                        </Badge>
                                                    </div>
                                                ))
                                            )}
                                            {subscription.gyms.length > 2 && (
                                                <div className="text-xs text-muted-foreground">
                                                    +{subscription.gyms.length - 2} more
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {subscription.recentPayments.length > 0 ? (
                                            <div>
                                                <div className="font-medium">
                                                    {formatCurrency(subscription.recentPayments[0]?.finalAmount || 0)}
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    Last payment
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">No payments</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {subscription.nextBillingAt ? (
                                            <div className="text-sm">
                                                {formatDate(subscription.nextBillingAt)}
                                            </div>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">-</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setSelectedSubscription(subscription.id)}
                                        >
                                            <i className="ri-eye-line mr-1"></i>
                                            View
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                        Showing {currentPage * pageSize + 1} to{" "}
                        {Math.min((currentPage + 1) * pageSize, totalCount)} of {totalCount} subscriptions
                    </div>
                    <div className="flex items-center space-x-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onPageChange(currentPage - 1)}
                            disabled={currentPage === 0}
                        >
                            <i className="ri-arrow-left-line mr-1"></i>
                            Previous
                        </Button>
                        <div className="flex items-center space-x-1">
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                const pageNum = currentPage < 3 ? i : currentPage - 2 + i;
                                if (pageNum >= totalPages) return null;

                                return (
                                    <Button
                                        key={pageNum}
                                        variant={pageNum === currentPage ? "default" : "outline"}
                                        size="sm"
                                        onClick={() => onPageChange(pageNum)}
                                        className="w-8 h-8 p-0"
                                    >
                                        {pageNum + 1}
                                    </Button>
                                );
                            })}
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onPageChange(currentPage + 1)}
                            disabled={currentPage >= totalPages - 1}
                        >
                            Next
                            <i className="ri-arrow-right-line ml-1"></i>
                        </Button>
                    </div>
                </div>
            )}

            {/* Subscription Details Modal */}
            {selectedSubscription && (
                <SubscriptionDetailsModal
                    subscriptionId={selectedSubscription}
                    isOpen={!!selectedSubscription}
                    onClose={() => setSelectedSubscription(null)}
                    onRefresh={onRefresh}
                />
            )}
        </div>
    );
}
