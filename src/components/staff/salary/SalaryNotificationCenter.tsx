'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSalaryNotifications } from '@/hooks/useSalaryNotifications';
import { AlertCircle, AlertTriangle, Bell, CheckCircle, Info, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface SalaryNotification {
    id: string;
    type: 'success' | 'error' | 'info' | 'warning';
    title: string;
    message: string;
    timestamp: Date;
    read: boolean;
    actionLabel?: string;
    actionHandler?: () => void;
    metadata?: {
        payPeriod?: string;
        amount?: number;
        disputeId?: string;
        component?: string;
    };
}

interface SalaryNotificationCenterProps {
    notifications?: SalaryNotification[];
    onMarkAsRead?: (notificationId: string) => void;
    onMarkAllAsRead?: () => void;
    onClearAll?: () => void;
    onViewPayroll?: (payPeriod: string) => void;
    onDownloadPayslip?: (payPeriod: string) => void;
    onViewBenefits?: () => void;
    onContactHR?: (disputeId: string) => void;
    className?: string;
}

export function SalaryNotificationCenter({
    notifications = [],
    onMarkAsRead,
    onMarkAllAsRead,
    onClearAll,
    onViewPayroll,
    onDownloadPayslip,
    onViewBenefits,
    onContactHR,
    className = '',
}: SalaryNotificationCenterProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [localNotifications, setLocalNotifications] = useState<SalaryNotification[]>(notifications);

    // Initialize salary notifications hook with handlers
    const { notify } = useSalaryNotifications({
        onViewPayroll,
        onDownloadPayslip,
        onViewBenefits,
        onContactHR,
    });

    useEffect(() => {
        setLocalNotifications(notifications);
    }, [notifications]);

    const unreadCount = localNotifications.filter(n => !n.read).length;

    const getNotificationIcon = (type: SalaryNotification['type']) => {
        switch (type) {
            case 'success':
                return <CheckCircle className="h-4 w-4 text-green-500" />;
            case 'error':
                return <AlertCircle className="h-4 w-4 text-red-500" />;
            case 'warning':
                return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
            case 'info':
            default:
                return <Info className="h-4 w-4 text-blue-500" />;
        }
    };

    const getNotificationBadgeVariant = (type: SalaryNotification['type']) => {
        switch (type) {
            case 'success':
                return 'default';
            case 'error':
                return 'destructive';
            case 'warning':
                return 'secondary';
            case 'info':
            default:
                return 'outline';
        }
    };

    const handleMarkAsRead = (notificationId: string) => {
        if (onMarkAsRead) {
            onMarkAsRead(notificationId);
        } else {
            // Local state update if no external handler
            setLocalNotifications(prev =>
                prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
            );
        }
    };

    const handleMarkAllAsRead = () => {
        if (onMarkAllAsRead) {
            onMarkAllAsRead();
        } else {
            // Local state update if no external handler
            setLocalNotifications(prev =>
                prev.map(n => ({ ...n, read: true }))
            );
        }
    };

    const handleClearAll = () => {
        if (onClearAll) {
            onClearAll();
        } else {
            // Local state update if no external handler
            setLocalNotifications([]);
        }
    };

    const formatTimestamp = (timestamp: Date) => {
        const now = new Date();
        const diff = now.getTime() - timestamp.getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;
        return timestamp.toLocaleDateString();
    };

    return (
        <div className={`relative ${className}`}>
            {/* Notification Bell Button */}
            <Button
                variant="ghost"
                size="sm"
                className="relative"
                onClick={() => setIsOpen(!isOpen)}
            >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                    <Badge
                        variant="destructive"
                        className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center"
                    >
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </Badge>
                )}
            </Button>

            {/* Notification Panel */}
            {isOpen && (
                <Card className="absolute right-0 top-full mt-2 w-96 max-h-96 shadow-lg z-50">
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-medium">
                                Salary Notifications
                            </CardTitle>
                            <div className="flex items-center gap-2">
                                {unreadCount > 0 && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleMarkAllAsRead}
                                        className="text-xs"
                                    >
                                        Mark all read
                                    </Button>
                                )}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setIsOpen(false)}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                        {localNotifications.length > 0 && (
                            <div className="flex justify-between items-center">
                                <span className="text-xs text-muted-foreground">
                                    {unreadCount} unread of {localNotifications.length}
                                </span>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleClearAll}
                                    className="text-xs text-muted-foreground hover:text-foreground"
                                >
                                    Clear all
                                </Button>
                            </div>
                        )}
                    </CardHeader>

                    <CardContent className="p-0">
                        {localNotifications.length === 0 ? (
                            <div className="p-4 text-center text-sm text-muted-foreground">
                                No salary notifications
                            </div>
                        ) : (
                            <ScrollArea className="h-80">
                                <div className="space-y-1">
                                    {localNotifications
                                        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
                                        .map((notification) => (
                                            <div
                                                key={notification.id}
                                                className={`p-3 border-b border-border hover:bg-muted/50 cursor-pointer transition-colors ${!notification.read ? 'bg-muted/30' : ''
                                                    }`}
                                                onClick={() => handleMarkAsRead(notification.id)}
                                            >
                                                <div className="flex items-start gap-3">
                                                    {getNotificationIcon(notification.type)}
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <p className="text-sm font-medium truncate">
                                                                {notification.title}
                                                            </p>
                                                            {!notification.read && (
                                                                <div className="h-2 w-2 bg-blue-500 rounded-full flex-shrink-0" />
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-muted-foreground mb-2">
                                                            {notification.message}
                                                        </p>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-xs text-muted-foreground">
                                                                {formatTimestamp(notification.timestamp)}
                                                            </span>
                                                            <Badge
                                                                variant={getNotificationBadgeVariant(notification.type)}
                                                                className="text-xs"
                                                            >
                                                                {notification.type}
                                                            </Badge>
                                                        </div>
                                                        {notification.actionLabel && notification.actionHandler && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                className="mt-2 text-xs"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    notification.actionHandler?.();
                                                                }}
                                                            >
                                                                {notification.actionLabel}
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            </ScrollArea>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

// Notification types for easy creation
export const createSalaryNotification = {
    payrollCalculated: (payPeriod: string, amount?: number): Omit<SalaryNotification, 'id' | 'timestamp' | 'read'> => ({
        type: 'info',
        title: 'Payroll Calculated',
        message: `Your payroll for ${payPeriod} is ready for review${amount ? ` (₹${amount.toLocaleString()})` : ''}`,
        actionLabel: 'View Details',
        metadata: { payPeriod, amount }
    }),

    payrollApproved: (payPeriod: string, netAmount: number, paymentDate?: Date): Omit<SalaryNotification, 'id' | 'timestamp' | 'read'> => ({
        type: 'success',
        title: 'Payroll Approved',
        message: `Payroll approved for ${payPeriod}! Net pay: ₹${netAmount.toLocaleString()}${paymentDate ? `. Payment scheduled for ${paymentDate.toLocaleDateString()}` : ''}`,
        actionLabel: 'Download Payslip',
        metadata: { payPeriod, amount: netAmount }
    }),

    salaryAdjustment: (type: 'increase' | 'decrease' | 'bonus' | 'deduction', amount: number, reason?: string): Omit<SalaryNotification, 'id' | 'timestamp' | 'read'> => {
        const typeText = {
            increase: 'Salary Increase',
            decrease: 'Salary Adjustment',
            bonus: 'Bonus Added',
            deduction: 'Deduction Applied'
        };

        const sign = type === 'decrease' || type === 'deduction' ? '-' : '+';

        return {
            type: 'info',
            title: typeText[type],
            message: `${sign}₹${amount.toLocaleString()}${reason ? `. Reason: ${reason}` : ''}`,
            actionLabel: 'View Details',
            metadata: { amount }
        };
    },

    disputeResolved: (disputeId: string, resolution: 'approved' | 'rejected', amount?: number): Omit<SalaryNotification, 'id' | 'timestamp' | 'read'> => ({
        type: resolution === 'approved' ? 'success' : 'warning',
        title: `Dispute ${resolution === 'approved' ? 'Approved' : 'Rejected'}`,
        message: `Dispute ${disputeId} was ${resolution}${amount ? `. Adjustment: ₹${amount.toLocaleString()}` : ''}`,
        actionLabel: resolution === 'rejected' ? 'Contact HR' : undefined,
        metadata: { disputeId, amount }
    }),

    syncError: (error?: string): Omit<SalaryNotification, 'id' | 'timestamp' | 'read'> => ({
        type: 'error',
        title: 'Sync Failed',
        message: `Failed to sync salary data. ${error || 'Please refresh the page.'}`,
        actionLabel: 'Retry'
    }),

    payslipGenerated: (payPeriod: string): Omit<SalaryNotification, 'id' | 'timestamp' | 'read'> => ({
        type: 'success',
        title: 'Payslip Ready',
        message: `Payslip for ${payPeriod} has been generated and downloaded`,
        metadata: { payPeriod }
    })
};
