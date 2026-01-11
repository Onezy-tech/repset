"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatNumber, formatPercentage } from "@/lib/format-utils";
import { api } from "@/trpc";
import { useState } from "react";
import PlanDistributionChart from "./PlanDistributionChart";
import RevenueChart from "./RevenueChart";
import SubscriptionAnalytics from "./SubscriptionAnalytics";
import SubscriptionTable from "./SubscriptionTable";

export default function SubscriptionManagementDashboard() {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("");
    const [trialStatusFilter, setTrialStatusFilter] = useState<string>("");
    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize] = useState(20);

    // Fetch subscription analytics
    const { data: analyticsData, isLoading: analyticsLoading } = api.superAdmin.subscriptions.getSubscriptionAnalytics.useQuery();

    // Fetch subscriptions with filters
    const { data: subscriptionsData, isLoading: subscriptionsLoading, refetch } = api.superAdmin.subscriptions.getAllSubscriptions.useQuery({
        search: searchTerm,
        status: (statusFilter as "ACTIVE" | "INACTIVE" | "CANCELLED" | "EXPIRED" | undefined) || undefined,
        trialStatus: (trialStatusFilter as "ACTIVE" | "EXPIRED" | "EXPIRING_SOON" | "CONVERTED" | undefined) || undefined,
        limit: pageSize,
        offset: currentPage * pageSize,
    });

    // Fetch revenue analytics
    const { data: revenueData, isLoading: revenueLoading } = api.superAdmin.subscriptions.getRevenueAnalytics.useQuery({
        period: "30d",
    });

    const analytics = analyticsData?.data;
    const subscriptions = subscriptionsData?.data;
    const revenue = revenueData?.data;

    const handleSearch = (value: string) => {
        setSearchTerm(value);
        setCurrentPage(0); // Reset to first page when searching
    };

    const handleStatusFilter = (value: string) => {
        setStatusFilter(value === "all" ? "" : value);
        setCurrentPage(0);
    };

    const handleTrialStatusFilter = (value: string) => {
        setTrialStatusFilter(value === "all" ? "" : value);
        setCurrentPage(0);
    };

    const handleRefresh = () => {
        refetch();
    };

    if (analyticsLoading) {
        return <div>Loading analytics...</div>;
    }

    return (
        <div className="space-y-6">
            {/* Analytics Overview */}
            {analytics && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Subscriptions</CardTitle>
                            <i className="ri-file-list-3-line text-purple-600 text-xl"></i>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatNumber(analytics.totalSubscriptions)}</div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {analytics.activeSubscriptions} active
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
                            <i className="ri-checkbox-circle-line text-green-600 text-xl"></i>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatNumber(analytics.activeSubscriptions)}</div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {analytics.trialSubscriptions} on trial
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                            <i className="ri-money-dollar-circle-line text-purple-600 text-xl"></i>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatCurrency(analytics.monthlyRevenue)}</div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Total: {formatCurrency(analytics.totalRevenue)}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Trial Conversion</CardTitle>
                            <i className="ri-arrow-up-circle-line text-green-600 text-xl"></i>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{formatPercentage(analytics.conversionRate / 100)}</div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {analytics.trialConversions} conversions
                            </p>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Analytics Charts */}
            <Tabs defaultValue="overview" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="revenue">Revenue Analytics</TabsTrigger>
                    <TabsTrigger value="plans">Plan Distribution</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                    <div className="grid gap-6 lg:grid-cols-2">
                        {revenue && !revenueLoading && (
                            <RevenueChart data={revenue as any} />
                        )}
                        {analytics && (
                            <PlanDistributionChart data={analytics.planDistribution} />
                        )}
                    </div>
                </TabsContent>

                <TabsContent value="revenue" className="space-y-4">
                    {revenue && !revenueLoading && (
                        <SubscriptionAnalytics revenueData={revenue as any} />
                    )}
                </TabsContent>

                <TabsContent value="plans" className="space-y-4">
                    {analytics && (
                        <div className="grid gap-6">
                            <PlanDistributionChart data={analytics.planDistribution} />
                            <Card>
                                <CardHeader>
                                    <CardTitle>Plan Performance</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {analytics.planDistribution.map((plan) => (
                                            <div key={plan.planId} className="flex items-center justify-between p-4 border rounded-lg">
                                                <div>
                                                    <h4 className="font-medium">{plan.planName}</h4>
                                                    <p className="text-sm text-muted-foreground">
                                                        {plan.count} active subscriptions
                                                    </p>
                                                </div>
                                                <Badge variant="secondary">
                                                    {((plan.count / analytics.totalSubscriptions) * 100).toFixed(1)}%
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Filters and Search */}
            <Card>
                <CardHeader>
                    <CardTitle>Subscription Management</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-4 mb-6">
                        <div className="flex-1">
                            <Input
                                placeholder="Search by user name, email, or Razorpay ID..."
                                value={searchTerm}
                                onChange={(e) => handleSearch(e.target.value)}
                                className="w-full"
                            />
                        </div>
                        <Select value={statusFilter || "all"} onValueChange={handleStatusFilter}>
                            <SelectTrigger className="w-full sm:w-48">
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="ACTIVE">Active</SelectItem>
                                <SelectItem value="INACTIVE">Inactive</SelectItem>
                                <SelectItem value="EXPIRED">Expired</SelectItem>
                                <SelectItem value="CANCELLED">Cancelled</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={trialStatusFilter || "all"} onValueChange={handleTrialStatusFilter}>
                            <SelectTrigger className="w-full sm:w-48">
                                <SelectValue placeholder="Filter by trial status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Trial Statuses</SelectItem>
                                <SelectItem value="ACTIVE">Active Trial</SelectItem>
                                <SelectItem value="EXPIRING_SOON">Expiring Soon</SelectItem>
                                <SelectItem value="EXPIRED">Expired Trial</SelectItem>
                                <SelectItem value="CONVERTED">Converted</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button onClick={handleRefresh} variant="outline">
                            <i className="ri-refresh-line mr-2"></i>
                            Refresh
                        </Button>
                    </div>

                    {/* Subscriptions Table */}
                    {subscriptions && (
                        <SubscriptionTable
                            subscriptions={subscriptions.subscriptions}
                            totalCount={subscriptions.totalCount}
                            currentPage={currentPage}
                            pageSize={pageSize}
                            onPageChange={setCurrentPage}
                            isLoading={subscriptionsLoading}
                            onRefresh={handleRefresh}
                        />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
