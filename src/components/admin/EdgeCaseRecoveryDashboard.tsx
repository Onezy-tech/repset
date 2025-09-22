/**
 * Edge Case Recovery Dashboard
 * Admin interface for monitoring and managing edge case recovery operations
 * Requirements: 10.1, 10.2, 10.3, 10.4 - Admin monitoring and control
 */

"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Activity,
    AlertCircle,
    AlertTriangle,
    CheckCircle,
    Database,
    RefreshCw,
    Shield,
    TrendingUp,
    Users
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../trpc";

// Type definitions for session data
interface PaymentSession {
    sessionId: string;
    userId: string;
    startTime: Date;
    lastActivity: Date;
    status?: "active" | "completed" | "abandoned" | "recovered";
    paymentId?: string;
}

export function EdgeCaseRecoveryDashboard() {
    const [activeTab, setActiveTab] = useState("overview");

    // API queries and mutations
    const sessionStatsQuery = api.edgeCaseRecovery.getSessionStatistics.useQuery();
    const consistencyCheckMutation = api.edgeCaseRecovery.performConsistencyCheck.useMutation();
    const reconciliationMutation = api.edgeCaseRecovery.performPaymentReconciliation.useMutation();
    const cleanupSessionsMutation = api.edgeCaseRecovery.cleanupAbandonedSessions.useMutation();

    const handleConsistencyCheck = async () => {
        try {
            const result = await consistencyCheckMutation.mutateAsync();

            if (result.success && result.result) {
                const { result: checkResult } = result;

                if (checkResult.criticalIssues.length > 0) {
                    toast.error(`Found ${checkResult.criticalIssues.length} critical issues requiring attention`);
                } else {
                    toast.success(`Consistency check completed. Found ${checkResult.issuesFound} issues, fixed ${checkResult.issuesFixed}`);
                }
            } else {
                toast.error("Consistency check failed");
            }
        } catch (error) {
            toast.error("Failed to perform consistency check");
        }
    };

    const handleReconciliation = async () => {
        try {
            const result = await reconciliationMutation.mutateAsync();

            if (result.success && result.result) {
                const { result: reconciliationResult } = result;

                if (reconciliationResult.criticalIssues.length > 0) {
                    toast.error(`Reconciliation found ${reconciliationResult.criticalIssues.length} critical issues`);
                } else {
                    toast.success(`Reconciliation completed. Fixed ${reconciliationResult.issuesFixed} out of ${reconciliationResult.issuesFound} issues`);
                }
            } else {
                toast.error("Payment reconciliation failed");
            }
        } catch (error) {
            toast.error("Failed to perform payment reconciliation");
        }
    };

    const handleCleanupSessions = async () => {
        try {
            const result = await cleanupSessionsMutation.mutateAsync();

            if (result.success) {
                toast.success(`Cleaned up ${result.cleanedSessions} abandoned sessions`);
                sessionStatsQuery.refetch();
            } else {
                toast.error("Failed to cleanup abandoned sessions");
            }
        } catch (error) {
            toast.error("Failed to cleanup sessions");
        }
    };

    const sessionStats = sessionStatsQuery.data?.statistics;
    const activeSessions: PaymentSession[] = sessionStatsQuery.data?.activeSessions || [];
    const abandonedSessions: PaymentSession[] = sessionStatsQuery.data?.abandonedSessions || [];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Edge Case Recovery Dashboard</h1>
                    <p className="text-muted-foreground">
                        Monitor and manage payment system edge cases and recovery operations
                    </p>
                </div>
                <Button
                    onClick={() => sessionStatsQuery.refetch()}
                    variant="outline"
                    size="sm"
                    disabled={sessionStatsQuery.isLoading}
                >
                    <RefreshCw className={`h-4 w-4 mr-2 ${sessionStatsQuery.isLoading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="sessions">Payment Sessions</TabsTrigger>
                    <TabsTrigger value="consistency">Data Consistency</TabsTrigger>
                    <TabsTrigger value="reconciliation">Reconciliation</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                                <Activity className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{sessionStats?.activeSessions || 0}</div>
                                <p className="text-xs text-muted-foreground">
                                    Currently processing payments
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Abandoned Sessions</CardTitle>
                                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{sessionStats?.abandonedSessions || 0}</div>
                                <p className="text-xs text-muted-foreground">
                                    Require recovery processing
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Completed Sessions</CardTitle>
                                <CheckCircle className="h-4 w-4 text-green-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{sessionStats?.completedSessions || 0}</div>
                                <p className="text-xs text-muted-foreground">
                                    Successfully processed
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Recovered Sessions</CardTitle>
                                <TrendingUp className="h-4 w-4 text-blue-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{sessionStats?.recoveredSessions || 0}</div>
                                <p className="text-xs text-muted-foreground">
                                    Recovered after issues
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Database className="h-5 w-5" />
                                    Data Consistency
                                </CardTitle>
                                <CardDescription>
                                    Check and fix data consistency issues
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    onClick={handleConsistencyCheck}
                                    disabled={consistencyCheckMutation.isLoading}
                                    className="w-full"
                                >
                                    {consistencyCheckMutation.isLoading && (
                                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                    )}
                                    Run Consistency Check
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Shield className="h-5 w-5" />
                                    Payment Reconciliation
                                </CardTitle>
                                <CardDescription>
                                    Reconcile payments and fix webhook failures
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    onClick={handleReconciliation}
                                    disabled={reconciliationMutation.isLoading}
                                    className="w-full"
                                >
                                    {reconciliationMutation.isLoading && (
                                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                    )}
                                    Run Reconciliation
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Users className="h-5 w-5" />
                                    Session Cleanup
                                </CardTitle>
                                <CardDescription>
                                    Clean up abandoned payment sessions
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Button
                                    onClick={handleCleanupSessions}
                                    disabled={cleanupSessionsMutation.isLoading}
                                    className="w-full"
                                    variant="outline"
                                >
                                    {cleanupSessionsMutation.isLoading && (
                                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                    )}
                                    Cleanup Sessions
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="sessions" className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Active Payment Sessions</CardTitle>
                                <CardDescription>
                                    Currently active payment processing sessions
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {activeSessions.length === 0 ? (
                                    <p className="text-muted-foreground text-center py-4">
                                        No active payment sessions
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {activeSessions.map((session) => (
                                            <div
                                                key={session.sessionId}
                                                className="flex items-center justify-between p-3 border rounded-lg"
                                            >
                                                <div>
                                                    <p className="font-medium">User: {session.userId}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        Started: {new Date(session.startTime).toLocaleString()}
                                                    </p>
                                                </div>
                                                <Badge variant="default">
                                                    <Activity className="h-3 w-3 mr-1" />
                                                    Active
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Abandoned Sessions</CardTitle>
                                <CardDescription>
                                    Sessions that may need recovery processing
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {abandonedSessions.length === 0 ? (
                                    <p className="text-muted-foreground text-center py-4">
                                        No abandoned sessions
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {abandonedSessions.map((session) => (
                                            <div
                                                key={session.sessionId}
                                                className="flex items-center justify-between p-3 border rounded-lg"
                                            >
                                                <div>
                                                    <p className="font-medium">User: {session.userId}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        Last Activity: {new Date(session.lastActivity).toLocaleString()}
                                                    </p>
                                                    {session.paymentId && (
                                                        <p className="text-xs text-muted-foreground">
                                                            Payment ID: {session.paymentId}
                                                        </p>
                                                    )}
                                                </div>
                                                <Badge variant="destructive">
                                                    <AlertTriangle className="h-3 w-3 mr-1" />
                                                    Abandoned
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="consistency" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Data Consistency Monitoring</CardTitle>
                            <CardDescription>
                                Monitor and fix data consistency issues in the payment system
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>
                                    Data consistency checks help identify and fix issues like orphaned payments,
                                    subscription status mismatches, and missing webhook processing.
                                </AlertDescription>
                            </Alert>

                            <div className="flex items-center gap-4">
                                <Button
                                    onClick={handleConsistencyCheck}
                                    disabled={consistencyCheckMutation.isLoading}
                                >
                                    {consistencyCheckMutation.isLoading && (
                                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                    )}
                                    Run Full Consistency Check
                                </Button>

                                <div className="text-sm text-muted-foreground">
                                    Last check: Automated checks run every 6 hours
                                </div>
                            </div>

                            {consistencyCheckMutation.data?.result && (
                                <div className="mt-4 p-4 border rounded-lg">
                                    <h4 className="font-medium mb-2">Last Check Results</h4>
                                    <div className="grid gap-2 text-sm">
                                        <div>Issues Found: {consistencyCheckMutation.data.result.issuesFound}</div>
                                        <div>Issues Fixed: {consistencyCheckMutation.data.result.issuesFixed}</div>
                                        <div>Critical Issues: {consistencyCheckMutation.data.result.criticalIssues.length}</div>
                                        <div>Execution Time: {consistencyCheckMutation.data.result.executionTime}ms</div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="reconciliation" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Payment Reconciliation</CardTitle>
                            <CardDescription>
                                Reconcile payments and handle webhook failures
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>
                                    Payment reconciliation verifies payment status with Razorpay and fixes
                                    discrepancies caused by webhook failures or network issues.
                                </AlertDescription>
                            </Alert>

                            <div className="flex items-center gap-4">
                                <Button
                                    onClick={handleReconciliation}
                                    disabled={reconciliationMutation.isLoading}
                                >
                                    {reconciliationMutation.isLoading && (
                                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                    )}
                                    Run Payment Reconciliation
                                </Button>

                                <div className="text-sm text-muted-foreground">
                                    Last reconciliation: Automated reconciliation runs every 2 hours
                                </div>
                            </div>

                            {reconciliationMutation.data?.result && (
                                <div className="mt-4 p-4 border rounded-lg">
                                    <h4 className="font-medium mb-2">Last Reconciliation Results</h4>
                                    <div className="grid gap-2 text-sm">
                                        <div>Success: {reconciliationMutation.data.result.success ? 'Yes' : 'No'}</div>
                                        <div>Issues Found: {reconciliationMutation.data.result.issuesFound}</div>
                                        <div>Issues Fixed: {reconciliationMutation.data.result.issuesFixed}</div>
                                        <div>Critical Issues: {reconciliationMutation.data.result.criticalIssues.length}</div>
                                        <div>Summary: {reconciliationMutation.data.result.summary}</div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}