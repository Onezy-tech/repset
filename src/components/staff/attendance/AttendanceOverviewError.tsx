'use client';


interface AttendanceOverviewErrorProps {
    error: any;
    onRetry?: () => void;
}

export default function AttendanceOverviewError({ error, onRetry }: AttendanceOverviewErrorProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="col-span-full bg-red-900/20 backdrop-blur-sm border border-red-800 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
                        <i className="ri-error-warning-line text-xl text-red-400"></i>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white">Failed to Load Statistics</h3>
                        <p className="text-sm text-red-400">
                            {error?.message || 'Unable to fetch attendance statistics'}
                        </p>
                    </div>
                </div>

                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                    >
                        <i className="ri-refresh-line mr-2"></i>
                        Try Again
                    </button>
                )}
            </div>
        </div>
    );
}
