'use client';

export default function AttendanceHistorySkeleton() {
    return (
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center">
                        <i className="ri-history-line text-xl text-indigo-400"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-white">Attendance History</h3>
                </div>

                <div className="flex gap-2">
                    {['week', 'month', 'quarter'].map((period) => (
                        <div
                            key={period}
                            className="px-4 py-2 bg-gray-800 rounded-lg animate-pulse"
                        >
                            <div className="h-4 w-12 bg-gray-700 rounded"></div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Desktop Table Skeleton */}
            <div className="hidden lg:block overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-gray-800">
                            <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Date</th>
                            <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Day</th>
                            <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Check In</th>
                            <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Check Out</th>
                            <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Break</th>
                            <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Total Hours</th>
                            <th className="text-left py-3 px-2 text-sm font-medium text-gray-400">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {Array.from({ length: 5 }).map((_, index) => (
                            <tr key={index} className="border-b border-gray-800/50">
                                <td className="py-4 px-2">
                                    <div className="h-4 w-16 bg-gray-700 rounded animate-pulse"></div>
                                </td>
                                <td className="py-4 px-2">
                                    <div className="h-4 w-20 bg-gray-700 rounded animate-pulse"></div>
                                </td>
                                <td className="py-4 px-2">
                                    <div className="h-4 w-12 bg-gray-700 rounded animate-pulse"></div>
                                </td>
                                <td className="py-4 px-2">
                                    <div className="h-4 w-12 bg-gray-700 rounded animate-pulse"></div>
                                </td>
                                <td className="py-4 px-2">
                                    <div className="h-4 w-8 bg-gray-700 rounded animate-pulse"></div>
                                </td>
                                <td className="py-4 px-2">
                                    <div className="h-4 w-12 bg-gray-700 rounded animate-pulse"></div>
                                </td>
                                <td className="py-4 px-2">
                                    <div className="h-6 w-16 bg-gray-700 rounded-full animate-pulse"></div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile Cards Skeleton */}
            <div className="lg:hidden space-y-4">
                {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="bg-gray-800/30 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="h-4 w-24 bg-gray-700 rounded animate-pulse"></div>
                            <div className="h-6 w-16 bg-gray-700 rounded-full animate-pulse"></div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i}>
                                    <div className="h-3 w-16 bg-gray-700 rounded animate-pulse mb-1"></div>
                                    <div className="h-4 w-12 bg-gray-700 rounded animate-pulse"></div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
