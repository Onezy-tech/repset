
export function SubscriptionSkeleton() {
  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-800 overflow-hidden animate-pulse">
      {/* Header section */}
      <div className="bg-gradient-to-r from-gray-700/20 to-gray-800/20 border-b border-gray-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gray-700 rounded"></div>
            <div>
              <div className="h-6 bg-gray-700 rounded w-32 mb-2"></div>
              <div className="h-4 bg-gray-700 rounded w-24"></div>
            </div>
          </div>
          <div className="h-6 bg-gray-700 rounded w-16"></div>
        </div>

        <div className="flex items-baseline space-x-2">
          <div className="h-8 bg-gray-700 rounded w-20"></div>
          <div className="h-4 bg-gray-700 rounded w-16"></div>
        </div>
      </div>

      {/* Content section */}
      <div className="p-6">
        {/* Key Dates */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {[1, 2, 3].map((item) => (
            <div key={item} className="text-center p-3 bg-gray-800/50 rounded-lg">
              <div className="h-3 bg-gray-700 rounded w-16 mx-auto mb-2"></div>
              <div className="h-4 bg-gray-700 rounded w-20 mx-auto mb-1"></div>
              <div className="h-3 bg-gray-700 rounded w-14 mx-auto"></div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div className="mb-6">
          <div className="flex justify-between mb-2">
            <div className="h-4 bg-gray-700 rounded w-32"></div>
            <div className="h-4 bg-gray-700 rounded w-12"></div>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div className="bg-gray-700 h-2 rounded-full w-1/3"></div>
          </div>
        </div>

        {/* Plan Features */}
        <div className="mb-6">
          <div className="h-5 bg-gray-700 rounded w-24 mb-3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-gray-700 rounded"></div>
                <div className="h-4 bg-gray-700 rounded flex-1"></div>
              </div>
            ))}
          </div>
        </div>

        {/* Amenities section */}
        <div className="mb-6">
          <div className="h-5 bg-gray-700 rounded w-28 mb-3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-gray-700 rounded"></div>
                <div className="h-4 bg-gray-700 rounded flex-1"></div>
              </div>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3">
          <div className="h-10 bg-gray-700 rounded w-24"></div>
          <div className="h-10 bg-gray-700 rounded w-28"></div>
          <div className="h-10 bg-gray-700 rounded w-32"></div>
          <div className="h-10 bg-gray-700 rounded w-36"></div>
        </div>
      </div>
    </div>
  );
}
