export default function PlanCardSkeleton() {
  return (
    <div className="relative bg-gray-800/30 rounded-2xl p-6 border border-gray-700/50 animate-pulse">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="h-5 bg-gray-700 rounded w-32 mb-2"></div>
          <div className="flex items-center gap-2">
            <div className="h-8 bg-gray-700 rounded w-20"></div>
            <div className="h-4 bg-gray-700 rounded w-16"></div>
          </div>
        </div>
        <div className="w-8 h-8 bg-gray-700 rounded-lg"></div>
      </div>

      {/* Description */}
      <div className="mb-4">
        <div className="h-4 bg-gray-700 rounded w-full mb-2"></div>
        <div className="h-4 bg-gray-700 rounded w-3/4"></div>
      </div>

      {/* Benefits */}
      <div className="mb-4">
        <div className="h-4 bg-gray-700 rounded w-24 mb-2"></div>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-700 rounded"></div>
              <div className="h-3 bg-gray-700 rounded flex-1"></div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-gray-700/30 rounded-lg p-3">
          <div className="h-5 bg-gray-700 rounded w-8 mb-1"></div>
          <div className="h-3 bg-gray-700 rounded w-16"></div>
        </div>
        <div className="bg-gray-700/30 rounded-lg p-3">
          <div className="h-5 bg-gray-700 rounded w-12 mb-1"></div>
          <div className="h-3 bg-gray-700 rounded w-20"></div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-700/50">
        <div className="h-3 bg-gray-700 rounded w-20"></div>
        <div className="flex gap-2">
          <div className="h-6 bg-gray-700 rounded w-12"></div>
          <div className="h-6 bg-gray-700 rounded w-12"></div>
        </div>
      </div>
    </div>
  );
}
