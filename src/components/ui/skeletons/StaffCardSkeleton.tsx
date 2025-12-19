export default function StaffCardSkeleton() {
  return (
    <div className="bg-gray-800/30 rounded-2xl p-5 border border-gray-700/50 animate-pulse">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gray-700 rounded-xl"></div>
          <div>
            <div className="h-4 bg-gray-700 rounded w-24 mb-2"></div>
            <div className="flex items-center gap-2">
              <div className="h-3 bg-gray-700 rounded w-16"></div>
              <div className="h-5 bg-gray-700 rounded-full w-12"></div>
            </div>
          </div>
        </div>
        <div className="w-8 h-8 bg-gray-700 rounded-lg"></div>
      </div>

      {/* Contact Info */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-700 rounded"></div>
          <div className="h-3 bg-gray-700 rounded w-32"></div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-700 rounded"></div>
          <div className="h-3 bg-gray-700 rounded w-24"></div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-700 rounded"></div>
          <div className="h-3 bg-gray-700 rounded w-20"></div>
        </div>
      </div>

      {/* Employment Details */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between">
          <div className="h-3 bg-gray-700 rounded w-16"></div>
          <div className="h-3 bg-gray-700 rounded w-20"></div>
        </div>
        <div className="flex items-center justify-between">
          <div className="h-3 bg-gray-700 rounded w-12"></div>
          <div className="h-3 bg-gray-700 rounded w-16"></div>
        </div>
        <div className="flex items-center justify-between">
          <div className="h-3 bg-gray-700 rounded w-10"></div>
          <div className="h-3 bg-gray-700 rounded w-24"></div>
        </div>
      </div>

      {/* Certifications */}
      <div>
        <div className="h-3 bg-gray-700 rounded w-20 mb-2"></div>
        <div className="flex flex-wrap gap-1">
          <div className="h-6 bg-gray-700 rounded-full w-16"></div>
          <div className="h-6 bg-gray-700 rounded-full w-20"></div>
          <div className="h-6 bg-gray-700 rounded-full w-8"></div>
        </div>
      </div>
    </div>
  );
}
