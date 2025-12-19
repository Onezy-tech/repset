'use client';

export default function CheckInOutSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Check In/Out Card Skeleton */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 animate-pulse">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
                        <i className="ri-time-line text-xl text-blue-400"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-white">Time Tracking</h3>
                </div>

                <div className="space-y-4">
                    {/* Current Status Skeleton */}
                    <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                        <div>
                            <div className="h-3 w-20 bg-gray-700 rounded mb-2"></div>
                            <div className="h-5 w-24 bg-gray-700 rounded"></div>
                        </div>
                        <div className="w-3 h-3 bg-gray-700 rounded-full"></div>
                    </div>

                    {/* Check In Time Skeleton */}
                    <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                        <div>
                            <div className="h-3 w-20 bg-gray-700 rounded mb-2"></div>
                            <div className="h-5 w-16 bg-gray-700 rounded"></div>
                        </div>
                        <div className="w-6 h-6 bg-gray-700 rounded"></div>
                    </div>

                    {/* Action Buttons Skeleton */}
                    <div className="space-y-3 pt-4">
                        <div className="w-full h-12 bg-gray-700 rounded-lg"></div>
                    </div>
                </div>
            </div>

            {/* Quick Stats Skeleton */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6 animate-pulse">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center">
                        <i className="ri-bar-chart-box-line text-xl text-purple-400"></i>
                    </div>
                    <h3 className="text-lg font-semibold text-white">Today's Summary</h3>
                </div>

                <div className="space-y-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                            <div>
                                <div className="h-3 w-16 bg-gray-700 rounded mb-2"></div>
                                <div className="h-5 w-12 bg-gray-700 rounded"></div>
                            </div>
                            <div className="w-6 h-6 bg-gray-700 rounded"></div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
