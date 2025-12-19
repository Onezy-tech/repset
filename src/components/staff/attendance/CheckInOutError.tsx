'use client';

interface CheckInOutErrorProps {
    error: any;
    onRetry?: () => void;
}

export default function CheckInOutError({ error, onRetry }: CheckInOutErrorProps) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="col-span-full bg-red-900/20 backdrop-blur-sm border border-red-800 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
                        <i className="ri-error-warning-line text-xl text-red-400"></i>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white">Check-In/Out System Error</h3>
                        <p className="text-sm text-red-400">
                            {error?.message || 'Unable to load attendance tracking system'}
                        </p>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                    {onRetry && (
                        <button
                            onClick={onRetry}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                        >
                            <i className="ri-refresh-line mr-2"></i>
                            Try Again
                        </button>
                    )}

                    <button
                        onClick={() => window.location.reload()}
                        className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
                    >
                        <i className="ri-restart-line mr-2"></i>
                        Reload Page
                    </button>
                </div>

                <div className="mt-4 p-3 bg-gray-800/30 rounded-lg">
                    <p className="text-xs text-gray-400">
                        If this problem persists, please contact your administrator or try refreshing the page.
                    </p>
                </div>
            </div>
        </div>
    );
}
