"use client"

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ConflictResolution } from '@/types/dragDrop';
import { formatDistanceToNow } from 'date-fns';
import {
    AlertTriangle,
    Bell,
    BellOff,
    CheckCircle,
    Circle,
    Clock,
    MoreVertical,
    RefreshCw,
    Users,
    Wifi,
    WifiOff,
    X,
    Zap
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    RealTimeUpdateEvent,
    useRealTimeUpdates
} from '../hooks/useRealTimeUpdates';

export interface RealTimeUpdatesProps {
    className?: string;
    showConnectionStatus?: boolean;
    maxUpdatesToShow?: number;
    autoConnect?: boolean;
}

export function RealTimeUpdates({
    className,
    showConnectionStatus = true,
    maxUpdatesToShow = 10,
    autoConnect = true
}: RealTimeUpdatesProps) {
    const {
        isConnected,
        lastUpdate,
        recentUpdates,
        conflictResolution,
        connectionStatus,
        subscribeToUpdates,
        unsubscribeFromUpdates,
        resolveConflict,
        clearConflict,
        markUpdateAsRead,
        clearAllUpdates
    } = useRealTimeUpdates();

    const [isExpanded, setIsExpanded] = useState(false);
    const [showConflictDialog, setShowConflictDialog] = useState(false);
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);

    // Auto-connect on mount if enabled
    useEffect(() => {
        if (autoConnect) {
            subscribeToUpdates();
        }

        return () => {
            unsubscribeFromUpdates();
        };
    }, [autoConnect, subscribeToUpdates, unsubscribeFromUpdates]);

    // Show conflict dialog when conflict occurs
    useEffect(() => {
        if (conflictResolution && notificationsEnabled) {
            setShowConflictDialog(true);
        }
    }, [conflictResolution, notificationsEnabled]);

    // Get connection status icon and color
    const getConnectionStatusIcon = () => {
        switch (connectionStatus) {
            case 'connected':
                return <Wifi className="h-4 w-4 text-green-500" />;
            case 'connecting':
                return <RefreshCw className="h-4 w-4 text-yellow-500 animate-spin" />;
            case 'error':
                return <WifiOff className="h-4 w-4 text-red-500" />;
            default:
                return <WifiOff className="h-4 w-4 text-gray-400" />;
        }
    };

    // Get update type icon
    const getUpdateIcon = (type: RealTimeUpdateEvent['type']) => {
        switch (type) {
            case 'feature_assigned':
                return <CheckCircle className="h-4 w-4 text-green-500" />;
            case 'feature_removed':
                return <X className="h-4 w-4 text-red-500" />;
            case 'feature_moved':
                return <RefreshCw className="h-4 w-4 text-blue-500" />;
            case 'feature_updated':
                return <Zap className="h-4 w-4 text-purple-500" />;
            case 'bulk_operation':
                return <Users className="h-4 w-4 text-orange-500" />;
            default:
                return <Circle className="h-4 w-4 text-gray-400" />;
        }
    };

    // Format update message
    const formatUpdateMessage = (update: RealTimeUpdateEvent) => {
        const { type, data, userName } = update;

        switch (type) {
            case 'feature_assigned':
                return `${userName} assigned feature to plan`;
            case 'feature_removed':
                return `${userName} removed feature from plan`;
            case 'feature_moved':
                return `${userName} moved feature between plans`;
            case 'feature_updated':
                return `${userName} updated feature properties`;
            case 'bulk_operation':
                return `${userName} performed bulk operation on ${data.featureIds?.length || 0} features`;
            default:
                return `${userName} made changes`;
        }
    };

    // Handle conflict resolution
    const handleConflictResolution = (resolution: 'accept' | 'reject' | 'merge') => {
        if (!conflictResolution) return;

        const updatedResolution: ConflictResolution = {
            ...conflictResolution,
            resolution,
            data: {
                ...conflictResolution.data,
                resolvedAt: new Date(),
                resolvedBy: 'current_user'
            }
        };

        resolveConflict(updatedResolution);
        setShowConflictDialog(false);
    };

    // Toggle connection
    const toggleConnection = () => {
        if (isConnected) {
            unsubscribeFromUpdates();
        } else {
            subscribeToUpdates();
        }
    };

    // Toggle notifications
    const toggleNotifications = () => {
        setNotificationsEnabled(!notificationsEnabled);
    };

    const unreadUpdates = recentUpdates.filter(update => !(update as any).read);
    const displayUpdates = recentUpdates.slice(0, maxUpdatesToShow);

    return (
        <>
            <Card className={cn("w-full", className)}>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Bell className="h-4 w-4" />
                            Real-time Updates
                            {unreadUpdates.length > 0 && (
                                <Badge variant="destructive" className="text-xs">
                                    {unreadUpdates.length}
                                </Badge>
                            )}
                        </CardTitle>

                        <div className="flex items-center gap-2">
                            {showConnectionStatus && (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <div className="flex items-center gap-1">
                                                {getConnectionStatusIcon()}
                                                <span className="text-xs text-muted-foreground">
                                                    {connectionStatus}
                                                </span>
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Connection status: {connectionStatus}</p>
                                            {lastUpdate && (
                                                <p>Last update: {formatDistanceToNow(lastUpdate)} ago</p>
                                            )}
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )}

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                        <MoreVertical className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={toggleConnection}>
                                        {isConnected ? (
                                            <>
                                                <WifiOff className="mr-2 h-4 w-4" />
                                                Disconnect
                                            </>
                                        ) : (
                                            <>
                                                <Wifi className="mr-2 h-4 w-4" />
                                                Connect
                                            </>
                                        )}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={toggleNotifications}>
                                        {notificationsEnabled ? (
                                            <>
                                                <BellOff className="mr-2 h-4 w-4" />
                                                Disable Notifications
                                            </>
                                        ) : (
                                            <>
                                                <Bell className="mr-2 h-4 w-4" />
                                                Enable Notifications
                                            </>
                                        )}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={clearAllUpdates}
                                        disabled={recentUpdates.length === 0}
                                    >
                                        <X className="mr-2 h-4 w-4" />
                                        Clear All Updates
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setIsExpanded(!isExpanded)}>
                                        {isExpanded ? 'Collapse' : 'Expand'}
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="pt-0">
                    {displayUpdates.length === 0 ? (
                        <div className="text-center py-4 text-muted-foreground">
                            <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No recent updates</p>
                        </div>
                    ) : (
                        <ScrollArea className={cn("w-full", isExpanded ? "h-96" : "h-48")}>
                            <div className="space-y-2">
                                {displayUpdates.map((update, index) => (
                                    <div key={update.id}>
                                        <div
                                            className={cn(
                                                "flex items-start gap-3 p-2 rounded-lg transition-colors",
                                                (update as any).read
                                                    ? "bg-muted/30"
                                                    : "bg-muted/60 hover:bg-muted/80",
                                                "cursor-pointer"
                                            )}
                                            onClick={() => markUpdateAsRead(update.id)}
                                        >
                                            <div className="flex-shrink-0 mt-0.5">
                                                {getUpdateIcon(update.type)}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium">
                                                    {formatUpdateMessage(update)}
                                                </p>

                                                {update.data.operation && (
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        Operation: {update.data.operation}
                                                    </p>
                                                )}

                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-xs text-muted-foreground">
                                                        {formatDistanceToNow(update.timestamp)} ago
                                                    </span>

                                                    {!(update as any).read && (
                                                        <Badge variant="secondary" className="text-xs">
                                                            New
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {index < displayUpdates.length - 1 && (
                                            <Separator className="my-2" />
                                        )}
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    )}

                    {recentUpdates.length > maxUpdatesToShow && (
                        <div className="text-center mt-3">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setIsExpanded(!isExpanded)}
                            >
                                {isExpanded
                                    ? 'Show Less'
                                    : `Show ${recentUpdates.length - maxUpdatesToShow} More`
                                }
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Conflict Resolution Dialog */}
            <Dialog open={showConflictDialog} onOpenChange={setShowConflictDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-yellow-500" />
                            Conflict Detected
                        </DialogTitle>
                        <DialogDescription>
                            Another administrator has made conflicting changes. Please choose how to resolve this conflict.
                        </DialogDescription>
                    </DialogHeader>

                    {conflictResolution && (
                        <div className="space-y-4">
                            <div className="p-4 bg-muted rounded-lg">
                                <h4 className="font-medium mb-2">Conflict Details</h4>
                                <p className="text-sm text-muted-foreground">
                                    Type: {conflictResolution.type}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    Conflict ID: {conflictResolution.conflictId}
                                </p>
                                {conflictResolution.data?.conflict && (
                                    <div className="mt-2">
                                        <p className="text-sm">
                                            <strong>Your operation:</strong> {conflictResolution.data.conflict.currentOperation}
                                        </p>
                                        <p className="text-sm">
                                            <strong>Conflicting operation:</strong> {conflictResolution.data.conflict.conflictingOperation}
                                        </p>
                                        <p className="text-sm">
                                            <strong>By:</strong> {conflictResolution.data.conflict.conflictingUserName}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => handleConflictResolution('reject')}
                        >
                            Cancel My Changes
                        </Button>
                        <Button
                            variant="secondary"
                            onClick={() => handleConflictResolution('merge')}
                        >
                            Try to Merge
                        </Button>
                        <Button
                            onClick={() => handleConflictResolution('accept')}
                        >
                            Override Their Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

export default RealTimeUpdates;