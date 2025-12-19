export default function MemberRowSkeleton() {
  return (
    <div className="bg-gray-800/30 rounded-xl p-5 border border-gray-700/50 animate-pulse">
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        {/* Member Info */}
        <div className="flex items-center gap-4 flex-1">
          <div className="w-12 h-12 bg-gray-700 rounded-xl"></div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <div className="h-4 bg-gray-700 rounded w-32"></div>
              <div className="h-5 bg-gray-700 rounded-full w-16"></div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
              <div className="h-3 bg-gray-700 rounded w-48"></div>
              <div className="h-3 bg-gray-700 rounded w-32"></div>
            </div>
          </div>
        </div>

        {/* Plan & Payment */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:gap-6">
          <div className="text-center sm:text-left">
            <div className="h-4 bg-gray-700 rounded w-24 mb-1"></div>
            <div className="h-3 bg-gray-700 rounded w-20"></div>
          </div>
          <div className="text-center sm:text-left">
            <div className="h-4 bg-gray-700 rounded w-16 mb-1"></div>
            <div className="h-3 bg-gray-700 rounded w-20"></div>
          </div>
          <div className="text-center sm:text-left">
            <div className="h-4 bg-gray-700 rounded w-8 mb-1"></div>
            <div className="h-3 bg-gray-700 rounded w-16"></div>
          </div>
          <div className="text-center sm:text-left">
            <div className="h-4 bg-gray-700 rounded w-12 mb-1"></div>
            <div className="h-3 bg-gray-700 rounded w-18"></div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 lg:ml-4">
          <div className="h-7 bg-gray-700 rounded-lg w-12"></div>
          <div className="h-7 bg-gray-700 rounded-lg w-16"></div>
        </div>
      </div>
    </div>
  );
}
