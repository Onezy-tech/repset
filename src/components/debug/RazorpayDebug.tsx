"use client";

import { logRazorpayConfigStatus, validateClientRazorpayConfig } from '@/lib/utils/razorpayValidation';
import { useEffect, useState } from 'react';

interface DebugInfo {
    envVar: string | undefined;
    windowRazorpay: boolean;
    configValidation: any;
    timestamp: string;
}

export default function RazorpayDebug() {
    const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
    const [showDebug, setShowDebug] = useState(false);

    useEffect(() => {
        if (showDebug) {
            // Log configuration status
            logRazorpayConfigStatus(false);

            // Gather debug information
            const info: DebugInfo = {
                envVar: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                windowRazorpay: typeof window !== 'undefined' && !!window.Razorpay,
                configValidation: validateClientRazorpayConfig(),
                timestamp: new Date().toISOString(),
            };

            setDebugInfo(info);
            console.log('Razorpay Debug Info:', info);
        }
    }, [showDebug]);

    // Only show in development
    if (process.env.NODE_ENV !== 'development') {
        return null;
    }

    return (
        <div className="fixed bottom-4 left-4 z-50">
            <button
                onClick={() => setShowDebug(!showDebug)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-medium"
            >
                🔧 Razorpay Debug
            </button>

            {showDebug && debugInfo && (
                <div className="mt-2 bg-gray-900 border border-gray-700 rounded-lg p-4 max-w-md text-sm text-white">
                    <h3 className="font-bold mb-2">Razorpay Debug Info</h3>

                    <div className="space-y-2">
                        <div>
                            <span className="text-gray-400">Environment Variable:</span>
                            <div className="font-mono text-xs bg-gray-800 p-1 rounded">
                                {debugInfo.envVar ? `${debugInfo.envVar.substring(0, 8)}...` : 'NOT_SET'}
                            </div>
                        </div>

                        <div>
                            <span className="text-gray-400">Window.Razorpay:</span>
                            <span className={`ml-2 ${debugInfo.windowRazorpay ? 'text-green-400' : 'text-red-400'}`}>
                                {debugInfo.windowRazorpay ? '✅ Available' : '❌ Not Available'}
                            </span>
                        </div>

                        <div>
                            <span className="text-gray-400">Config Valid:</span>
                            <span className={`ml-2 ${debugInfo.configValidation.isValid ? 'text-green-400' : 'text-red-400'}`}>
                                {debugInfo.configValidation.isValid ? '✅ Valid' : '❌ Invalid'}
                            </span>
                        </div>

                        {debugInfo.configValidation.errors.length > 0 && (
                            <div>
                                <span className="text-red-400">Errors:</span>
                                <ul className="text-xs mt-1 space-y-1">
                                    {debugInfo.configValidation.errors.map((error: string, index: number) => (
                                        <li key={index} className="text-red-300">• {error}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {debugInfo.configValidation.warnings.length > 0 && (
                            <div>
                                <span className="text-yellow-400">Warnings:</span>
                                <ul className="text-xs mt-1 space-y-1">
                                    {debugInfo.configValidation.warnings.map((warning: string, index: number) => (
                                        <li key={index} className="text-yellow-300">• {warning}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="text-xs text-gray-500 mt-2">
                            {debugInfo.timestamp}
                        </div>
                    </div>

                    <button
                        onClick={() => setShowDebug(false)}
                        className="mt-3 bg-gray-700 hover:bg-gray-600 text-white px-2 py-1 rounded text-xs"
                    >
                        Close
                    </button>
                </div>
            )}
        </div>
    );
}