'use client';

interface AttendanceHistoryErrorProps {
    error: any;
    onRetry?: () => void;
}

export default function AttendanceHistoryError({ error, onRetry }: AttendanceHistoryErrorProps) {
    return (
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center">
                    <i className="ri-history-line text-xl text-indigo-400"></i>
                </div>
                <h3 className="text-lg font-semibold text-white">Attendance History</h3>
            </div>

            <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                    <i className="ri-error-warning-line text-2xl text-red-400"></i>
                </div>

                <h4 className="text-lg font-semibold text-white mb-2">
                    Failed to Load Attendance History
                </h4>

                <p className="text-gray-400 mb-6 max-w-md">
                    {error?.message || 'An error occurred while loading your attendance history. Please try again.'}
                </p>

                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                        <i className="ri-refresh-line mr-2"></i>
                        Try Again
                    </button>
                )}
            </div>
        </div>
    );
}
