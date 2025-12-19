export default function PaymentRowSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-gray-900/50 p-5 ring-1 ring-inset ring-white/5 animate-pulse">
      {/* Top bar - Status and Method chips */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="h-6 bg-gray-700 rounded-full w-20"></div>
        <div className="h-6 bg-gray-700 rounded-full w-24"></div>
        <div className="ml-auto h-3 bg-gray-700 rounded w-32"></div>
      </div>

      {/* Content grid: 1 → 2 → 4 tracks */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {/* Member */}
        <div className="min-w-0">
          <div className="h-3 bg-gray-700 rounded w-12 mb-1"></div>
          <div className="h-4 bg-gray-700 rounded w-28 mb-1"></div>
          <div className="h-3 bg-gray-700 rounded w-36"></div>
        </div>

        {/* Plan */}
        <div className="min-w-0">
          <div className="h-3 bg-gray-700 rounded w-8 mb-1"></div>
          <div className="h-4 bg-gray-700 rounded w-24 mb-1"></div>
          <div className="h-3 bg-gray-700 rounded w-32"></div>
        </div>

        {/* Date */}
        <div>
          <div className="h-3 bg-gray-700 rounded w-16 mb-1"></div>
          <div className="h-4 bg-gray-700 rounded w-32"></div>
        </div>

        {/* Amount */}
        <div>
          <div className="h-3 bg-gray-700 rounded w-12 mb-1"></div>
          <div className="h-7 bg-gray-700 rounded w-20"></div>
        </div>
      </div>

      {/* Actions row */}
      <div className="mt-4 flex flex-wrap gap-2">
        <div className="h-7 bg-gray-700 rounded-lg w-16"></div>
        <div className="h-7 bg-gray-700 rounded-lg w-16"></div>
      </div>
    </div>
  );
}
