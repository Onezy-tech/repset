'use client';

interface AttendanceFallbackProps {
    error?: any;
    componentName?: string;
    onRetry?: () => void;
    onReload?: () => void;
}

export default function AttendanceFallback({
    error,
    componentName = 'Attendance System',
    onRetry,
    onReload = () => window.location.reload()
}: AttendanceFallbackProps) {
    return (
        <div className="min-h-[400px] flex items-center justify-center">
            <div className="bg-red-900/20 backdrop-blur-sm border border-red-800 rounded-xl p-8 max-w-md w-full mx-4">
                <div className="text-center">
                    <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <i className="ri-error-warning-line text-3xl text-red-400"></i>
                    </div>

                    <h3 className="text-xl font-semibold text-white mb-2">
                        {componentName} Unavailable
                    </h3>

                    <p className="text-gray-400 mb-6">
                        We're experiencing technical difficulties. Please try again or contact support if the problem persists.
                    </p>

                    {error && process.env.NODE_ENV === 'development' && (
                        <div className="mb-6 p-3 bg-gray-800/50 rounded-lg text-left">
                            <p className="text-xs text-gray-500 mb-1">Error Details (Development):</p>
                            <p className="text-xs text-red-400 font-mono break-all">
                                {error.message || error.toString()}
                            </p>
                        </div>
                    )}

                    <div className="space-y-3">
                        {onRetry && (
                            <button
                                onClick={onRetry}
                                className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                            >
                                <i className="ri-refresh-line mr-2"></i>
                                Try Again
                            </button>
                        )}

                        <button
                            onClick={onReload}
                            className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
                        >
                            <i className="ri-restart-line mr-2"></i>
                            Reload Page
                        </button>

                        <button
                            onClick={() => window.history.back()}
                            className="w-full px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors font-medium"
                        >
                            <i className="ri-arrow-left-line mr-2"></i>
                            Go Back
                        </button>
                    </div>

                    <div className="mt-6 pt-4 border-t border-gray-700">
                        <p className="text-xs text-gray-500">
                            If this problem continues, please contact your administrator or try again later.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
