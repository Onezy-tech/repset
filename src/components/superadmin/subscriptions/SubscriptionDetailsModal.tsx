"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import { api } from "@/trpc";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import RecordManualPaymentModal from "./RecordManualPaymentModal";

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
    const [showManualPaymentModal, setShowManualPaymentModal] = useState(false);

    // Disable body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            // Save current scroll position
            const scrollY = window.scrollY;
            document.body.style.position = 'fixed';
            document.body.style.top = `-${scrollY}px`;
            document.body.style.width = '100%';
            document.body.style.overflow = 'hidden';
        } else {
            // Restore scroll position
            const scrollY = document.body.style.top;
            document.body.style.position = '';
            document.body.style.top = '';
            document.body.style.width = '';
            document.body.style.overflow = '';
            if (scrollY) {
                window.scrollTo(0, parseInt(scrollY || '0') * -1);
            }
        }

        return () => {
            document.body.style.position = '';
            document.body.style.top = '';
            document.body.style.width = '';
            document.body.style.overflow = '';
        };
    }, [isOpen]);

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

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="subscription-details-modal"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    style={{ position: 'fixed', inset: 0, zIndex: 9999 }}
                    className="bg-black/60 backdrop-blur-md flex items-center justify-center p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ duration: 0.2 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
                    >
                        {/* Modal Header */}
                        <div className="p-6 border-b border-gray-800 flex-shrink-0">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xl font-semibold text-white">Subscription Details</h2>
                                <button
                                    onClick={onClose}
                                    className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>

                        {/* Modal Content - Scrollable */}
                        <div className="flex-1 overflow-y-auto p-6">
                            {isLoading ? (
                                <div className="space-y-4">
                                    {[...Array(6)].map((_, i) => (
                                        <div key={i} className="h-16 bg-gray-800 rounded animate-pulse"></div>
                                    ))}
                                </div>
                            ) : !subscription ? (
                                <div className="text-center py-12">
                                    <p className="text-gray-400">The subscription could not be loaded.</p>
                                </div>
                            ) : (
                                <Tabs defaultValue="overview" className="space-y-4">
                                    <TabsList className="grid w-full grid-cols-4">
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
                                                    <CardTitle className="text-base">Subscription Information</CardTitle>
                                                </CardHeader>
                                                <CardContent className="space-y-3">
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-sm font-medium">Status:</span>
                                                        {getStatusBadge(subscription.status)}
                                                    </div>
                                                    {subscription.trialStatus && (
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-sm font-medium">Trial Status:</span>
                                                            {getTrialStatusBadge(subscription.trialStatus)}
                                                        </div>
                                                    )}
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
                                                            <span className="text-sm font-mono text-xs">
                                                                {subscription.razorpaySubscriptionId}
                                                            </span>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>

                                            {/* User Info */}
                                            <Card>
                                                <CardHeader>
                                                    <CardTitle className="text-base">User Information</CardTitle>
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
                                                    <CardTitle className="text-base">Plan Information</CardTitle>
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
                                                </CardContent>
                                            </Card>

                                            {/* Recent Payments Summary */}
                                            <Card>
                                                <CardHeader>
                                                    <CardTitle className="text-base">Recent Payments</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    {subscription.payments.length === 0 ? (
                                                        <p className="text-sm text-muted-foreground">No payments found</p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {subscription.payments.slice(0, 3).map((payment: any, index: number) => (
                                                                <div key={payment.id && payment.id.trim() !== '' ? payment.id : `payment-${index}`} className="flex justify-between items-center p-2 border border-gray-700 rounded">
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
                                                <CardTitle className="text-base">Payment History</CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                {subscription.payments.length === 0 ? (
                                                    <div className="text-center py-8">
                                                        <i className="ri-money-dollar-circle-line text-4xl text-gray-400"></i>
                                                        <p className="text-gray-500 mt-2">No payments found</p>
                                                    </div>
                                                ) : (
                                                    <div className="overflow-x-auto">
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
                                                                {subscription.payments.map((payment: any, index: number) => (
                                                                    <TableRow key={payment.id && payment.id.trim() !== '' ? payment.id : `payment-row-${index}`}>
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
                                                    </div>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </TabsContent>

                                    <TabsContent value="gyms" className="space-y-4">
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="text-base">Associated Gyms</CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                {subscription.gyms.length === 0 ? (
                                                    <div className="text-center py-8">
                                                        <i className="ri-building-line text-4xl text-gray-400"></i>
                                                        <p className="text-gray-500 mt-2">No gyms registered</p>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-3">
                                                        {subscription.gyms.map((gym: any, index: number) => (
                                                            <div key={gym.id && gym.id.trim() !== '' ? gym.id : `gym-${index}`} className="flex items-center justify-between p-4 border border-gray-700 rounded-lg">
                                                                <div>
                                                                    <h4 className="font-medium text-white">{gym.name}</h4>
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
                                        {/* Manual Payment Recording */}
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="text-base">Record Manual Payment</CardTitle>
                                            </CardHeader>
                                            <CardContent className="space-y-4">
                                                <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                                                    <div className="flex items-center">
                                                        <i className="ri-information-line text-blue-400 mr-2"></i>
                                                        <span className="text-sm font-medium text-blue-300">
                                                            Record payments received outside of Razorpay (bank transfer, cash, etc.)
                                                        </span>
                                                    </div>
                                                </div>

                                                <Button
                                                    onClick={() => setShowManualPaymentModal(true)}
                                                    className="w-full"
                                                    variant="default"
                                                >
                                                    <i className="ri-money-dollar-circle-line mr-2"></i>
                                                    Record Manual Payment
                                                </Button>

                                                <div className="text-sm text-muted-foreground">
                                                    <p className="font-medium mb-2">Use this when:</p>
                                                    <ul className="space-y-1">
                                                        <li>• Gym owner pays via bank transfer</li>
                                                        <li>• Payment received in cash</li>
                                                        <li>• Cheque payment cleared</li>
                                                        <li>• Special payment arrangements</li>
                                                    </ul>
                                                </div>
                                            </CardContent>
                                        </Card>

                                        {/* Status Management */}
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="text-base">Manual Subscription Management</CardTitle>
                                            </CardHeader>
                                            <CardContent className="space-y-4">
                                                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                                                    <div className="flex items-center">
                                                        <i className="ri-alert-line text-yellow-400 mr-2"></i>
                                                        <span className="text-sm font-medium text-yellow-300">
                                                            Warning: Manual status changes will affect user access and gym status
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="space-y-4">
                                                    <div>
                                                        <label className="text-sm font-medium text-gray-300 mb-2 block">Update Subscription Status</label>
                                                        <div className="flex gap-2">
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
                                                        <p className="font-medium mb-2">Status Effects:</p>
                                                        <ul className="space-y-1">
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
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}

            {/* Manual Payment Modal */}
            {subscription && showManualPaymentModal && (
                <RecordManualPaymentModal
                    key="manual-payment-modal"
                    isOpen={showManualPaymentModal}
                    onClose={() => setShowManualPaymentModal(false)}
                    subscriptionId={subscriptionId}
                    subscriptionDetails={{
                        planName: subscription.plan.name,
                        planPrice: subscription.plan.price,
                        userName: subscription.user.name || "No Name",
                        userEmail: subscription.user.email,
                    }}
                    onSuccess={() => {
                        refetch();
                        onRefresh();
                    }}
                />
            )}
        </AnimatePresence>
    );
}
