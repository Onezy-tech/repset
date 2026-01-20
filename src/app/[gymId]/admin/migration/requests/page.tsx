'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import MigrationModal from '../../../../../components/migration/MigrationModal';
import { api } from '../../../../../trpc';

const statusConfig = {
  PENDING: {
    label: 'Pending Review',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/20',
    icon: 'ri-time-line',
    description: 'Submitted and waiting for superadmin review'
  },
  PROCESSING: {
    label: 'AI Processing',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
    icon: 'ri-robot-line',
    description: 'AI is analyzing your uploaded files'
  },
  REVIEWING: {
    label: 'Plan Review',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20',
    icon: 'ri-eye-line',
    description: 'Superadmin is reviewing the migration plan'
  },
  COMPLETED: {
    label: 'Completed',
    color: 'text-green-400',
    bgColor: 'bg-green-500/20',
    icon: 'ri-check-double-line',
    description: 'Migration completed successfully'
  },
  FAILED: {
    label: 'Failed',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    icon: 'ri-close-circle-line',
    description: 'Migration encountered errors'
  },
  CANCELLED: {
    label: 'Cancelled',
    color: 'text-gray-400',
    bgColor: 'bg-gray-500/20',
    icon: 'ri-close-line',
    description: 'Migration request was cancelled'
  }
};

const priorityConfig = {
  LOW: { label: 'Low', color: 'text-gray-400', bgColor: 'bg-gray-500/20' },
  MEDIUM: { label: 'Medium', color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
  NORMAL: { label: 'Normal', color: 'text-yellow-400', bgColor: 'bg-yellow-500/20' },
  HIGH: { label: 'High', color: 'text-orange-400', bgColor: 'bg-orange-500/20' },
  URGENT: { label: 'Urgent', color: 'text-red-400', bgColor: 'bg-red-500/20' }
};

export default function MigrationRequestsPage() {
  const params = useParams();
  const router = useRouter();
  const gymId = params?.gymId as string;

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch migration requests from API
  const { data: requestsData, isLoading } = api.migration.getMyRequests.useQuery({
    status: statusFilter === 'all' ? undefined : statusFilter as any,
    page: 1,
    limit: 50,
  });

  const handleViewRequest = (requestId: string) => {
    router.push(`/${gymId}/admin/migration/requests/${requestId}`);
  };

  const handleCreateNew = () => {
    setIsModalOpen(true);
  };

  const handleModalSuccess = () => {
    // Refetch the requests after successful submission
    window.location.reload();
  };

  // Filter requests based on search and status
  const allRequests = requestsData?.requests || [];
  const filteredRequests = allRequests.filter(request => {
    const matchesSearch = searchQuery === '' ||
      request.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.previousSoftwareName?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="flex flex-col items-center justify-center h-64 lg:h-96">
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
              <div className="w-8 h-8 border-2 border-red-400 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Loading Migration Requests</h2>
            <p className="text-gray-400 text-center max-w-md">Please wait while we fetch your migration requests...</p>
          </div>
        </div>
      </div>
    );
  }

  const StatusBadge = ({ status }: { status: keyof typeof statusConfig }) => {
    const config = statusConfig[status];

    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${config.bgColor} ${config.color} border border-current/20`}>
        <i className={`${config.icon} text-sm`} aria-hidden="true"></i>
        {config.label}
      </div>
    );
  };

  const PriorityBadge = ({ priority }: { priority: keyof typeof priorityConfig }) => {
    const config = priorityConfig[priority] || priorityConfig.MEDIUM;

    return (
      <div className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${config.bgColor} ${config.color} border border-current/20`}>
        {config.label}
      </div>
    );
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="min-h-screen bg-gray-950">
      <MigrationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleModalSuccess}
        gymId={gymId}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Header */}
        <header className="mb-8 lg:mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 lg:gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                <i className="ri-list-check-line text-red-400 text-xl" aria-hidden="true"></i>
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold text-white">Migration Requests</h1>
                <p className="text-gray-400 text-sm lg:text-base">Track your data migration requests and their progress</p>
              </div>
            </div>
            <button
              onClick={handleCreateNew}
              className="w-full sm:w-auto px-6 py-3 bg-red-500 hover:bg-red-600 focus:bg-red-600 focus:ring-2 focus:ring-red-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
            >
              <i className="ri-add-line text-lg" aria-hidden="true"></i>
              New Migration Request
            </button>
          </div>
        </header>

        {/* Filters */}
        <div className="bg-gray-900/50 backdrop-blur rounded-xl p-4 lg:p-6 border border-gray-800 mb-6 lg:mb-8 shadow-2xl">
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
            <div className="flex-1">
              <label htmlFor="search-input" className="sr-only">Search migration requests</label>
              <div className="relative">
                <input
                  id="search-input"
                  type="text"
                  placeholder="Search by title or previous software..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 hover:border-gray-600 transition-all duration-200"
                />
              </div>
            </div>
            <div className="w-full lg:w-64">
              <label htmlFor="status-filter" className="sr-only">Filter by status</label>
              <div className="relative">
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 hover:border-gray-600 transition-all duration-200 appearance-none pr-10"
                >
                  <option value="all">All Statuses</option>
                  {Object.entries(statusConfig).map(([status, config]) => (
                    <option key={status} value={status}>
                      {config.label}
                    </option>
                  ))}
                </select>
                <i className="ri-arrow-down-s-line absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true"></i>
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        {filteredRequests.length === 0 ? (
          <div className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 p-8 lg:p-12 text-center shadow-2xl">
            <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="ri-file-list-line text-gray-400 text-3xl" aria-hidden="true"></i>
            </div>
            {allRequests.length === 0 ? (
              <div className="max-w-md mx-auto">
                <h3 className="text-xl lg:text-2xl font-semibold text-white mb-3">
                  No migration requests yet
                </h3>
                <p className="text-gray-400 mb-8 text-sm lg:text-base leading-relaxed">
                  Get started by creating your first migration request to move your gym data to RepSet.
                </p>
                <button
                  onClick={handleCreateNew}
                  className="px-6 py-3 bg-red-500 hover:bg-red-600 focus:bg-red-600 focus:ring-2 focus:ring-red-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center gap-2 mx-auto"
                >
                  <i className="ri-add-line" aria-hidden="true"></i>
                  Create First Migration Request
                </button>
              </div>
            ) : (
              <div className="max-w-md mx-auto">
                <h3 className="text-xl lg:text-2xl font-semibold text-white mb-3">
                  No requests match your filters
                </h3>
                <p className="text-gray-400 text-sm lg:text-base">
                  Try adjusting your search query or filter criteria.
                </p>
              </div>
            )}
          </div>
        ) : (
          <main className="bg-gray-900/50 backdrop-blur rounded-xl border border-gray-800 shadow-2xl">
            <header className="p-4 lg:p-6 border-b border-gray-800">
              <div className="flex items-center justify-between">
                <h2 className="text-lg lg:text-xl font-semibold text-white flex items-center gap-2">
                  <i className="ri-list-check-line text-gray-400" aria-hidden="true"></i>
                  Migration Requests ({filteredRequests.length})
                </h2>
                {filteredRequests.length > 0 && (
                  <div className="text-sm text-gray-400">
                    {searchQuery && `Filtered by "${searchQuery}"`}
                    {statusFilter !== 'all' && ` • ${statusConfig[statusFilter as keyof typeof statusConfig]?.label}`}
                  </div>
                )}
              </div>
            </header>

            <div className="p-4 lg:p-6">
              <div className="space-y-4 lg:space-y-6">
                {filteredRequests.map((request) => (
                  <article key={request.id} className="bg-gray-800/50 rounded-lg p-4 lg:p-6 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-200 hover:bg-gray-800/70">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 lg:gap-6">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-gray-700 rounded-xl flex items-center justify-center flex-shrink-0">
                            <i className="ri-database-2-line text-gray-400 text-xl" aria-hidden="true"></i>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-white font-semibold mb-2 text-lg">{request.title}</h3>
                            <p className="text-gray-400 text-sm mb-3 line-clamp-2">{request.description}</p>
                            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <i className="ri-arrow-right-line text-xs" aria-hidden="true"></i>
                                From: <span className="text-gray-300 font-medium">{request.previousSoftwareName}</span>
                              </span>
                              <span className="hidden sm:inline">•</span>
                              <span className="flex items-center gap-1">
                                <i className="ri-user-line text-xs" aria-hidden="true"></i>
                                {request.expectedMemberCount} members
                              </span>
                              <span className="hidden sm:inline">•</span>
                              <span className="flex items-center gap-1">
                                <i className="ri-price-tag-3-line text-xs" aria-hidden="true"></i>
                                {request.expectedPlanCount} plans
                              </span>
                              <span className="hidden sm:inline">•</span>
                              <span className="flex items-center gap-1">
                                <i className="ri-file-line text-xs" aria-hidden="true"></i>
                                {request.uploadedFiles?.length || 0} files
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row xl:flex-col xl:items-end gap-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <StatusBadge status={request.status} />
                          <PriorityBadge priority={request.priority} />
                        </div>

                        <div className="flex items-center justify-between sm:justify-end xl:justify-between gap-4">
                          <div className="text-right">
                            <div className="text-sm text-gray-300 font-medium">{formatDate(request.createdAt)}</div>
                            <div className="text-xs text-gray-500">Created</div>
                          </div>

                          <button
                            onClick={() => handleViewRequest(request.id)}
                            className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 focus:bg-gray-600 focus:ring-2 focus:ring-gray-500/50 text-white font-medium rounded-lg transition-all duration-200 flex items-center gap-2 whitespace-nowrap"
                          >
                            <i className="ri-eye-line" aria-hidden="true"></i>
                            View Details
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </main>
        )}

        {/* Quick Stats */}
        {allRequests.length > 0 && (
          <div className="mt-6 lg:mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(
              allRequests.reduce((acc, req) => {
                acc[req.status] = (acc[req.status] || 0) + 1;
                return acc;
              }, {} as Record<string, number>)
            ).map(([status, count]) => {
              const config = statusConfig[status as keyof typeof statusConfig];
              return (
                <div key={status} className="bg-gray-900/30 rounded-lg p-4 border border-gray-800 hover:border-gray-700 transition-colors">
                  <div className="flex items-center gap-2 mb-2">
                    <i className={`${config.icon} ${config.color}`} aria-hidden="true"></i>
                    <span className="text-xs text-gray-400 uppercase tracking-wide">{config.label}</span>
                  </div>
                  <div className="text-2xl font-bold text-white">{count}</div>
                </div>
              );
            })}
          </div>
        )}

        {/* Info Notice */}
        {filteredRequests.length > 0 && (
          <div className="mt-6 lg:mt-8 bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 lg:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 lg:gap-4">
              <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <i className="ri-information-line text-blue-400" aria-hidden="true"></i>
              </div>
              <div className="flex-1">
                <h4 className="text-blue-400 font-medium mb-2 text-sm lg:text-base">Migration Process</h4>
                <p className="text-gray-300 text-sm lg:text-base leading-relaxed">
                  After submitting your request, our superadmin team will review your files and run AI analysis to extract your gym data.
                  You'll receive updates via email and in-app notifications throughout the process.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Process Timeline */}
        {allRequests.length > 0 && (
          <div className="mt-6 lg:mt-8 bg-gray-900/30 rounded-xl p-4 lg:p-6 border border-gray-800">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <i className="ri-roadmap-line text-gray-400" aria-hidden="true"></i>
              Migration Process Timeline
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { step: 1, title: 'Submit Request', icon: 'ri-send-plane-line', color: 'text-blue-400' },
                { step: 2, title: 'Admin Review', icon: 'ri-eye-line', color: 'text-purple-400' },
                { step: 3, title: 'AI Analysis', icon: 'ri-robot-line', color: 'text-orange-400' },
                { step: 4, title: 'Migration Complete', icon: 'ri-check-double-line', color: 'text-green-400' }
              ].map((item) => (
                <div key={item.step} className="flex items-center gap-3 p-3 bg-gray-800/30 rounded-lg">
                  <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center flex-shrink-0">
                    <i className={`${item.icon} ${item.color}`} aria-hidden="true"></i>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{item.title}</div>
                    <div className="text-xs text-gray-500">Step {item.step}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
