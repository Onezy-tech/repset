'use client';


export default function AttendanceOverviewSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, index) => (
                <div
                    key={index}
                    className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 animate-pulse"
                >
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-gray-700 rounded-lg"></div>
                        <div className="w-12 h-4 bg-gray-700 rounded"></div>
                    </div>

                    <div className="space-y-1">
                        <div className="flex items-baseline gap-2">
                            <div className="w-16 h-8 bg-gray-700 rounded"></div>
                            <div className="w-8 h-4 bg-gray-700 rounded"></div>
                        </div>
                        <div className="w-24 h-4 bg-gray-700 rounded"></div>
                    </div>
                </div>
            ))}
        </div>
    );
}
