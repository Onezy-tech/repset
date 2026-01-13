/**
 * WhatsApp Analytics Dashboard Component
 * 
 * Displays analytics and metrics for WhatsApp messages
 * Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6
 */

'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { BarChart3, CheckCircle, Clock, MessageSquare, TrendingUp, XCircle } from 'lucide-react';
import { useState } from 'react';

type DateRange = 'day' | 'week' | 'month';

interface WhatsAppAnalyticsDashboardProps {
    gymId: string;
}

interface MessageStats {
    total: number;
    sent: number;
    delivered: number;
    read: number;
    failed: number;
    pending: number;
}

interface TemplateUsage {
    templateId: string;
    templateName: string;
    count: number;
}

interface RateLimitInfo {
    used: number;
    limit: number;
    percentage: number;
}

export function WhatsAppAnalyticsDashboard({ gymId }: WhatsAppAnalyticsDashboardProps) {
    const [dateRange, setDateRange] = useState<DateRange>('day');
    const [selectedTemplate, setSelectedTemplate] = useState<string>('all');

    // Mock data - In production, these would be real tRPC queries
    const messageStats: MessageStats = {
        total: 1250,
        sent: 1180,
        delivered: 1150,
        read: 980,
        failed: 70,
        pending: 0,
    };

    const templateUsage: TemplateUsage[] = [
        { templateId: '1', templateName: 'payment_received', count: 450 },
        { templateId: '2', templateName: 'membership_expiry', count: 320 },
        { templateId: '3', templateName: 'subscription_renewal', count: 280 },
        { templateId: '4', templateName: 'member_invitation', count: 150 },
        { templateId: '5', templateName: 'staff_invitation', count: 50 },
    ];

    const rateLimitInfo: RateLimitInfo = {
        used: 45,
        limit: 80,
        percentage: 56.25,
    };

    const successRate = messageStats.total > 0
        ? ((messageStats.sent / messageStats.total) * 100).toFixed(1)
        : '0';

    const deliveryRate = messageStats.sent > 0
        ? ((messageStats.delivered / messageStats.sent) * 100).toFixed(1)
        : '0';

    const readRate = messageStats.delivered > 0
        ? ((messageStats.read / messageStats.delivered) * 100).toFixed(1)
        : '0';

    const getRateLimitColor = (percentage: number) => {
        if (percentage >= 90) return 'text-red-600';
        if (percentage >= 70) return 'text-yellow-600';
        return 'text-green-600';
    };

    return (
        <div className="space-y-6">
            {/* Filters */}
            <div className="flex items-center gap-4">
                <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRange)}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="day">Last 24 Hours</SelectItem>
                        <SelectItem value="week">Last 7 Days</SelectItem>
                        <SelectItem value="month">Last 30 Days</SelectItem>
                    </SelectContent>
                </Select>

                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                    <SelectTrigger className="w-[200px]">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Templates</SelectItem>
                        {templateUsage.map((t) => (
                            <SelectItem key={t.templateId} value={t.templateId}>
                                {t.templateName}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Messages</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{messageStats.total}</div>
                        <p className="text-xs text-muted-foreground">
                            {messageStats.pending} pending
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                        <CheckCircle className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{successRate}%</div>
                        <p className="text-xs text-muted-foreground">
                            {messageStats.sent} sent successfully
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Delivery Rate</CardTitle>
                        <TrendingUp className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{deliveryRate}%</div>
                        <p className="text-xs text-muted-foreground">
                            {messageStats.delivered} delivered
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Read Rate</CardTitle>
                        <BarChart3 className="h-4 w-4 text-purple-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{readRate}%</div>
                        <p className="text-xs text-muted-foreground">
                            {messageStats.read} read by recipients
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Rate Limit Usage */}
            <Card>
                <CardHeader>
                    <CardTitle>Rate Limit Usage</CardTitle>
                    <CardDescription>
                        Current message sending rate (per second)
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Messages per second</span>
                            <span className={`text-lg font-bold ${getRateLimitColor(rateLimitInfo.percentage)}`}>
                                {rateLimitInfo.used} / {rateLimitInfo.limit}
                            </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div
                                className={`h-2.5 rounded-full ${rateLimitInfo.percentage >= 90
                                    ? 'bg-red-600'
                                    : rateLimitInfo.percentage >= 70
                                        ? 'bg-yellow-600'
                                        : 'bg-green-600'
                                    }`}
                                style={{ width: `${rateLimitInfo.percentage}%` }}
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {rateLimitInfo.percentage.toFixed(1)}% of limit used
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Message Status Breakdown */}
            <Card>
                <CardHeader>
                    <CardTitle>Message Status Breakdown</CardTitle>
                    <CardDescription>
                        Distribution of message statuses
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                                <CheckCircle className="h-5 w-5 text-green-600" />
                                <span className="font-medium">Sent</span>
                            </div>
                            <Badge variant="default">{messageStats.sent}</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                                <TrendingUp className="h-5 w-5 text-blue-600" />
                                <span className="font-medium">Delivered</span>
                            </div>
                            <Badge variant="default">{messageStats.delivered}</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                                <BarChart3 className="h-5 w-5 text-purple-600" />
                                <span className="font-medium">Read</span>
                            </div>
                            <Badge variant="default">{messageStats.read}</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                                <XCircle className="h-5 w-5 text-red-600" />
                                <span className="font-medium">Failed</span>
                            </div>
                            <Badge variant="destructive">{messageStats.failed}</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center gap-3">
                                <Clock className="h-5 w-5 text-yellow-600" />
                                <span className="font-medium">Pending</span>
                            </div>
                            <Badge variant="secondary">{messageStats.pending}</Badge>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Template Usage */}
            <Card>
                <CardHeader>
                    <CardTitle>Most Used Templates</CardTitle>
                    <CardDescription>
                        Templates ranked by usage frequency
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Rank</TableHead>
                                <TableHead>Template Name</TableHead>
                                <TableHead className="text-right">Messages Sent</TableHead>
                                <TableHead className="text-right">Percentage</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {templateUsage.map((template, index) => {
                                const percentage = ((template.count / messageStats.total) * 100).toFixed(1);
                                return (
                                    <TableRow key={template.templateId}>
                                        <TableCell className="font-medium">#{index + 1}</TableCell>
                                        <TableCell>{template.templateName}</TableCell>
                                        <TableCell className="text-right">{template.count}</TableCell>
                                        <TableCell className="text-right">{percentage}%</TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
