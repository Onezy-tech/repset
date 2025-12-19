/**
 * Demo component to showcase real-time salary synchronization
 * This component demonstrates how the real-time system works
 */

'use client';

import { useStaffRealtimeSalary } from '@/hooks/useRealtimeSalary';
import { api } from '@/trpc';
import { useUser } from '@clerk/nextjs';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

export default function RealtimeSalaryDemo() {
    const params = useParams();
    const { user } = useUser();
    const gymId = params?.gymId as string;
    const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

    // Real-time salary connection
    const realtimeSalary = useStaffRealtimeSalary(gymId);

    // Manual sync mutation
    const triggerSyncMutation = api.gym.staffSalary.triggerSync.useMutation({
        onSuccess: () => {
            toast.success('Sync triggered successfully');
            setLastUpdate(new Date());
        },
        onError: (error) => {
            toast.error('Sync failed', {
                description: error.message
            });
        }
    });

    const handleManualSync = () => {
        if (!gymId) return;

        triggerSyncMutation.mutate({
            gymId,
            lastSyncTimestamp: realtimeSalary.lastSyncTimestamp || undefined
        });
    };

    const getConnectionStatusColor = () => {
        if (realtimeSalary.isConnected) return 'text-green-400';
        if (realtimeSalary.connectionError) return 'text-red-400';
        return 'text-yellow-400';
    };

    const getConnectionStatusText = () => {
        if (realtimeSalary.isConnected) return 'Connected';
        if (realtimeSalary.connectionError) return 'Connection Error';
        return 'Connecting...';
    };

    return (
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4">
                Real-time Salary Synchronization
            </h3>

            <div className="space-y-4">
                {/* Connection Status */}
                <div className="flex items-center justify-between">
                    <span className="text-gray-300">Connection Status:</span>
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${realtimeSalary.isConnected ? 'bg-green-400' :
                                realtimeSalary.connectionError ? 'bg-red-400' : 'bg-yellow-400'
                            }`} />
                        <span className={getConnectionStatusColor()}>
                            {getConnectionStatusText()}
                        </span>
                    </div>
                </div>

                {/* Polling Status */}
                <div className="flex items-center justify-between">
                    <span className="text-gray-300">Polling Status:</span>
                    <span className={realtimeSalary.isPolling ? 'text-blue-400' : 'text-gray-400'}>
                        {realtimeSalary.isPolling ? 'Active' : 'Inactive'}
                    </span>
                </div>

                {/* Last Sync */}
                <div className="flex items-center justify-between">
                    <span className="text-gray-300">Last Sync:</span>
                    <span className="text-gray-400 text-sm">
                        {realtimeSalary.lastSyncTimestamp
                            ? realtimeSalary.lastSyncTimestamp.toLocaleTimeString()
                            : 'Never'
                        }
                    </span>
                </div>

                {/* Connection Error */}
                {realtimeSalary.connectionError && (
                    <div className="bg-red-900/20 border border-red-700 rounded-lg p-3">
                        <p className="text-red-400 text-sm">
                            {realtimeSalary.connectionError}
                        </p>
                    </div>
                )}

                {/* Manual Actions */}
                <div className="flex gap-3 pt-4 border-t border-gray-700">
                    <button
                        onClick={handleManualSync}
                        disabled={triggerSyncMutation.isLoading}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 
                                 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                        {triggerSyncMutation.isLoading ? 'Syncing...' : 'Manual Sync'}
                    </button>

                    <button
                        onClick={realtimeSalary.reconnect}
                        disabled={realtimeSalary.isConnected}
                        className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 
                                 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                        Reconnect
                    </button>

                    <button
                        onClick={realtimeSalary.disconnect}
                        disabled={!realtimeSalary.isConnected}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-800 
                                 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                        Disconnect
                    </button>
                </div>

                {/* Real-time Features Info */}
                <div className="bg-gray-900/50 rounded-lg p-4 mt-4">
                    <h4 className="text-sm font-medium text-white mb-2">Real-time Features:</h4>
                    <ul className="text-sm text-gray-400 space-y-1">
                        <li>• Automatic salary overview updates</li>
                        <li>• Live payroll status changes</li>
                        <li>• Benefits and deduction updates</li>
                        <li>• WebSocket with polling fallback</li>
                        <li>• Automatic reconnection on failure</li>
                        <li>• Cache invalidation on updates</li>
                    </ul>
                </div>
            </div>
        </div>
    );
}
