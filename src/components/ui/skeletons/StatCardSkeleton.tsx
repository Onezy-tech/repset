export default function StatCardSkeleton() {
  return (
    <div className="bg-gray-800/30 rounded-xl p-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-gray-700 rounded-lg"></div>
        <div>
          <div className="h-4 bg-gray-700 rounded w-8 mb-1"></div>
          <div className="h-3 bg-gray-700 rounded w-12"></div>
        </div>
      </div>
    </div>
  );
}
