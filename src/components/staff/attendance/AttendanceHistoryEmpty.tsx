'use client';

interface AttendanceHistoryEmptyProps {
    period: string;
}

export default function AttendanceHistoryEmpty({ period }: AttendanceHistoryEmptyProps) {
    return (
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-500/10 rounded-lg flex items-center justify-center">
                        <i className="ri-history-line text-xl text-indigo-400"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-white">Attendance History</h3>
                </div>
            </div>

            <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 bg-gray-700/30 rounded-full flex items-center justify-center mb-4">
                    <i className="ri-calendar-line text-2xl text-gray-400"></i>
                </div>

                <h4 className="text-lg font-semibold text-white mb-2">
                    No Attendance Records Found
                </h4>

                <p className="text-gray-400 max-w-md">
                    No attendance data available for the selected {period}.
                    Start checking in to build your attendance history.
                </p>
            </div>
        </div>
    );
}
