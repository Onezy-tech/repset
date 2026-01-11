"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { WhatsAppQueueManager, type QueueState } from "@/lib/whatsapp-queue";
import { api } from "@/trpc";
import { AlertTriangle, CheckCircle, Loader2, MessageCircle, WifiOff, X, XCircle } from "lucide-react";
import { useEffect, useState } from "react";

export default function QueueStatusWidget() {
    const [queue, setQueue] = useState<QueueState | null>(null);
    const [isExpanded, setIsExpanded] = useState(true);
    const [isOnline, setIsOnline] = useState(true);
    const [showAbortDialog, setShowAbortDialog] = useState(false);
    const [hasResumed, setHasResumed] = useState(false);

    // Get the sendQueuedMessage mutation
    const sendQueuedMessageMutation = api.admin.whatsapp.sendQueuedMessage.useMutation();

    useEffect(() => {
        const queueManager = WhatsAppQueueManager.getInstance();

        // Subscribe to queue updates
        const unsubscribe = queueManager.subscribe((updatedQueue) => {
            console.log('Queue updated:', updatedQueue); // Debug log
            setQueue(updatedQueue);
        });

        // Get initial queue state
        const initialQueue = queueManager.getQueue();
        if (initialQueue) {
            setQueue(initialQueue);

            // Auto-resume queue if it's processing but stuck
            if (
                initialQueue.isProcessing &&
                !hasResumed &&
                !initialQueue.isAborted
            ) {
                const hasPending = initialQueue.messages.some(
                    m => m.status === 'pending' || m.status === 'sending'
                );

                if (hasPending) {
                    console.log('Auto-resuming queue after page load...');
                    setHasResumed(true);

                    // Resume processing with the send function
                    setTimeout(() => {
                        queueManager.startProcessing(async (gymId: string, memberId: string, message: string) => {
                            try {
                                const result = await sendQueuedMessageMutation.mutateAsync({
                                    gymId,
                                    memberId,
                                    message,
                                });
                                return result;
                            } catch (error: any) {
                                return {
                                    success: false,
                                    data: { error: error.message || "Failed to send message" }
                                };
                            }
                        });
                    }, 1000); // Small delay to ensure component is mounted
                }
            }
        }

        // Monitor online status
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        setIsOnline(navigator.onLine);

        return () => {
            unsubscribe();
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [hasResumed, sendQueuedMessageMutation]);

    const handleAbortClick = () => {
        setShowAbortDialog(true);
    };

    const handleAbortConfirm = () => {
        const queueManager = WhatsAppQueueManager.getInstance();
        queueManager.abort();
        setShowAbortDialog(false);
    };

    const handleAbortCancel = () => {
        setShowAbortDialog(false);
    };

    const handleDismiss = () => {
        const queueManager = WhatsAppQueueManager.getInstance();
        queueManager.clearQueue();
        setQueue(null);
    };

    // Don't show if no queue or queue is aborted and complete
    if (!queue || (queue.isAborted && !queue.isProcessing)) {
        return null;
    }

    const totalMessages = queue.messages.length;
    const sentMessages = queue.messages.filter(m => m.status === 'sent').length;
    const failedMessages = queue.messages.filter(m => m.status === 'failed').length;
    const pendingMessages = queue.messages.filter(m => m.status === 'pending' || m.status === 'sending').length;
    const progressPercentage = totalMessages > 0 ? (sentMessages / totalMessages) * 100 : 0;
    const currentMessage = queue.messages[queue.currentIndex];

    const isComplete = queue.currentIndex >= totalMessages || pendingMessages === 0;

    return (
        <>
            <div className="fixed bottom-4 right-4 z-50 w-96 bg-gray-900 border border-gray-700 rounded-lg shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between p-3 border-b border-gray-700">
                    <div className="flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-blue-400" />
                        <span className="text-sm font-medium text-white">
                            {isComplete ? 'Messages Sent' : 'Sending Messages'}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="text-gray-400 hover:text-white transition-colors"
                        >
                            {isExpanded ? (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                </svg>
                            )}
                        </button>
                        {isComplete && (
                            <button
                                onClick={handleDismiss}
                                className="text-gray-400 hover:text-white transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Content */}
                {isExpanded && (
                    <div className="p-4 space-y-3">
                        {/* Offline Warning */}
                        {!isOnline && (
                            <div className="flex items-start gap-2 p-2 rounded bg-yellow-500/10 border border-yellow-500/20">
                                <WifiOff className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                                <div>
                                    <p className="text-yellow-400 text-xs font-medium">Offline</p>
                                    <p className="text-yellow-300/80 text-xs">Messages will resume when connection is restored</p>
                                </div>
                            </div>
                        )}

                        {/* Progress */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-gray-400">
                                    {sentMessages} of {totalMessages} sent
                                </span>
                                <span className="text-gray-400">
                                    {Math.round(progressPercentage)}%
                                </span>
                            </div>
                            <Progress value={progressPercentage} className="h-2" />
                        </div>

                        {/* Current Status */}
                        {!isComplete && currentMessage && (
                            <div className="flex items-center gap-2 text-xs text-gray-300">
                                <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                                <span>Sending to: {currentMessage.memberName}</span>
                            </div>
                        )}

                        {/* Stats */}
                        <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="flex items-center gap-1 text-green-400">
                                <CheckCircle className="w-3 h-3" />
                                <span>{sentMessages} Sent</span>
                            </div>
                            <div className="flex items-center gap-1 text-red-400">
                                <XCircle className="w-3 h-3" />
                                <span>{failedMessages} Failed</span>
                            </div>
                            <div className="flex items-center gap-1 text-gray-400">
                                <Loader2 className="w-3 h-3" />
                                <span>{pendingMessages} Pending</span>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 pt-2">
                            {!isComplete && queue.isProcessing && (
                                <Button
                                    onClick={handleAbortClick}
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10"
                                >
                                    <X className="w-3 h-3 mr-1" />
                                    Abort
                                </Button>
                            )}
                            {isComplete && (
                                <Button
                                    onClick={handleDismiss}
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                                >
                                    Dismiss
                                </Button>
                            )}
                        </div>

                        {/* Info */}
                        <p className="text-xs text-gray-500 text-center">
                            {isComplete
                                ? 'All messages have been processed'
                                : 'You can close this and messages will continue in background'
                            }
                        </p>
                    </div>
                )}
            </div>

            {/* Abort Confirmation Dialog */}
            <Dialog open={showAbortDialog} onOpenChange={setShowAbortDialog}>
                <DialogContent className="sm:max-w-md bg-gray-900 border-gray-700">
                    <DialogHeader>
                        <DialogTitle className="text-white flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-yellow-400" />
                            Cancel Sending Messages?
                        </DialogTitle>
                        <DialogDescription className="text-gray-400">
                            Are you sure you want to cancel sending messages? Messages already sent cannot be unsent.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex gap-2 sm:gap-2">
                        <Button
                            variant="outline"
                            onClick={handleAbortCancel}
                            className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800"
                        >
                            Continue Sending
                        </Button>
                        <Button
                            onClick={handleAbortConfirm}
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                        >
                            Yes, Cancel
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
