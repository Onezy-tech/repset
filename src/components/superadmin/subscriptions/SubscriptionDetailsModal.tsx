"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import { api } from "@/trpc";
import { useState } from "react";
import { toast } from "sonner";

interface SubscriptionDetailsModalProps {
    subscriptionId: string;
    isOpen: boolean;
    onClose: () => void;
    onRefresh: () => void;
}

export default function SubscriptionDetailsModal({
    subscriptionId,
    isOpen,
    onClose,
    onRefresh,
}: SubscriptionDetailsModalProps) {
    const [newStatus, setNewStatus] = useState<string>("");
    const [isUpdating, setIsUpdating] = useState(false);

    // Fetch subscription details
    const { data: subscriptionData, isLoading, refetch } = api.superAdmin.subscriptions.getSubscriptionById.useQuery(
        { subscriptionId },
        { enabled: isOpen && !!subscriptionId }
    );

    // Update subscription mutation
    const updateSubscription = api.superAdmin.subscriptions.updateSubscription.useMutation({
        onSuccess: () => {
            toast.success("Subscription updated successfully");
            refetch();
            onRefresh();
            setNewStatus("");
            setIsUpdating(false);
        },
        onError: (error) => {
            toast.error(`Failed to update subscription: ${error.message}`);
            setIsUpdating(false);
        },
    });

    const subscription = subscriptionData?.data;

    const handleStatusUpdate = async () => {
        if (!newStatus || !subscription) return;

        setIsUpdating(true);
        updateSubscription.mutate({
            subscriptionId: subscription.id,
            status: newStatus as any,
        });
    };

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

    if (isLoading) {
        return (
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Loading Subscription Details...</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    if (!subscription) {
        return (
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Subscription Not Found</DialogTitle>
                    </DialogHeader>
                    <p>The subscription could not be loaded.</p>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Subscription Details</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="overview" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="payments">Payment History</TabsTrigger>
                        <TabsTrigger value="gyms">Associated Gyms</TabsTrigger>
                        <TabsTrigger value="management">Management</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            {/* Subscription Info */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Subscription Information</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Status:</span>
                                        {getStatusBadge(subscription.status)}
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Trial Status:</span>
                                        {getTrialStatusBadge(subscription.trialStatus)}
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Start Date:</span>
                                        <span className="text-sm">{formatDate(subscription.startDate)}</span>
                                    </div>
                                    {subscription.trialEndDate && (
                                        <div className="flex justify-between">
                                            <span className="text-sm font-medium">Trial End:</span>
                                            <span className="text-sm">{formatDate(subscription.trialEndDate)}</span>
                                        </div>
                                    )}
                                    {subscription.currentPeriodEnd && (
                                        <div className="flex justify-between">
                                            <span className="text-sm font-medium">Current Period End:</span>
                                            <span className="text-sm">{formatDate(subscription.currentPeriodEnd)}</span>
                                        </div>
                                    )}
                                    {subscription.nextBillingAt && (
                                        <div className="flex justify-between">
                                            <span className="text-sm font-medium">Next Billing:</span>
                                            <span className="text-sm">{formatDate(subscription.nextBillingAt)}</span>
                                        </div>
                                    )}
                                    {subscription.razorpaySubscriptionId && (
                                        <div className="flex justify-between">
                                            <span className="text-sm font-medium">Razorpay ID:</span>
                                            <span className="text-sm font-mono">
                                                {subscription.razorpaySubscriptionId}
                                            </span>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* User Info */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>User Information</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Name:</span>
                                        <span className="text-sm">{subscription.user.name || "No Name"}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Email:</span>
                                        <span className="text-sm">{subscription.user.email}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">User Since:</span>
                                        <span className="text-sm">{formatDate(subscription.user.createdAt)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Total Gyms:</span>
                                        <span className="text-sm">{subscription.gyms.length}</span>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Plan Info */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Plan Information</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Plan Name:</span>
                                        <span className="text-sm font-medium">{subscription.plan.name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Price:</span>
                                        <span className="text-sm">{formatCurrency(subscription.plan.price)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Duration:</span>
                                        <span className="text-sm">{subscription.plan.duration} days</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Trial Duration:</span>
                                        <span className="text-sm">{subscription.plan.trialDuration} days</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm font-medium">Gym Limit:</span>
                                        <span className="text-sm">{subscription.plan.gymLimit}</span>
                                    </div>
                                    {subscription.plan.features && subscription.plan.features.length > 0 && (
                                        <div>
                                            <span className="text-sm font-medium">Features:</span>
                                            <ul className="text-sm mt-1 space-y-1">
                                                {subscription.plan.features.map((feature: string, index: number) => (
                                                    <li key={index} className="flex items-center">
                                                        <i className="ri-check-line text-green-600 mr-2"></i>
                                                        {feature}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Recent Payments Summary */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>Recent Payments</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {subscription.payments.length === 0 ? (
                                        <p className="text-sm text-muted-foreground">No payments found</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {subscription.payments.slice(0, 3).map((payment: any) => (
                                                <div key={payment.id} className="flex justify-between items-center p-2 border rounded">
                                                    <div>
                                                        <div className="text-sm font-medium">
                                                            {formatCurrency(payment.finalAmount)}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {formatDate(payment.createdAt)}
                                                        </div>
                                                    </div>
                                                    <Badge variant="outline" className="bg-green-100 text-green-800">
                                                        {payment.status}
                                                    </Badge>
                                                </div>
                                            ))}
                                            {subscription.payments.length > 3 && (
                                                <p className="text-xs text-muted-foreground text-center">
                                                    +{subscription.payments.length - 3} more payments
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="payments" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Payment History</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {subscription.payments.length === 0 ? (
                                    <div className="text-center py-8">
                                        <i className="ri-money-dollar-circle-line text-4xl text-gray-400"></i>
                                        <p className="text-gray-500 mt-2">No payments found</p>
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Amount</TableHead>
                                                <TableHead>Final Amount</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Type</TableHead>
                                                <TableHead>Payment ID</TableHead>
                                                <TableHead>Date</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {subscription.payments.map((payment: any) => (
                                                <TableRow key={payment.id}>
                                                    <TableCell>{formatCurrency(payment.amount)}</TableCell>
                                                    <TableCell className="font-medium">
                                                        {formatCurrency(payment.finalAmount)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="bg-green-100 text-green-800">
                                                            {payment.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>{payment.paymentType || "N/A"}</TableCell>
                                                    <TableCell className="font-mono text-xs">
                                                        {payment.providerPaymentId || "N/A"}
                                                    </TableCell>
                                                    <TableCell>{formatDate(payment.createdAt)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="gyms" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Associated Gyms</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {subscription.gyms.length === 0 ? (
                                    <div className="text-center py-8">
                                        <i className="ri-building-line text-4xl text-gray-400"></i>
                                        <p className="text-gray-500 mt-2">No gyms registered</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {subscription.gyms.map((gym: any) => (
                                            <div key={gym.id} className="flex items-center justify-between p-4 border rounded-lg">
                                                <div>
                                                    <h4 className="font-medium">{gym.name}</h4>
                                                    <p className="text-sm text-muted-foreground">
                                                        Created: {formatDate(gym.createdAt)}
                                                    </p>
                                                </div>
                                                <Badge variant="outline">
                                                    {gym.status}
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="management" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Manual Subscription Management</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                                    <div className="flex items-center">
                                        <i className="ri-alert-line text-yellow-600 mr-2"></i>
                                        <span className="text-sm font-medium text-yellow-800">
                                            Warning: Manual status changes will affect user access and gym status
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="text-sm font-medium">Update Subscription Status</label>
                                        <div className="flex gap-2 mt-2">
                                            <Select value={newStatus} onValueChange={setNewStatus}>
                                                <SelectTrigger className="flex-1">
                                                    <SelectValue placeholder="Select new status" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="ACTIVE">Active</SelectItem>
                                                    <SelectItem value="TRIAL">Trial</SelectItem>
                                                    <SelectItem value="EXPIRED">Expired</SelectItem>
                                                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                                                    <SelectItem value="PENDING">Pending</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <Button
                                                onClick={handleStatusUpdate}
                                                disabled={!newStatus || isUpdating || newStatus === subscription.status}
                                            >
                                                {isUpdating ? (
                                                    <>
                                                        <i className="ri-loader-line animate-spin mr-2"></i>
                                                        Updating...
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className="ri-save-line mr-2"></i>
                                                        Update Status
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="text-sm text-muted-foreground">
                                        <p><strong>Status Effects:</strong></p>
                                        <ul className="mt-1 space-y-1">
                                            <li>• <strong>Active:</strong> Full access, gym status set to ACTIVE</li>
                                            <li>• <strong>Trial:</strong> Trial access, gym status set to ON_TRIAL</li>
                                            <li>• <strong>Expired:</strong> No access, gym status set to EXPIRED</li>
                                            <li>• <strong>Cancelled:</strong> No access, gym status set to EXPIRED</li>
                                            <li>• <strong>Pending:</strong> Limited access, gym status unchanged</li>
                                        </ul>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}